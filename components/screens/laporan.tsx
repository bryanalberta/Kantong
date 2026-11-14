"use client";

import { ArrowDownRight, ArrowUpRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DailyBars, SplitBar } from "@/components/charts";
import { Ico } from "@/components/ui/icon";
import { AppBar, Card, CategoryTile, Empty, ListRow, PeriodNav, Screen, SectionHeader, SummaryCard, Trend } from "@/components/ui/primitives";
import { monthName } from "@/lib/format";
import {
  addDays,
  budgetIn,
  dailyTotals,
  daysBetween,
  earliestOffset,
  extraIncomeIn,
  formatRp,
  formatShort,
  inPeriod,
  periodLength,
  previousPeriod,
  shiftPeriod,
  spentIn,
  txInPeriod,
} from "@/lib/money";
import { useKantong } from "@/lib/store";
import { ScreenSkeleton } from "./skeleton";

export function LaporanScreen() {
  const view = useKantong();
  const [offset, setOffset] = useState(0);
  if (!view) return <ScreenSkeleton title="Laporan" />;
  const { state, now, prevPeriod } = view;

  const p = shiftPeriod(now, state.profile.payday, offset);
  const before = previousPeriod(p, state.profile.payday);
  const current = offset === 0;
  const month = `${monthName(p.start)} ${p.start.getFullYear()}`;

  // Envelopes used in this period: active ones plus deleted ones that still have spending here.
  const spendable = state.envelopes.filter((e) => e.kind !== "tabungan" && (!e.archived || spentIn(state, e.id, p) > 0));
  const rows = spendable.map((env) => ({ env, value: spentIn(state, env.id, p) })).sort((a, b) => b.value - a.value);
  const total = rows.reduce((s, r) => s + r.value, 0);
  const extra = extraIncomeIn(state, p);

  // Compare with the same number of days at the start of the previous period.
  const elapsed = current ? daysBetween(p.start, now) + 1 : periodLength(p);
  const cut = { start: before.start, end: addDays(before.start, Math.min(elapsed, periodLength(before)) - 1) };
  const ids = new Set(spendable.map((e) => e.id));
  const beforeTotal = state.transactions.filter((t) => ids.has(t.envelopeId) && inPeriod(t.spentAt, cut)).reduce((s, t) => s + t.amount, 0);
  const diff = beforeTotal ? Math.round(((total - beforeTotal) / beforeTotal) * 100) : 0;
  const beforeMonth = monthName(before.start);
  const hasWrapped = txInPeriod(state, prevPeriod).length > 0;

  return (
    <Screen>
      <AppBar title="Laporan" actions={<PeriodNav offset={offset} min={earliestOffset(state, now)} onChange={setOffset} />} />

      {current && hasWrapped && (
        <Link href="/wrapped" className="promo-surface mb-3 block overflow-hidden rounded-lg p-5 text-left">
          <small className="relative text-[13px] font-semibold opacity-70">Ringkasan {monthName(prevPeriod.start)} sudah siap</small>
          <h3 className="relative mt-1.5 max-w-[16ch] text-[22px] font-extrabold leading-[1.15] tracking-[-0.03em]">
            Kantong Wrapped {monthName(prevPeriod.start)} {prevPeriod.start.getFullYear()}
          </h3>
          <span className="relative mt-[18px] inline-flex h-[38px] items-center gap-2 rounded-xl bg-white px-3.5 text-sm font-bold text-[#121826]">
            <Ico icon={Sparkles} size={18} />
            Putar ringkasan
          </span>
        </Link>
      )}

      <SummaryCard label={`Total keluar ${month}`} amount={total}>
        {beforeTotal > 0 && total > 0 && (
          <Trend tone={diff <= 0 ? "good" : "bad"} icon={diff <= 0 ? ArrowDownRight : ArrowUpRight}>
            {diff <= 0 ? `${Math.abs(diff)}% lebih hemat dari ${beforeMonth}` : `${diff}% lebih boros dari ${beforeMonth}`}
          </Trend>
        )}
        {extra > 0 && <div className="mt-3 text-[12.5px] font-semibold text-hijau">+{formatRp(extra)} pemasukan tambahan bulan ini</div>}
        {total > 0 && <SplitBar items={rows} />}
      </SummaryCard>

      <Card className="mt-3">
        {total > 0 ? (
          rows.map(({ env, value }) => (
            <ListRow
              key={env.id}
              href={env.archived ? undefined : `/amplop/${env.id}`}
              lead={<CategoryTile icon={env.icon} color={env.color} />}
              title={env.archived ? `${env.name} (dihapus)` : env.name}
              subtitle={`${Math.round((value / total) * 100)}% dari total`}
              end={formatRp(value)}
              endSub={`dari ${formatShort(budgetIn(state, env, p))}`}
            />
          ))
        ) : (
          <Empty>Belum ada pengeluaran di {month}.</Empty>
        )}
      </Card>

      <SectionHeader title="Per hari" aside={month} />
      <Card className="px-[18px] pb-4 pt-1">
        <DailyBars
          totals={dailyTotals(state, p)}
          todayIndex={current ? daysBetween(p.start, now) : periodLength(p) - 1}
          highlightToday={current}
          start={p.start}
          end={p.end}
        />
      </Card>
    </Screen>
  );
}
