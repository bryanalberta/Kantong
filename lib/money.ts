import type { Envelope, KantongState, Transaction } from "./types";

/* =========================================================
   Formatting
   ========================================================= */
const MINUS = "−";

/** Rp42.500 / −Rp15.000 */
export function formatRp(n: number): string {
  const a = Math.abs(Math.round(n));
  return `${n < 0 ? MINUS : ""}Rp${a.toLocaleString("id-ID")}`;
}

/** 42.500 (no currency, absolute) — for the big MoneyDisplay. */
export function formatDigits(n: number): string {
  return Math.abs(Math.round(n)).toLocaleString("id-ID");
}

/** Rp1,2 jt / Rp590rb / Rp900 */
export function formatShort(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? MINUS : "";
  if (a >= 1_000_000) {
    return `${sign}Rp${(a / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  }
  if (a >= 1_000) return `${sign}Rp${Math.round(a / 1_000)}rb`;
  return `${sign}Rp${Math.round(a)}`;
}

/* =========================================================
   Dates & periods
   ========================================================= */
export interface Period {
  /** Local midnight of the first day. */
  start: Date;
  /** Local midnight of the last day (inclusive). */
  end: Date;
}

const DAY_MS = 86_400_000;

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Whole calendar days from a to b (b - a). DST-safe because both are rounded. */
export const daysBetween = (a: Date, b: Date) => Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY_MS);

/** Payday clamped to the month length, e.g. payday 31 in February → 28/29. */
function paydayIn(y: number, m: number, payday: number): Date {
  const yy = y + Math.floor(m / 12);
  const mm = ((m % 12) + 12) % 12;
  return new Date(yy, mm, Math.min(payday, daysInMonth(yy, mm)));
}

/** The budgeting period containing `now`, running from payday to the day before the next payday. */
export function periodFor(now: Date, payday: number): Period {
  const y = now.getFullYear();
  const m = now.getMonth();
  const thisMonth = paydayIn(y, m, payday);
  const start = startOfDay(now) >= thisMonth ? thisMonth : paydayIn(y, m - 1, payday);
  const next = paydayIn(start.getFullYear(), start.getMonth() + 1, payday);
  return { start, end: addDays(next, -1) };
}

export function previousPeriod(p: Period, payday: number): Period {
  return periodFor(addDays(p.start, -1), payday);
}

export const periodLength = (p: Period) => daysBetween(p.start, p.end) + 1;

/** Days left including today, never below 1. */
export const daysLeft = (now: Date, p: Period) => Math.max(1, daysBetween(now, p.end) + 1);

export function inPeriod(iso: string | Date, p: Period): boolean {
  const t = (typeof iso === "string" ? new Date(iso) : iso).getTime();
  return t >= p.start.getTime() && t < addDays(p.end, 1).getTime();
}

export function nextPayday(p: Period): Date {
  return addDays(p.end, 1);
}

/* =========================================================
   Budget maths
   ========================================================= */
export function txInPeriod(state: KantongState, p: Period): Transaction[] {
  return state.transactions.filter((t) => inPeriod(t.spentAt, p));
}

export function spentIn(state: KantongState, envelopeId: string, p: Period): number {
  let s = 0;
  for (const t of state.transactions) if (t.envelopeId === envelopeId && inPeriod(t.spentAt, p)) s += t.amount;
  return s;
}

/** Envelopes still in use (not deleted). */
export const activeEnvelopes = (state: KantongState) => state.envelopes.filter((e) => !e.archived);

export const savingsEnvelope = (state: KantongState) => activeEnvelopes(state).find((e) => e.kind === "tabungan");

/** Sum of budget adjustments (moves, extra income, deposits) for an envelope within a period. */
export function adjustedIn(state: KantongState, envelopeId: string, p: Period): number {
  let s = 0;
  for (const a of state.adjustments) if (a.envelopeId === envelopeId && inPeriod(a.at, p)) s += a.amount;
  return s;
}

/** Effective budget in a period = base budget + adjustments in that period. */
export function budgetIn(state: KantongState, env: Envelope, p: Period): number {
  return env.budget + adjustedIn(state, env.id, p);
}

export function leftIn(state: KantongState, env: Envelope, p: Period): number {
  return budgetIn(state, env, p) - spentIn(state, env.id, p);
}

/** Monthly allocation: the sum of every active envelope's base budget. */
export const baseIncome = (state: KantongState) => activeEnvelopes(state).reduce((s, e) => s + e.budget, 0);

/** Extra income recorded in a period. */
export function extraIncomeIn(state: KantongState, p: Period): number {
  return state.adjustments.filter((a) => a.kind === "pemasukan" && inPeriod(a.at, p)).reduce((s, a) => s + a.amount, 0);
}

/** What is left across daily envelopes at the end of a period (negative when overspent). */
export function leftoverIn(state: KantongState, p: Period): number {
  return state.envelopes.filter((e) => e.kind === "harian").reduce((s, e) => s + leftIn(state, e, p), 0);
}

/** Stable key for a period: its start date as YYYY-MM-DD. */
export function periodKey(p: Period): string {
  const d = p.start;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The period `offset` steps away from the one containing `now` (negative = earlier). */
export function shiftPeriod(now: Date, payday: number, offset: number): Period {
  let p = periodFor(now, payday);
  for (let i = 0; i > offset; i--) p = previousPeriod(p, payday);
  for (let i = 0; i < offset; i++) p = periodFor(addDays(p.end, 1), payday);
  return p;
}

/** Spending on a calendar day, limited to envelopes of the given kinds. */
export function spentOnDay(state: KantongState, day: Date, kinds: Envelope["kind"][] = ["harian"]): number {
  const ids = new Set(state.envelopes.filter((e) => kinds.includes(e.kind)).map((e) => e.id));
  let s = 0;
  for (const t of state.transactions) if (ids.has(t.envelopeId) && sameDay(new Date(t.spentAt), day)) s += t.amount;
  return s;
}

/**
 * "Aman dipakai hari ini"
 *
 *   sisa_harian   = sisa semua amplop harian aktif di periode ini
 *                   (anggaran dasar + pindah dana + pemasukan tambahan − pengeluaran)
 *   awal_hari_ini = sisa_harian + pengeluaran harian hari ini
 *   aman          = floor(awal_hari_ini / hari_tersisa) - pengeluaran harian hari ini
 *
 * Negative means today's spending already went over the daily allowance.
 */
export function safeToday(state: KantongState, now: Date): number {
  const p = periodFor(now, state.profile.payday);
  const pool = activeEnvelopes(state).filter((e) => e.kind === "harian").reduce((s, e) => s + leftIn(state, e, p), 0);
  const today = spentOnDay({ ...state, envelopes: activeEnvelopes(state) }, now);
  return Math.floor((pool + today) / daysLeft(now, p)) - today;
}

/** Daily allowance for one envelope for the rest of the period, including what was spent today. */
export function envelopeDailyAllowance(state: KantongState, env: Envelope, now: Date): number {
  const p = periodFor(now, state.profile.payday);
  const todays = state.transactions
    .filter((t) => t.envelopeId === env.id && sameDay(new Date(t.spentAt), now))
    .reduce((s, t) => s + t.amount, 0);
  return Math.max(0, Math.floor((leftIn(state, env, p) + todays) / daysLeft(now, p)));
}

/** Total spending per day of the period (all non-saving envelopes). */
export function dailyTotals(state: KantongState, p: Period): number[] {
  const out = new Array(periodLength(p)).fill(0);
  const ids = new Set(state.envelopes.filter((e) => e.kind !== "tabungan").map((e) => e.id));
  for (const t of state.transactions) {
    if (!ids.has(t.envelopeId) || !inPeriod(t.spentAt, p)) continue;
    out[daysBetween(p.start, new Date(t.spentAt))] += t.amount;
  }
  return out;
}

/** Months from now until a YYYY-MM deadline, at least 1. */
export function monthsUntil(now: Date, deadline: string): number {
  const [y, m] = deadline.split("-").map(Number);
  return Math.max(1, (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth()));
}

/** How many periods back the oldest record goes (0 when everything is in the current period). */
export function earliestOffset(state: KantongState, now: Date): number {
  const times = [...state.transactions.map((t) => t.spentAt), ...state.adjustments.map((a) => a.at)];
  if (!times.length) return 0;
  const oldest = new Date(times.reduce((a, b) => (a < b ? a : b)));
  let offset = 0;
  let p = periodFor(now, state.profile.payday);
  while (oldest < p.start && offset > -120) {
    p = previousPeriod(p, state.profile.payday);
    offset--;
  }
  return offset;
}

/** Label for quick-amount chips: 10rb, 250rb, 1 jt. */
export function formatChip(n: number): string {
  return n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt` : `${Math.round(n / 1_000)}rb`;
}
