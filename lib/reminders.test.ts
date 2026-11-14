import { describe, expect, it } from "vitest";
import { computeReminders } from "./reminders";
import { subscriptionStatus } from "./subscriptions";
import type { KantongState } from "./types";

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);

function state(over: Partial<KantongState> = {}): KantongState {
  return {
    version: 2,
    mode: "pribadi",
    profile: { name: "Uji", payday: 1 },
    envelopes: [
      { id: "makan", name: "Makan", icon: "utensils", color: "merah", budget: 600_000, kind: "harian" },
      { id: "langganan", name: "Langganan", icon: "play", color: "abu", budget: 100_000, kind: "tetap" },
    ],
    transactions: [],
    adjustments: [],
    subscriptions: [{ id: "spotify", name: "Spotify", amount: 55_000, day: 16, monogram: "S", envelopeId: "langganan" }],
    goals: [],
    closedPeriods: [],
    createdAt: "2026-11-01T00:00:00.000Z",
    ...over,
  };
}
const tx = (envelopeId: string, amount: number, d: Date, subscriptionId?: string) => ({
  id: `${envelopeId}-${+d}`,
  envelopeId,
  amount,
  note: "",
  spentAt: d.toISOString(),
  subscriptionId,
});

describe("subscriptionStatus", () => {
  it("counts down to the due date and flips to paid once a payment is recorded this period", () => {
    const s = state();
    expect(subscriptionStatus(s, s.subscriptions[0], at(2026, 11, 14)).label).toBe("2 hari lagi");
    expect(subscriptionStatus(s, s.subscriptions[0], at(2026, 11, 18)).label).toBe("Lewat 2 hari");
    const paid = state({ transactions: [tx("langganan", 55_000, at(2026, 11, 15), "spotify")] });
    expect(subscriptionStatus(paid, paid.subscriptions[0], at(2026, 11, 18)).paid).toBe(true);
  });

  it("does not count last period's payment", () => {
    const s = state({ transactions: [tx("langganan", 55_000, at(2026, 10, 16), "spotify")] });
    expect(subscriptionStatus(s, s.subscriptions[0], at(2026, 11, 14)).paid).toBe(false);
  });
});

describe("computeReminders", () => {
  it("flags bills due soon as urgent and puts them first", () => {
    const r = computeReminders(state(), at(2026, 11, 15));
    expect(r[0]).toMatchObject({ id: "bill-spotify", tone: "urgent", group: "Tagihan" });
  });

  it("warns when a daily envelope runs low or goes over", () => {
    const low = computeReminders(state({ transactions: [tx("makan", 500_000, at(2026, 11, 10))] }), at(2026, 11, 10));
    expect(low.some((x) => x.id === "env-low-makan")).toBe(true);
    const over = computeReminders(state({ transactions: [tx("makan", 650_000, at(2026, 11, 10))] }), at(2026, 11, 10));
    expect(over.find((x) => x.id === "env-over-makan")?.tone).toBe("urgent");
  });

  it("asks to close last month once it has records and is not closed", () => {
    const s = state({ transactions: [tx("makan", 100_000, at(2026, 10, 10))] });
    expect(computeReminders(s, at(2026, 11, 3)).some((x) => x.id === "close-2026-10-01")).toBe(true);
    expect(computeReminders({ ...s, closedPeriods: ["2026-10-01"] }, at(2026, 11, 3)).some((x) => x.group === "Bulan")).toBe(false);
  });
});
