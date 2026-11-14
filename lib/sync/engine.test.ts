import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@supabase/supabase-js";
import type { KantongState } from "../types";

/*
 * End-to-end sync tests against an in-memory stand-in for Supabase (PostgREST subset used by the
 * engine). Each "device" gets its own localStorage and a fresh copy of the store and engine modules.
 */

type Row = Record<string, unknown>;

class FakeDb {
  tables = new Map<string, Map<string, Row>>();
  table(name: string) {
    if (!this.tables.has(name)) this.tables.set(name, new Map());
    return this.tables.get(name)!;
  }
  count(name: string) {
    return this.table(name).size;
  }
}

function fakeClient(db: FakeDb, userId: string) {
  const keyOf = (t: string, r: Row) => (t === "profiles" ? String(r.user_id) : `${r.user_id}:${r.id}`);
  return {
    from(t: string) {
      const rows = () => [...db.table(t).values()].filter((r) => r.user_id === userId);
      return {
        select() {
          const q = {
            maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
            order: () => q,
            range: async (a: number, b: number) => ({
              data: rows()
                .sort((x, y) => String(x.id).localeCompare(String(y.id)))
                .slice(a, b + 1),
              error: null,
            }),
          };
          return q;
        },
        async upsert(input: Row | Row[]) {
          for (const r of Array.isArray(input) ? input : [input]) db.table(t).set(keyOf(t, r), { ...r, updated_at: new Date().toISOString() });
          return { error: null };
        },
        delete() {
          return {
            in: async (_col: string, ids: string[]) => {
              for (const id of ids) db.table(t).delete(`${userId}:${id}`);
              return { error: null };
            },
          };
        },
      };
    },
  };
}

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

const USER = { id: "user-1", email: "uji@example.com" } as User;

async function device(db: FakeDb, personal?: KantongState, storage = memoryStorage()) {
  vi.resetModules();
  vi.stubGlobal("localStorage", storage);
  if (personal) {
    localStorage.setItem("kantong:v2:pribadi", JSON.stringify(personal));
    localStorage.setItem("kantong:active", "pribadi");
  }
  vi.doMock("../supabase", () => ({ getSupabase: () => fakeClient(db, USER.id), supabaseConfigured: true }));
  const { sync } = await import("./engine");
  const { storeInternals, actions } = await import("../store");
  return { sync, storeInternals, actions, storage };
}

async function personalState(): Promise<KantongState> {
  const { createSeed } = await import("../seed");
  return { ...createSeed(new Date(2026, 10, 14, 20)), mode: "pribadi" };
}

describe("sync engine", () => {
  let db: FakeDb;
  beforeEach(() => {
    db = new FakeDb();
  });

  it("uploads local data on first sign-in and downloads it on a second device", async () => {
    const local = await personalState();
    const a = await device(db, local);
    expect(await a.sync.signedIn(USER)).toBe("synced");
    expect(db.count("transactions")).toBe(local.transactions.length);
    expect(db.count("profiles")).toBe(1);

    const b = await device(db);
    expect(await b.sync.signedIn(USER)).toBe("synced");
    const onB = b.storeInternals.readSlot("pribadi");
    expect(onB?.transactions.length).toBe(local.transactions.length);
    expect(onB?.profile.name).toBe(local.profile.name);
  });

  it("sends an edit from one device to the other", async () => {
    const a = await device(db, await personalState());
    await a.sync.signedIn(USER);

    const b = await device(db);
    await b.sync.signedIn(USER);
    b.actions.switchMode("pribadi");
    b.actions.addTransaction({ envelopeId: "makan", amount: 12_345, note: "Dari HP kedua", spentAt: new Date(2026, 10, 14, 21).toISOString() });
    await b.sync.pushLocal();
    expect([...db.table("transactions").values()].some((r) => r.note === "Dari HP kedua")).toBe(true);

    // Device A opens the app again with its own storage (snapshot included) and pulls the change.
    const aAgain = await device(db, undefined, a.storage);
    expect(await aAgain.sync.signedIn(USER)).toBe("synced");
    expect(aAgain.storeInternals.readSlot("pribadi")?.transactions.some((t) => t.note === "Dari HP kedua")).toBe(true);
  });

  it("asks which copy to keep when both sides have different data, then applies the choice", async () => {
    const a = await device(db, await personalState());
    await a.sync.signedIn(USER);

    const other = await personalState();
    other.transactions = other.transactions.slice(0, 3);
    const c = await device(db, other);
    expect(await c.sync.signedIn(USER)).toBe("conflict");
    expect(c.sync.conflictSummary().device.transactions).toBe(3);

    await c.sync.resolve("akun");
    expect(c.storeInternals.readSlot("pribadi")?.transactions.length).toBe(db.count("transactions"));
  });

  it("keeping this device's copy deletes rows the server had but the device does not", async () => {
    const a = await device(db, await personalState());
    await a.sync.signedIn(USER);
    const before = db.count("transactions");

    const other = await personalState();
    other.transactions = other.transactions.slice(0, 3);
    const c = await device(db, other);
    await c.sync.signedIn(USER);
    await c.sync.resolve("perangkat");
    expect(before).toBeGreaterThan(3);
    expect(db.count("transactions")).toBe(3);
  });

  it("asks for onboarding when neither side has personal data", async () => {
    const d = await device(db);
    expect(await d.sync.signedIn(USER)).toBe("needs-onboarding");
  });
});
