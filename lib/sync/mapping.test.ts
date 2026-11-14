import { describe, expect, it } from "vitest";
import { createSeed } from "../seed";
import type { KantongState } from "../types";
import { canonToState, diffCanon, emptyCanon, isEmptyDiff, mergeCanon, rowsToCanon, sameCanon, toCanon, type TableName } from "./mapping";

const personal = (): KantongState => ({ ...createSeed(new Date(2026, 10, 14, 20)), mode: "pribadi" });

describe("toCanon / canonToState", () => {
  it("round-trips the whole state without losing anything", () => {
    const s = personal();
    const back = canonToState(toCanon(s), s);
    expect(sameCanon(toCanon(back), toCanon(s))).toBe(true);
    expect(back.envelopes.map((e) => e.id)).toEqual(s.envelopes.map((e) => e.id));
    expect(back.transactions.length).toBe(s.transactions.length);
  });

  it("normalises rows coming back from Postgres (timestamp offsets, bigint as string)", () => {
    const s = personal();
    const canon = toCanon(s);
    const tx = JSON.parse(Object.values(canon.tables.transactions)[0]);
    const pgRow = { ...tx, user_id: "u1", updated_at: "x", amount: String(tx.amount), spent_at: tx.spent_at.replace("Z", "+00:00") };
    const rows = { envelopes: [], subscriptions: [], goals: [], transactions: [pgRow], adjustments: [] } as Record<TableName, Record<string, unknown>[]>;
    const remote = rowsToCanon(null, rows);
    expect(remote.tables.transactions[tx.id]).toBe(canon.tables.transactions[tx.id]);
  });
});

describe("diffCanon", () => {
  it("is empty right after a sync and picks up local edits and deletions", () => {
    const s = personal();
    const base = toCanon(s);
    expect(isEmptyDiff(diffCanon(base, base))).toBe(true);

    const edited = { ...s, transactions: s.transactions.slice(1).map((t, i) => (i === 0 ? { ...t, amount: t.amount + 1 } : t)) };
    const d = diffCanon(toCanon(edited), base);
    expect(d.upserts.transactions).toHaveLength(1);
    expect(d.deletes.transactions).toEqual([s.transactions[0].id]);
  });

  it("pushes everything the first time (empty base)", () => {
    const s = personal();
    const d = diffCanon(toCanon(s), emptyCanon());
    expect(d.profile).not.toBeNull();
    expect(d.upserts.envelopes).toHaveLength(s.envelopes.length);
  });
});

describe("mergeCanon", () => {
  it("keeps remote changes made on another device and local changes made here", () => {
    const s = personal();
    const base = toCanon(s);
    const [a, b] = s.transactions;

    // another device edited `a`
    const remoteState = { ...s, transactions: s.transactions.map((t) => (t.id === a.id ? { ...t, note: "dari HP lain" } : t)) };
    // this device deleted `b` and renamed the profile
    const localState = { ...s, profile: { ...s.profile, name: "Raka P." }, transactions: s.transactions.filter((t) => t.id !== b.id) };

    const { merged, push } = mergeCanon(toCanon(remoteState), toCanon(localState), base);
    const out = canonToState(merged, s);
    expect(out.transactions.find((t) => t.id === a.id)?.note).toBe("dari HP lain");
    expect(out.transactions.some((t) => t.id === b.id)).toBe(false);
    expect(out.profile.name).toBe("Raka P.");
    expect(push.deletes.transactions).toEqual([b.id]);
    expect(push.upserts.transactions).toHaveLength(0);
  });
});
