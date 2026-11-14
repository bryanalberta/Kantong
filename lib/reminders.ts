import { monthName } from "./format";
import { activeEnvelopes, budgetIn, daysLeft, formatRp, leftIn, leftoverIn, monthsUntil, periodFor, periodKey, previousPeriod, txInPeriod } from "./money";
import { upcomingBills } from "./subscriptions";
import type { KantongState } from "./types";

export type ReminderTarget =
  | { kind: "langganan"; id: string }
  | { kind: "amplop"; id: string }
  | { kind: "target"; id: string }
  | { kind: "beranda" };

export interface Reminder {
  id: string;
  title: string;
  body: string;
  tone: "urgent" | "info";
  /** Group label in the list. */
  group: "Tagihan" | "Amplop" | "Target" | "Bulan";
  target: ReminderTarget;
}

/** Share of the budget below which a daily envelope counts as running low. */
const LOW = 0.2;

/** Everything worth the person's attention right now, most urgent first. */
export function computeReminders(state: KantongState, now: Date): Reminder[] {
  const p = periodFor(now, state.profile.payday);
  const out: Reminder[] = [];

  for (const { sub, status } of upcomingBills(state, now)) {
    const when = status.inDays < 0 ? `lewat ${-status.inDays} hari` : status.inDays === 0 ? "jatuh tempo hari ini" : status.inDays === 1 ? "jatuh tempo besok" : `jatuh tempo ${status.inDays} hari lagi`;
    out.push({
      id: `bill-${sub.id}`,
      group: "Tagihan",
      title: `${sub.name} ${when}`,
      body: `${formatRp(sub.amount)}. Ketuk untuk menandai sudah dibayar.`,
      tone: status.inDays <= 1 ? "urgent" : "info",
      target: { kind: "langganan", id: sub.id },
    });
  }

  const remainingDays = daysLeft(now, p);
  for (const env of activeEnvelopes(state).filter((e) => e.kind === "harian")) {
    const budget = budgetIn(state, env, p);
    const left = leftIn(state, env, p);
    if (left < 0) {
      out.push({
        id: `env-over-${env.id}`,
        group: "Amplop",
        title: `Amplop ${env.name} terlewati ${formatRp(-left)}`,
        body: "Pindahkan dana dari amplop lain supaya jatah harian tetap akurat.",
        tone: "urgent",
        target: { kind: "amplop", id: env.id },
      });
    } else if (budget > 0 && left / budget < LOW && remainingDays > 3) {
      out.push({
        id: `env-low-${env.id}`,
        group: "Amplop",
        title: `Amplop ${env.name} tinggal ${formatRp(left)}`,
        body: `Sisa ${Math.round((left / budget) * 100)}% untuk ${remainingDays} hari lagi.`,
        tone: "info",
        target: { kind: "amplop", id: env.id },
      });
    }
  }

  const prev = previousPeriod(p, state.profile.payday);
  if (!state.closedPeriods.includes(periodKey(prev)) && txInPeriod(state, prev).length > 0) {
    const left = leftoverIn(state, prev);
    out.push({
      id: `close-${periodKey(prev)}`,
      group: "Bulan",
      title: `${monthName(prev.start)} belum ditutup`,
      body: left > 0 ? `Ada sisa ${formatRp(left)} yang bisa dipindah ke Tabungan.` : "Tutup bulan untuk mulai lembaran baru.",
      tone: "info",
      target: { kind: "beranda" },
    });
  }

  for (const g of state.goals) {
    if (g.saved >= g.target) continue;
    if (monthsUntil(now, g.deadline) <= 1) {
      out.push({
        id: `goal-${g.id}`,
        group: "Target",
        title: `Target ${g.name} tinggal sebulan`,
        body: `Masih kurang ${formatRp(g.target - g.saved)}.`,
        tone: "info",
        target: { kind: "target", id: g.id },
      });
    }
  }

  return out.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === "urgent" ? -1 : 1));
}
