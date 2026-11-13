import { describe, expect, it } from "vitest";
import { daysLeft, formatRp, formatShort, monthsUntil, periodFor, previousPeriod, safeToday } from "./money";
import type { KantongState } from "./types";

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);

function state(over: Partial<KantongState> = {}): KantongState {
  return {
    version: 1,
    profile: { name: "Uji", payday: 1 },
    income: 1_000_000,
    envelopes: [
      { id: "makan", name: "Makan", icon: "utensils", color: "merah", budget: 600_000, kind: "harian" },
      { id: "transport", name: "Transport", icon: "bus", color: "biru", budget: 300_000, kind: "harian" },
      { id: "langganan", name: "Langganan", icon: "play", color: "abu", budget: 50_000, kind: "tetap" },
      { id: "tabungan", name: "Tabungan", icon: "coins", color: "hijau", budget: 50_000, kind: "tabungan" },
    ],
    transactions: [],
    subscriptions: [],
    goals: [],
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
