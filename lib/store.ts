"use client";

import { useSyncExternalStore } from "react";
import { periodFor, previousPeriod, type Period } from "./money";
import { createSeed } from "./seed";
import type { KantongState, Transaction } from "./types";

/**
 * Local-first store. State lives in localStorage until Supabase is wired in
 * (see docs/PRD.md). The server snapshot is `null`, so every screen renders a
 * skeleton on the server and fills in on the client without hydration mismatches.
 */

const KEY = "kantong:v1";
type Listener = () => void;

let state: KantongState | null = null;
const listeners = new Set<Listener>();

function isState(v: unknown): v is KantongState {
  return !!v && typeof v === "object" && (v as KantongState).version === 1 && Array.isArray((v as KantongState).envelopes);
}

function load(): KantongState {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (isState(parsed)) state = parsed;
  } catch {
    /* storage blocked or corrupt — fall through to seed */
  }
  if (!state) {
    state = createSeed(new Date());
    persist();
  }
  return state;
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore quota / privacy mode */
  }
}

function set(next: KantongState) {
  state = next;
  persist();
  listeners.forEach((l) => l());
}

function subscribe(l: Listener) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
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

/* ---------- public API ---------- */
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

let idCounter = 0;
const newId = () => `tx-${Date.now().toString(36)}-${(idCounter++).toString(36)}`;

export const actions = {
  addTransaction(input: Omit<Transaction, "id">): Transaction {
    const s = load();
    const tx: Transaction = { ...input, id: newId() };
    set({ ...s, transactions: [tx, ...s.transactions] });
    return tx;
  },
  removeTransaction(id: string) {
    const s = load();
    set({ ...s, transactions: s.transactions.filter((t) => t.id !== id) });
  },
  moveFunds(fromId: string, toId: string, amount: number) {
    const s = load();
    set({
      ...s,
      envelopes: s.envelopes.map((e) =>
        e.id === fromId ? { ...e, budget: e.budget - amount } : e.id === toId ? { ...e, budget: e.budget + amount } : e,
      ),
    });
  },
  resetDemo() {
    set(createSeed(new Date()));
  },
};
