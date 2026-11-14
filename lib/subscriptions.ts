import { daysBetween, daysInMonth, periodFor } from "./money";
import type { KantongState, Subscription } from "./types";

export interface SubscriptionStatus {
  paid: boolean;
  /** Due date in the current period. */
  due: Date;
  /** Days until due; negative when overdue. */
  inDays: number;
  label: string;
  tone: "neutral" | "soon" | "ok";
}

/** Due date of a subscription inside the period that contains `now`, clamped to short months. */
export function dueDate(sub: Subscription, now: Date, payday: number): Date {
  const p = periodFor(now, payday);
  // Try the start month first, then the following month, and take the one inside the period.
  for (let m = 0; m < 2; m++) {
    const y = p.start.getFullYear();
    const mm = p.start.getMonth() + m;
    const d = new Date(y, mm, Math.min(sub.day, daysInMonth(y, mm)));
    if (d >= p.start && d <= p.end) return d;
  }
  return p.start;
}

export function subscriptionStatus(state: KantongState, sub: Subscription, now: Date): SubscriptionStatus {
  const p = periodFor(now, state.profile.payday);
  const paid = state.transactions.some((t) => t.subscriptionId === sub.id && new Date(t.spentAt) >= p.start);
  const due = dueDate(sub, now, state.profile.payday);
  const inDays = daysBetween(now, due);
  if (paid) return { paid, due, inDays, label: "Terbayar", tone: "ok" };
  if (inDays < 0) return { paid, due, inDays, label: `Lewat ${-inDays} hari`, tone: "soon" };
  if (inDays === 0) return { paid, due, inDays, label: "Hari ini", tone: "soon" };
  return { paid, due, inDays, label: `${inDays} hari lagi`, tone: inDays <= 3 ? "soon" : "neutral" };
}

/** Unpaid bills that are overdue or due within a week, most urgent first. */
export function upcomingBills(state: KantongState, now: Date) {
  return state.subscriptions
    .map((sub) => ({ sub, status: subscriptionStatus(state, sub, now) }))
    .filter((x) => !x.status.paid && x.status.inDays <= 7)
    .sort((a, b) => a.status.inDays - b.status.inDays);
}
