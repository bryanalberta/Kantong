"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { DailyBars } from "@/components/charts";
import { Ico } from "@/components/ui/icon";
import { AppBar, Chip, PeriodNav, Screen, SummaryCard } from "@/components/ui/primitives";
import { monthName } from "@/lib/format";
import { activeEnvelopes, dailyTotals, daysBetween, earliestOffset, formatRp, periodLength, shiftPeriod } from "@/lib/money";
import { useKantong } from "@/lib/store";
import { ScreenSkeleton } from "./skeleton";
import { GroupedEntries, entriesIn } from "./tx-list";

export function RiwayatScreen() {
  const view = useKantong();
  const [filter, setFilter] = useState("semua");
  const [query, setQuery] = useState("");
  const [offset, setOffset] = useState(0);
  if (!view) return <ScreenSkeleton title="Riwayat" />;
  const { state, now } = view;

  const p = shiftPeriod(now, state.profile.payday, offset);
  const current = offset === 0;
  const totals = dailyTotals(state, p);
  const q = query.trim().toLowerCase();
  const all = entriesIn(state, p, { adjustments: ["pemasukan"] });
  const income = all.reduce((s, e) => s + (e.kind === "adj" ? e.adj.amount : 0), 0);
  const list = all.filter((e) => {
    const envId = e.kind === "tx" ? e.tx.envelopeId : e.adj.envelopeId;
    const note = e.kind === "tx" ? e.tx.note : e.adj.note;
    return (filter === "semua" || envId === filter) && (!q || note.toLowerCase().includes(q));
  });
  const chips = activeEnvelopes(state).filter((e) => e.kind !== "tabungan");

  return (
    <Screen>
      <AppBar title="Riwayat" actions={<PeriodNav offset={offset} min={earliestOffset(state, now)} onChange={setOffset} />} />
      <SummaryCard label={`Pengeluaran ${monthName(p.start)} ${p.start.getFullYear()}`} amount={totals.reduce((s, v) => s + v, 0)}>
        {income > 0 && <div className="mt-2 text-[12.5px] font-semibold text-hijau">+{formatRp(income)} pemasukan tambahan</div>}
        <DailyBars totals={totals} todayIndex={current ? daysBetween(p.start, now) : periodLength(p) - 1} highlightToday={current} start={p.start} end={p.end} />
      </SummaryCard>

      <label className="mb-3 mt-4 flex h-[46px] items-center gap-2.5 rounded-md border border-line bg-surface px-3.5 text-ink-3 focus-within:border-ink-3">
        <Ico icon={Search} size={18} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari catatan"
          aria-label="Cari catatan"
          className="min-w-0 flex-1 bg-transparent text-[14.5px] font-medium text-ink outline-none focus-visible:outline-none placeholder:text-ink-3"
        />
      </label>
      <div role="group" aria-label="Filter amplop" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 pt-0.5">
        <Chip pressed={filter === "semua"} onClick={() => setFilter("semua")}>
          Semua
        </Chip>
        {chips.map((e) => (
          <Chip key={e.id} color={e.color} pressed={filter === e.id} onClick={() => setFilter(e.id)}>
            {e.name}
          </Chip>
        ))}
      </div>
      <div className="mt-2">
        <GroupedEntries
          entries={list}
          envelopes={state.envelopes}
          now={now}
          empty={all.length ? "Tidak ada catatan yang cocok." : current ? "Belum ada catatan di periode ini. Tekan tombol merah untuk mulai." : "Tidak ada catatan di periode ini."}
        />
      </div>
    </Screen>
  );
}
