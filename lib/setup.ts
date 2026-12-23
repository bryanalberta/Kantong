import type { Adjustment, ColorKey, Envelope, EnvelopeKind, IconKey, KantongState } from "./types";

/** Starting envelopes offered during onboarding, with a suggested share of income. */
export interface EnvelopeTemplate {
  id: string;
  name: string;
  icon: IconKey;
  color: ColorKey;
  kind: EnvelopeKind;
  /** Suggested share in percent; the defaults add up to 100. */
  share: number;
  /** Selected by default. */
  on: boolean;
}

export const TEMPLATES: EnvelopeTemplate[] = [
  { id: "makan", name: "Makan", icon: "utensils", color: "merah", kind: "harian", share: 40, on: true },
  { id: "transport", name: "Transport", icon: "bus", color: "biru", kind: "harian", share: 12, on: true },
  { id: "nongkrong", name: "Nongkrong", icon: "coffee", color: "ungu", kind: "harian", share: 13, on: true },
  { id: "kuliah", name: "Kuliah", icon: "book", color: "cokelat", kind: "harian", share: 5, on: true },
  { id: "langganan", name: "Langganan", icon: "play", color: "abu", kind: "tetap", share: 8, on: true },
  { id: "tabungan", name: "Tabungan", icon: "coins", color: "hijau", kind: "tabungan", share: 22, on: true },
  { id: "kos", name: "Kos dan listrik", icon: "house", color: "abu", kind: "tetap", share: 0, on: false },
  { id: "pulsa", name: "Pulsa dan data", icon: "phone", color: "biru", kind: "tetap", share: 0, on: false },
  { id: "kesehatan", name: "Kesehatan", icon: "heart", color: "merah", kind: "harian", share: 0, on: false },
  { id: "belanja", name: "Belanja", icon: "bag", color: "ungu", kind: "harian", share: 0, on: false },
];

export const ICON_CHOICES: IconKey[] = ["utensils", "bus", "coffee", "book", "play", "house", "phone", "heart", "bag", "shirt", "game", "gift", "laptop", "plane", "shield", "coins"];
export const COLOR_CHOICES: ColorKey[] = ["merah", "biru", "hijau", "ungu", "cokelat", "abu"];

/** Rounds to the nearest Rp5.000 so suggested budgets look like numbers people actually use. */
export const roundBudget = (n: number) => Math.max(0, Math.round(n / 5_000) * 5_000);

/** Splits income over the selected templates by share; any rounding remainder goes to Tabungan (or the last envelope). */
export function suggestBudgets(income: number, selected: EnvelopeTemplate[]): Record<string, number> {
  const total = selected.reduce((s, t) => s + (t.share || 5), 0) || 1;
  const out: Record<string, number> = {};
  for (const t of selected) out[t.id] = roundBudget((income * (t.share || 5)) / total);
  const diff = income - Object.values(out).reduce((s, v) => s + v, 0);
  const sink = selected.find((t) => t.kind === "tabungan") ?? selected[selected.length - 1];
  if (sink) out[sink.id] = Math.max(0, out[sink.id] + diff);
  return out;
}

/**
 * Splits the money someone actually has left over their envelopes, for people who start mid-period.
 * Returns the amount per envelope id; the amounts always add up to `remaining`.
 */
export function splitRemaining(remaining: number, envelopes: Envelope[]): Record<string, number> {
  const total = envelopes.reduce((s, e) => s + e.budget, 0) || 1;
  const out: Record<string, number> = {};
  for (const e of envelopes) out[e.id] = Math.floor((e.budget * remaining) / total);
  const largest = envelopes.reduce((a, b) => (b.budget > a.budget ? b : a), envelopes[0]);
  if (largest) out[largest.id] += remaining - Object.values(out).reduce((s, v) => s + v, 0);
  return out;
}

/**
 * Opening balance: lowers this period's budgets to the money that is really left. Next period starts
 * with the full budgets again. Stored as unpaired "pindah" rows, so no new kind is needed in the database.
 */
function openingAdjustments(remaining: number, envelopes: Envelope[], now: Date): Adjustment[] {
  const have = splitRemaining(remaining, envelopes);
  return envelopes
    .filter((e) => e.budget > have[e.id])
    .map((e) => ({ id: `adj-awal-${e.id}`, envelopeId: e.id, amount: have[e.id] - e.budget, kind: "pindah", note: "Terpakai sebelum mulai", at: now.toISOString() }));
}

export function createPersonal(input: { name: string; payday: number; envelopes: Envelope[]; now: Date; remaining?: number }): KantongState {
  const total = input.envelopes.reduce((s, e) => s + e.budget, 0);
  const { remaining = total } = input;
  return {
    version: 2,
    mode: "pribadi",
    profile: { name: input.name.trim() || "Kamu", payday: input.payday },
    envelopes: input.envelopes,
    transactions: [],
    adjustments: remaining < total ? openingAdjustments(remaining, input.envelopes, input.now) : [],
    subscriptions: [],
    goals: [],
    closedPeriods: [],
    createdAt: input.now.toISOString(),
  };
}

/** Two letters at most, uppercase first letter — for subscription tiles. */
export function monogramOf(name: string): string {
  const w = name.trim().split(/\s+/).filter(Boolean);
  if (!w.length) return "?";
  return w[0][0].toUpperCase();
}
