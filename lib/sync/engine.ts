"use client";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { storeInternals } from "../store";
import { getSupabase } from "../supabase";
import type { KantongState } from "../types";
import { TABLES, canonToState, diffCanon, emptyCanon, isEmptyDiff, mergeCanon, rowsToCanon, sameCanon, toCanon, type Canon, type Diff, type TableName } from "./mapping";

/**
 * Sync between the personal slot on this device and Supabase.
 *
 * - The device stays the source of truth for the UI; Supabase is a mirror shared across devices.
 * - After each successful sync we store a snapshot ("base"). Local edits = local vs base,
 *   remote edits = remote vs base, merged three-way with local edits winning on the same row.
 * - The demo slot never syncs.
 */

const SNAPSHOT_KEY = "kantong:sync";
const PAGE = 1000;

export type SyncPhase = "off" | "signed-out" | "idle" | "syncing" | "error" | "conflict";
export interface SyncStatus {
  phase: SyncPhase;
  email?: string;
  lastSyncedAt?: string;
  message?: string;
}

/* ---------- status store ---------- */
let status: SyncStatus = { phase: "off" };
const listeners = new Set<() => void>();
function setStatus(next: Partial<SyncStatus>) {
  status = { ...status, ...next };
  listeners.forEach((l) => l());
}
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => status,
  );
}

/* ---------- snapshot ---------- */
function readSnapshot(userId: string): Canon | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SNAPSHOT_KEY) ?? "null");
    return raw?.userId === userId ? (raw.canon as Canon) : null;
  } catch {
    return null;
  }
}
function writeSnapshot(userId: string, canon: Canon) {
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ userId, canon, at: new Date().toISOString() }));
  } catch {}
}
export function clearSnapshot() {
  try {
    localStorage.removeItem(SNAPSHOT_KEY);
  } catch {}
}

/* ---------- network ---------- */
async function pullAll(sb: SupabaseClient): Promise<Canon> {
  const { data: profile, error: pe } = await sb.from("profiles").select("*").maybeSingle();
  if (pe) throw pe;
  const rows = {} as Record<TableName, Record<string, unknown>[]>;
  for (const t of TABLES) {
    rows[t] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await sb.from(t).select("*").order("id").range(from, from + PAGE - 1);
      if (error) throw error;
      rows[t].push(...data);
      if (data.length < PAGE) break;
    }
  }
  return rowsToCanon(profile, rows);
}

async function push(sb: SupabaseClient, userId: string, d: Diff) {
  if (d.profile) {
    const { error } = await sb.from("profiles").upsert({ user_id: userId, ...d.profile });
    if (error) throw error;
  }
  // Parents before children on insert, children before parents on delete.
  for (const t of TABLES) {
    const rows = d.upserts[t].map((r) => ({ ...r, user_id: userId }));
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await sb.from(t).upsert(rows.slice(i, i + 500), { onConflict: "user_id,id" });
      if (error) throw error;
    }
  }
  for (const t of [...TABLES].reverse()) {
    if (!d.deletes[t].length) continue;
    const { error } = await sb.from(t).delete().in("id", d.deletes[t]);
    if (error) throw error;
  }
}

/* ---------- serialised runner ---------- */
let queue: Promise<unknown> = Promise.resolve();
function run<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => {});
  return next;
}

function fail(e: unknown) {
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  setStatus({ phase: "error", message: offline ? "Kamu sedang offline. Perubahan disimpan dan dikirim saat online." : "Sinkronisasi gagal. Data tetap aman di perangkat ini." });
  console.warn("[kantong] sync failed", e);
}

const personal = () => storeInternals.readSlot("pribadi");

function applyRemote(canon: Canon, local: KantongState | null) {
  const next = canonToState(canon, { createdAt: local?.createdAt ?? new Date().toISOString() });
  if (!local || !sameCanon(toCanon(local), canon)) storeInternals.writeSlot(next);
}

/* ---------- public API ---------- */
let user: User | null = null;
let pendingRemote: Canon | null = null;

export const sync = {
  /**
   * Called when a session appears. Decides between first upload, first download, a normal
   * merge, or asking the person which copy to keep.
   */
  signedIn(u: User): Promise<"synced" | "needs-onboarding" | "conflict"> {
    user = u;
    setStatus({ phase: "syncing", email: u.email ?? undefined, message: undefined });
    return run(async () => {
      const sb = getSupabase()!;
      try {
        const remote = await pullAll(sb);
        const local = personal();
        const base = readSnapshot(u.id);
        const remoteEmpty = !remote.profile;

        if (remoteEmpty && !local) {
          setStatus({ phase: "idle" });
          return "needs-onboarding";
        }
        if (remoteEmpty && local) {
          await push(sb, u.id, diffCanon(toCanon(local), emptyCanon()));
          writeSnapshot(u.id, toCanon(local));
        } else if (!local) {
          applyRemote(remote, null);
          writeSnapshot(u.id, remote);
        } else if (base) {
          const { merged, push: out } = mergeCanon(remote, toCanon(local), base);
          if (!isEmptyDiff(out)) await push(sb, u.id, out);
          applyRemote(merged, local);
          writeSnapshot(u.id, merged);
        } else if (sameCanon(remote, toCanon(local))) {
          writeSnapshot(u.id, remote);
        } else {
          // Both sides have data and this device has never synced with this account.
          pendingRemote = remote;
          setStatus({ phase: "conflict" });
          return "conflict";
        }
        setStatus({ phase: "idle", lastSyncedAt: new Date().toISOString() });
        return "synced";
      } catch (e) {
        fail(e);
        return "synced";
      }
    });
  },

  /** Pushes local edits since the last sync. Cheap; used after every change. */
  pushLocal(): Promise<void> {
    return run(async () => {
      const sb = getSupabase();
      const local = personal();
      if (!sb || !user || !local || status.phase === "conflict") return;
      const base = readSnapshot(user.id) ?? emptyCanon();
      const canon = toCanon(local);
      const d = diffCanon(canon, base);
      if (isEmptyDiff(d)) return;
      setStatus({ phase: "syncing" });
      try {
        await push(sb, user.id, d);
        writeSnapshot(user.id, canon);
        setStatus({ phase: "idle", lastSyncedAt: new Date().toISOString(), message: undefined });
      } catch (e) {
        fail(e);
      }
    });
  },

  /** Full two-way sync: pull, merge, push. Used on focus, when back online, and on demand. */
  syncNow(): Promise<void> {
    return run(async () => {
      const sb = getSupabase();
      if (!sb || !user || status.phase === "conflict") return;
      setStatus({ phase: "syncing" });
      try {
        const remote = await pullAll(sb);
        const local = personal();
        const base = readSnapshot(user.id) ?? emptyCanon();
        if (!local) {
          if (remote.profile) applyRemote(remote, null);
        } else {
          const { merged, push: out } = mergeCanon(remote, toCanon(local), base);
          if (!isEmptyDiff(out)) await push(sb, user.id, out);
          applyRemote(merged, local);
          writeSnapshot(user.id, merged);
        }
        setStatus({ phase: "idle", lastSyncedAt: new Date().toISOString(), message: undefined });
      } catch (e) {
        fail(e);
      }
    });
  },

  /** Resolves a first-sync conflict by keeping one copy and overwriting the other. */
  resolve(keep: "akun" | "perangkat"): Promise<void> {
    return run(async () => {
      const sb = getSupabase();
      const remote = pendingRemote;
      const local = personal();
      if (!sb || !user || !remote) return;
      setStatus({ phase: "syncing" });
      try {
        if (keep === "akun") {
          applyRemote(remote, local);
          writeSnapshot(user.id, remote);
        } else if (local) {
          // Treat the server copy as the base, so rows missing locally are deleted remotely.
          const canon = toCanon(local);
          await push(sb, user.id, diffCanon(canon, remote));
          writeSnapshot(user.id, canon);
        }
        pendingRemote = null;
        setStatus({ phase: "idle", lastSyncedAt: new Date().toISOString(), message: undefined });
      } catch (e) {
        fail(e);
      }
    });
  },

  signedOut() {
    user = null;
    pendingRemote = null;
    setStatus({ phase: "signed-out", email: undefined, message: undefined });
  },

  disabled() {
    setStatus({ phase: "off" });
  },

  get user() {
    return user;
  },

  /** Record counts for the conflict sheet. */
  conflictSummary() {
    const local = personal();
    const remote = pendingRemote;
    const count = (c: Canon | null, t: TableName) => (c ? Object.keys(c.tables[t]).length : 0);
    return {
      account: { transactions: count(remote, "transactions"), envelopes: count(remote, "envelopes") },
      device: { transactions: local?.transactions.length ?? 0, envelopes: local?.envelopes.length ?? 0 },
    };
  },
};
