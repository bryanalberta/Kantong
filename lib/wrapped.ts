import { addDays, baseIncome, budgetIn, daysBetween, extraIncomeIn, inPeriod, periodLength, type Period } from "./money";
import type { Envelope, KantongState } from "./types";

export interface WrappedSummary {
  period: Period;
  /** Longest run of consecutive days with at least one record. */
  streak: number;
  days: number;
  total: number;
  income: number;
  /** Planned savings set aside at the start of the period. */
  saving: number;
  left: number;
  /** Envelope that ran out first, and on which date. */
  firstEmpty: { envelope: Envelope; date: Date } | null;
  /** Busiest two-hour window for daily spending, as [startHour, endHour]. */
  peak: { from: number; to: number; share: number; hours: number[] };
  /** Lowest-spending day. */
  cheapest: { date: Date; amount: number };
  txCount: number;
}

export function summarize(state: KantongState, p: Period): WrappedSummary | null {
  const txs = state.transactions.filter((t) => inPeriod(t.spentAt, p));
  if (txs.length === 0) return null;
  const days = periodLength(p);
  const daily = state.envelopes.filter((e) => e.kind === "harian");
  const dailyIds = new Set(daily.map((e) => e.id));

  // streak
  const recorded = new Array(days).fill(false);
  for (const t of txs) recorded[daysBetween(p.start, new Date(t.spentAt))] = true;
  let streak = 0;
  let run = 0;
  for (const r of recorded) {
    run = r ? run + 1 : 0;
    streak = Math.max(streak, run);
  }

  // totals
  const spendable = new Set(state.envelopes.filter((e) => e.kind !== "tabungan").map((e) => e.id));
  const total = txs.filter((t) => spendable.has(t.envelopeId)).reduce((s, t) => s + t.amount, 0);
  const income = baseIncome(state) + extraIncomeIn(state, p);
  const saving = state.envelopes.filter((e) => e.kind === "tabungan" && !e.archived).reduce((s, e) => s + e.budget, 0);
  // Moves between envelopes cancel out; what remains is money already spent before starting Kantong.
  const opening = state.adjustments.filter((a) => a.kind === "pindah" && inPeriod(a.at, p)).reduce((s, a) => s + a.amount, 0);
  const left = income + opening - saving - total;

  // first envelope to run out
  let firstEmpty: WrappedSummary["firstEmpty"] = null;
  for (const env of daily) {
    const sorted = txs.filter((t) => t.envelopeId === env.id).sort((a, b) => a.spentAt.localeCompare(b.spentAt));
    let acc = 0;
    for (const t of sorted) {
      acc += t.amount;
      if (acc >= budgetIn(state, env, p)) {
        const date = new Date(t.spentAt);
        if (!firstEmpty || date < firstEmpty.date) firstEmpty = { envelope: env, date };
        break;
      }
    }
  }

  // peak hours (06.00–23.59), counted by number of daily-envelope records
  const hours = new Array(18).fill(0);
  for (const t of txs) {
    if (!dailyIds.has(t.envelopeId)) continue;
    const h = new Date(t.spentAt).getHours();
    if (h >= 6) hours[h - 6] += 1;
  }
  let best = 0;
  for (let i = 1; i < hours.length - 1; i++) if (hours[i] + hours[i + 1] > hours[best] + hours[best + 1]) best = i;
  const dailyCount = hours.reduce((s, v) => s + v, 0) || 1;
  const peak = { from: best + 6, to: best + 8, share: Math.round(((hours[best] + hours[best + 1]) / dailyCount) * 100), hours };

  // cheapest day
  const perDay = new Array(days).fill(0);
  for (const t of txs) if (dailyIds.has(t.envelopeId)) perDay[daysBetween(p.start, new Date(t.spentAt))] += t.amount;
  let ci = 0;
  perDay.forEach((v, i) => {
    if (v < perDay[ci]) ci = i;
  });

  return {
    period: p,
    streak,
    days,
    total,
    income,
    saving,
    left,
    firstEmpty,
    peak,
    cheapest: { date: addDays(p.start, ci), amount: perDay[ci] },
    txCount: txs.length,
  };
}
