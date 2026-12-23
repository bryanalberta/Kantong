"use client";

import { useSyncExternalStore } from "react";
import { periodFor, previousPeriod, savingsEnvelope, type Period } from "./money";
import { createSeed, seedExpired } from "./seed";
import type { Adjustment, Envelope, Goal, KantongState, Mode, Subscription, Transaction } from "./types";

/**
 * Local-first store with two slots: the demo (generated sample data) and the
 * person's own data. Switching between them never overwrites the other.
 * The server snapshot is `null`, so screens render a skeleton on the server
 * and fill in on the client without hydration mismatches.
 *
 * Every action returns an `undo` function. Undo only applies while nothing else
 * has changed since, so it can never roll back a later edit.
 */

const ACTIVE_KEY = "kantong:active";
const slotKey = (m: Mode) => `kantong:v2:${m}`;
type Listener = () => void;
export type Undo = () => void;

let state: KantongState | null = null;
const listeners = new Set<Listener>();

function isState(v: unknown): v is KantongState {
  return !!v && typeof v === "object" && (v as KantongState).version === 2 && Array.isArray((v as KantongState).envelopes);
}

function read(m: Mode): KantongState | null {
  try {
    const raw = localStorage.getItem(slotKey(m));
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!isState(parsed)) return null;
    return m === "demo" && seedExpired(parsed.createdAt, new Date()) ? null : parsed;
  } catch {
    return null;
  }
}

function write(s: KantongState) {
  try {
    localStorage.setItem(slotKey(s.mode), JSON.stringify(s));
    localStorage.setItem(ACTIVE_KEY, s.mode);
    localStorage.removeItem("kantong:v1");
  } catch {
    /* storage blocked or full — keep working in memory */
  }
}

function activeMode(): Mode {
  try {
    const m = localStorage.getItem(ACTIVE_KEY);
    if (m === "demo" || m === "pribadi") return m;
  } catch {}
  return read("pribadi") ? "pribadi" : "demo";
}

function load(): KantongState {
  if (state) return state;
  const mode = activeMode();
  state = read(mode) ?? (mode === "pribadi" ? read("demo") : null) ?? createSeed(new Date());
  write(state);
  return state;
}

function set(next: KantongState) {
  state = next;
  write(next);
  listeners.forEach((l) => l());
}

/** Applies a change and returns an undo that restores the previous state, if nothing changed since. */
function commit(update: (s: KantongState) => KantongState): Undo {
  const before = load();
  const after = update(before);
  set(after);
  return () => {
    if (state === after) set(before);
  };
}

function subscribe(l: Listener) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith("kantong:")) {
      state = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

/* ---------- clock (minute resolution, client only) ---------- */
let now: Date | null = null;
const clockListeners = new Set<Listener>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribeClock(l: Listener) {
  clockListeners.add(l);
  if (!timer) {
    timer = setInterval(() => {
      const d = new Date();
      if (!now || d.getMinutes() !== now.getMinutes()) {
        now = d;
        clockListeners.forEach((x) => x());
      }
    }, 15_000);
  }
  return () => {
    clockListeners.delete(l);
    if (clockListeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}
const getNow = () => (now ??= new Date());

/* ---------- hooks ---------- */
export interface KantongView {
  state: KantongState;
  now: Date;
  period: Period;
  prevPeriod: Period;
}

export function useKantong(): KantongView | null {
  const s = useSyncExternalStore(subscribe, load, () => null);
  const n = useSyncExternalStore(subscribeClock, getNow, () => null);
  if (!s || !n) return null;
  const period = periodFor(n, s.profile.payday);
  return { state: s, now: n, period, prevPeriod: previousPeriod(period, s.profile.payday) };
}

/** Whether personal data exists on this device (false on the server). */
export function useHasPersonal(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => (state?.mode === "pribadi" ? true : !!read("pribadi")),
    () => false,
  );
}

/* ---------- low-level access for sync ---------- */
export const storeInternals = {
  /** Current active state (loads it on first call). */
  current: () => load(),
  /** Reads a slot straight from storage without activating it. */
  readSlot: (m: Mode) => (state?.mode === m ? state : read(m)),
  /** Writes a slot. If it is the active slot, the UI updates; nothing is undoable. */
  writeSlot(next: KantongState) {
    if (load().mode === next.mode) set(next);
    else {
      try {
        localStorage.setItem(slotKey(next.mode), JSON.stringify(next));
      } catch {}
    }
  },
  /** Called after every state change, including changes from undo. */
  subscribe(l: Listener) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

/* ---------- actions ---------- */
let counter = 0;
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

export const actions = {
  /* transactions */
  addTransaction(input: Omit<Transaction, "id">): { tx: Transaction; undo: Undo } {
    const tx: Transaction = { ...input, id: newId("tx") };
    const undo = commit((s) => ({ ...s, transactions: [tx, ...s.transactions] }));
    return { tx, undo };
  },
  updateTransaction(tx: Transaction): Undo {
    return commit((s) => ({ ...s, transactions: s.transactions.map((t) => (t.id === tx.id ? tx : t)) }));
  },
  removeTransaction(id: string): Undo {
    return commit((s) => ({ ...s, transactions: s.transactions.filter((t) => t.id !== id) }));
  },

  /* budget adjustments */
  addIncome(input: { envelopeId: string; amount: number; note: string; at: string }): { adjustment: Adjustment; undo: Undo } {
    const adjustment: Adjustment = { ...input, id: newId("adj"), kind: "pemasukan" };
    const undo = commit((s) => ({ ...s, adjustments: [...s.adjustments, adjustment] }));
    return { adjustment, undo };
  },
  updateIncome(adj: Adjustment): Undo {
    return commit((s) => ({ ...s, adjustments: s.adjustments.map((a) => (a.id === adj.id ? adj : a)) }));
  },
  removeAdjustment(id: string): Undo {
    return commit((s) => ({ ...s, adjustments: s.adjustments.filter((a) => a.id !== id) }));
  },
  moveFunds(fromId: string, toId: string, amount: number, names: { from: string; to: string }): Undo {
    const at = new Date().toISOString();
    const groupId = newId("grp");
    return commit((s) => ({
      ...s,
      adjustments: [
        ...s.adjustments,
        { id: newId("adj"), envelopeId: fromId, amount: -amount, kind: "pindah", note: `Ke ${names.to}`, at, groupId },
        { id: newId("adj"), envelopeId: toId, amount, kind: "pindah", note: `Dari ${names.from}`, at, groupId },
      ],
    }));
  },

  /* envelopes */
  saveEnvelope(env: Envelope): Undo {
    return commit((s) => ({ ...s, envelopes: upsert(s.envelopes, env) }));
  },
  archiveEnvelope(id: string): Undo {
    return commit((s) => ({ ...s, envelopes: s.envelopes.map((e) => (e.id === id ? { ...e, archived: true } : e)) }));
  },

  /* subscriptions */
  saveSubscription(sub: Subscription): Undo {
    return commit((s) => ({ ...s, subscriptions: upsert(s.subscriptions, sub) }));
  },
  removeSubscription(id: string): Undo {
    return commit((s) => ({ ...s, subscriptions: s.subscriptions.filter((x) => x.id !== id) }));
  },
  paySubscription(sub: Subscription, at: string): Undo {
    const tx: Transaction = { id: newId("tx"), envelopeId: sub.envelopeId, amount: sub.amount, note: sub.name, spentAt: at, subscriptionId: sub.id };
    return commit((s) => ({ ...s, transactions: [tx, ...s.transactions] }));
  },

  /* goals */
  saveGoal(goal: Goal): Undo {
    return commit((s) => ({ ...s, goals: upsert(s.goals, goal) }));
  },
  removeGoal(id: string): Undo {
    return commit((s) => {
      const goal = s.goals.find((g) => g.id === id);
      const savings = savingsEnvelope(s);
      const back: Adjustment[] =
        goal && goal.saved > 0 && savings
          ? [{ id: newId("adj"), envelopeId: savings.id, amount: goal.saved, kind: "kembali", note: `Dari target ${goal.name}`, at: new Date().toISOString() }]
          : [];
      return { ...s, goals: s.goals.filter((g) => g.id !== id), adjustments: [...s.adjustments, ...back] };
    });
  },
  depositToGoal(goalId: string, amount: number): Undo {
    return commit((s) => {
      const goal = s.goals.find((g) => g.id === goalId);
      const savings = savingsEnvelope(s);
      if (!goal || !savings) return s;
      return {
        ...s,
        goals: s.goals.map((g) => (g.id === goalId ? { ...g, saved: g.saved + amount } : g)),
        adjustments: [
          ...s.adjustments,
          { id: newId("adj"), envelopeId: savings.id, amount: -amount, kind: "setor", note: `Setor ke ${goal.name}`, at: new Date().toISOString(), goalId },
        ],
      };
    });
  },

  /* periods */
  closePeriod(key: string, moveToSavings: number, label: string): Undo {
    return commit((s) => {
      const savings = savingsEnvelope(s);
      const adj: Adjustment[] =
        moveToSavings > 0 && savings
          ? [{ id: newId("adj"), envelopeId: savings.id, amount: moveToSavings, kind: "sisa", note: `Sisa ${label}`, at: new Date().toISOString() }]
          : [];
      return { ...s, closedPeriods: [...s.closedPeriods, key], adjustments: [...s.adjustments, ...adj] };
    });
  },

  /* profile & modes */
  updateProfile(profile: KantongState["profile"]): Undo {
    return commit((s) => ({ ...s, profile }));
  },
  startPersonal(next: KantongState) {
    set(next);
    // Ask the browser not to evict this data when storage runs low. Best effort.
    void navigator.storage?.persist?.().catch(() => {});
  },
  /** Replaces the current personal data with a backup. */
  restore(next: KantongState): Undo {
    return commit(() => next);
  },
  /** Switches to a slot. Demo data is created fresh when missing; returns false if there is no personal data. */
  switchMode(mode: Mode): boolean {
    if (state?.mode === mode) return true;
    const next = read(mode) ?? (mode === "demo" ? createSeed(new Date()) : null);
    if (!next) return false;
    set(next);
    return true;
  },
  resetDemo() {
    set(createSeed(new Date()));
  },
  /** Deletes personal data from this device and returns to the demo. */
  deletePersonal() {
    try {
      localStorage.removeItem(slotKey("pribadi"));
    } catch {}
    set(read("demo") ?? createSeed(new Date()));
  },
};
