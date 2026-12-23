import { describe, expect, it } from "vitest";
import { budgetIn, daysLeft, formatRp, formatShort, leftoverIn, monthsUntil, periodFor, periodKey, previousPeriod, safeToday, shiftPeriod } from "./money";
import { seedExpired } from "./seed";
import { createPersonal, splitRemaining, suggestBudgets, TEMPLATES } from "./setup";
import type { KantongState } from "./types";

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);

function state(over: Partial<KantongState> = {}): KantongState {
  return {
    version: 2,
    mode: "demo",
    profile: { name: "Uji", payday: 1 },
    envelopes: [
      { id: "makan", name: "Makan", icon: "utensils", color: "merah", budget: 600_000, kind: "harian" },
      { id: "transport", name: "Transport", icon: "bus", color: "biru", budget: 300_000, kind: "harian" },
      { id: "langganan", name: "Langganan", icon: "play", color: "abu", budget: 50_000, kind: "tetap" },
      { id: "tabungan", name: "Tabungan", icon: "coins", color: "hijau", budget: 50_000, kind: "tabungan" },
    ],
    transactions: [],
    adjustments: [],
    subscriptions: [],
    goals: [],
    closedPeriods: [],
    createdAt: "2026-11-01T00:00:00.000Z",
    ...over,
  };
}
const tx = (envelopeId: string, amount: number, d: Date) => ({ id: `${envelopeId}-${+d}`, envelopeId, amount, note: "", spentAt: d.toISOString() });

describe("format", () => {
  it("formats rupiah with dot separators and a real minus sign", () => {
    expect(formatRp(42500)).toBe("Rp42.500");
    expect(formatRp(-15000)).toBe("−Rp15.000");
    expect(formatRp(0)).toBe("Rp0");
  });
  it("formats short amounts", () => {
    expect(formatShort(1_200_000)).toBe("Rp1,2 jt");
    expect(formatShort(8_000_000)).toBe("Rp8 jt");
    expect(formatShort(590_000)).toBe("Rp590rb");
    expect(formatShort(54_990)).toBe("Rp55rb");
    expect(formatShort(900)).toBe("Rp900");
  });
});

describe("periodFor", () => {
  it("runs from the 1st to the end of the month for payday 1", () => {
    const p = periodFor(at(2026, 11, 14), 1);
    expect(p.start).toEqual(new Date(2026, 10, 1));
    expect(p.end).toEqual(new Date(2026, 10, 30));
  });
  it("crosses months for a mid-month payday", () => {
    const before = periodFor(at(2026, 11, 10), 25);
    expect(before.start).toEqual(new Date(2026, 9, 25));
    expect(before.end).toEqual(new Date(2026, 10, 24));
    const onDay = periodFor(at(2026, 11, 25, 0), 25);
    expect(onDay.start).toEqual(new Date(2026, 10, 25));
  });
  it("clamps payday 31 to short months", () => {
    const p = periodFor(at(2027, 3, 5), 31);
    expect(p.start).toEqual(new Date(2027, 1, 28));
    expect(p.end).toEqual(new Date(2027, 2, 30));
  });
  it("finds the previous period across a year boundary", () => {
    const prev = previousPeriod(periodFor(at(2027, 1, 10), 1), 1);
    expect(prev.start).toEqual(new Date(2026, 11, 1));
    expect(prev.end).toEqual(new Date(2026, 11, 31));
  });
});

describe("safeToday", () => {
  it("splits the daily pool over the days left, ignoring fixed and saving envelopes", () => {
    // 14 Nov → 17 days left. Pool = 900.000. 900.000 / 17 = 52.941
    expect(daysLeft(at(2026, 11, 14), periodFor(at(2026, 11, 14), 1))).toBe(17);
    expect(safeToday(state(), at(2026, 11, 14))).toBe(52_941);
  });

  it("counts today's spending once: it lowers today's allowance, not the pool twice", () => {
    const s = state({ transactions: [tx("makan", 20_000, at(2026, 11, 14, 9))] });
    // (880.000 + 20.000) / 17 = 52.941 → minus 20.000 spent today
    expect(safeToday(s, at(2026, 11, 14))).toBe(32_941);
  });

  it("spending earlier in the period lowers the allowance for every remaining day", () => {
    const s = state({ transactions: [tx("transport", 170_000, at(2026, 11, 3))] });
    expect(safeToday(s, at(2026, 11, 14))).toBe(Math.floor(730_000 / 17));
  });

  it("goes negative when today is over budget", () => {
    const s = state({ transactions: [tx("makan", 100_000, at(2026, 11, 14, 9))] });
    expect(safeToday(s, at(2026, 11, 14))).toBe(52_941 - 100_000);
  });

  it("uses one day on the last day of the period", () => {
    const s = state({ transactions: [tx("makan", 600_000, at(2026, 11, 2))] });
    expect(safeToday(s, at(2026, 11, 30))).toBe(300_000);
  });

  it("ignores spending from the previous period", () => {
    const s = state({ transactions: [tx("makan", 500_000, at(2026, 10, 31))] });
    expect(safeToday(s, at(2026, 11, 14))).toBe(52_941);
  });
});

describe("monthsUntil", () => {
  it("never returns less than one month", () => {
    expect(monthsUntil(at(2026, 11, 14), "2027-03")).toBe(4);
    expect(monthsUntil(at(2026, 11, 14), "2026-11")).toBe(1);
  });
});

const adj = (envelopeId: string, amount: number, d: Date, kind: "pindah" | "pemasukan" = "pindah") => ({
  id: `${envelopeId}-${amount}-${+d}`,
  envelopeId,
  amount,
  kind,
  note: "",
  at: d.toISOString(),
});

describe("budget adjustments", () => {
  it("adds extra income and moves to the effective budget of that period only", () => {
    const s = state({ adjustments: [adj("makan", 170_000, at(2026, 11, 5), "pemasukan"), adj("makan", 999_000, at(2026, 10, 20))] });
    const makan = s.envelopes[0];
    expect(budgetIn(s, makan, periodFor(at(2026, 11, 14), 1))).toBe(770_000);
    // 900.000 + 170.000 = 1.070.000 over 17 days
    expect(safeToday(s, at(2026, 11, 14))).toBe(Math.floor(1_070_000 / 17));
  });

  it("a move between two daily envelopes does not change today's allowance", () => {
    const s = state({ adjustments: [adj("makan", -50_000, at(2026, 11, 9)), adj("transport", 50_000, at(2026, 11, 9))] });
    expect(safeToday(s, at(2026, 11, 14))).toBe(52_941);
  });

  it("moving money into savings lowers the daily allowance", () => {
    const s = state({ adjustments: [adj("makan", -170_000, at(2026, 11, 9)), adj("tabungan", 170_000, at(2026, 11, 9))] });
    expect(safeToday(s, at(2026, 11, 14))).toBe(Math.floor(730_000 / 17));
  });

  it("ignores archived envelopes", () => {
    const s = state();
    s.envelopes[1] = { ...s.envelopes[1], archived: true };
    expect(safeToday(s, at(2026, 11, 14))).toBe(Math.floor(600_000 / 17));
  });

  it("reports what was left in daily envelopes at the end of a period", () => {
    const s = state({ transactions: [tx("makan", 650_000, at(2026, 10, 10)), tx("transport", 100_000, at(2026, 10, 12))] });
    const oct = periodFor(at(2026, 10, 15), 1);
    expect(leftoverIn(s, oct)).toBe(900_000 - 750_000);
  });
});

describe("shiftPeriod", () => {
  it("steps back and forward by whole periods", () => {
    expect(periodKey(shiftPeriod(at(2026, 11, 14), 1, -1))).toBe("2026-10-01");
    expect(periodKey(shiftPeriod(at(2026, 11, 14), 1, -12))).toBe("2025-11-01");
    expect(periodKey(shiftPeriod(at(2026, 11, 14), 25, 1))).toBe("2026-11-25");
  });
});

describe("suggestBudgets", () => {
  it("allocates exactly the income across the default envelopes", () => {
    const picked = TEMPLATES.filter((t) => t.on);
    const out = suggestBudgets(3_000_000, picked);
    expect(Object.values(out).reduce((a, b) => a + b, 0)).toBe(3_000_000);
    expect(out.makan).toBe(1_200_000);
  });
});

describe("starting mid-period", () => {
  const now = at(2026, 12, 23);
  const envelopes = state().envelopes; // 1.000.000 per month

  it("splits what is left without losing a rupiah", () => {
    for (const left of [1, 333_333, 999_999]) {
      expect(Object.values(splitRemaining(left, envelopes)).reduce((a, b) => a + b, 0)).toBe(left);
    }
  });

  it("bases the daily number on the money that is left, then returns to full budgets", () => {
    const s = createPersonal({ name: "Uji", payday: 1, envelopes, now, remaining: 300_000 });
    const p = periodFor(now, 1);
    expect(envelopes.reduce((sum, e) => sum + budgetIn(s, e, p), 0)).toBe(300_000);
    expect(safeToday(s, now)).toBe(30_000); // 270.000 daily money over 9 days
    expect(safeToday(s, at(2027, 1, 1))).toBe(Math.floor(900_000 / 31));
  });

  it("adds nothing when the money is still untouched", () => {
    expect(createPersonal({ name: "Uji", payday: 1, envelopes, now, remaining: 1_000_000 }).adjustments).toEqual([]);
  });
});

describe("deleted envelopes and stale samples", () => {
  it("ignores today's spending from a deleted envelope", () => {
    const now = at(2026, 11, 30);
    const s = state({ transactions: [tx("transport", 100_000, now)] });
    s.envelopes[1].archived = true;
    expect(safeToday(s, now)).toBe(600_000);
  });

  it("renews the demo after three days or in a new month", () => {
    const made = at(2026, 11, 28).toISOString();
    expect(seedExpired(made, at(2026, 11, 30))).toBe(false);
    expect(seedExpired(made, at(2026, 12, 1))).toBe(true);
    expect(seedExpired(at(2026, 11, 14).toISOString(), at(2026, 11, 17))).toBe(true);
  });
});
