"use client";

import { CalendarDays, Search } from "lucide-react";
import { useState } from "react";
import { DailyBars } from "@/components/charts";
import { Ico } from "@/components/ui/icon";
import { AppBar, Chip, IconButton, Screen, SummaryCard } from "@/components/ui/primitives";
import { monthName } from "@/lib/format";
import { dailyTotals, daysBetween, txInPeriod } from "@/lib/money";
import { useKantong } from "@/lib/store";
import { ScreenSkeleton } from "./skeleton";
import { GroupedTransactions } from "./tx-list";

export function RiwayatScreen() {
  const view = useKantong();
  const [filter, setFilter] = useState("semua");
  const [query, setQuery] = useState("");
  if (!view) return <ScreenSkeleton title="Riwayat" />;
  const { state, now, period } = view;

  const totals = dailyTotals(state, period);
  const q = query.trim().toLowerCase();
  const list = txInPeriod(state, period).filter(
    (t) => (filter === "semua" || t.envelopeId === filter) && (!q || t.note.toLowerCase().includes(q)),
  );

  return (
    <Screen>
      <AppBar title="Riwayat" actions={<IconButton label="Pilih periode" icon={CalendarDays} />} />
      <SummaryCard label={`Pengeluaran ${monthName(period.start)}`} amount={totals.reduce((s, v) => s + v, 0)}>
        <DailyBars totals={totals} todayIndex={daysBetween(period.start, now)} start={period.start} end={period.end} />
      </SummaryCard>

      <label className="mb-3 mt-4 flex h-[46px] items-center gap-2.5 rounded-md border border-line bg-surface px-3.5 text-ink-3 focus-within:border-ink-3">
        <Ico icon={Search} size={18} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari catatan"
          aria-label="Cari catatan"
          className="min-w-0 flex-1 bg-transparent text-[14.5px] font-medium text-ink outline-none placeholder:text-ink-3"
        />
      </label>
      <div role="group" aria-label="Filter amplop" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 pt-0.5">
        <Chip pressed={filter === "semua"} onClick={() => setFilter("semua")}>
          Semua
        </Chip>
        {state.envelopes
          .filter((e) => e.kind !== "tabungan")
          .map((e) => (
            <Chip key={e.id} color={e.color} pressed={filter === e.id} onClick={() => setFilter(e.id)}>
              {e.name}
            </Chip>
          ))}
      </div>
      <div className="mt-2">
        <GroupedTransactions txs={list} envelopes={state.envelopes} now={now} empty="Tidak ada transaksi yang cocok." />
      </div>
    </Screen>
  );
}
