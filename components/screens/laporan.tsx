"use client";

import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { DailyBars, SplitBar } from "@/components/charts";
import { Ico } from "@/components/ui/icon";
import { AppBar, Card, CategoryTile, IconButton, ListRow, Screen, SectionHeader, SummaryCard, Trend } from "@/components/ui/primitives";
import { monthName } from "@/lib/format";
import { addDays, dailyTotals, daysBetween, formatRp, formatShort, inPeriod, spentIn } from "@/lib/money";
import { useKantong } from "@/lib/store";
import { ScreenSkeleton } from "./skeleton";

export function LaporanScreen() {
  const view = useKantong();
  if (!view) return <ScreenSkeleton title="Laporan" />;
  const { state, now, period, prevPeriod } = view;

  const spendable = state.envelopes.filter((e) => e.kind !== "tabungan");
  const rows = spendable.map((env) => ({ env, value: spentIn(state, env.id, period) })).sort((a, b) => b.value - a.value);
  const total = rows.reduce((s, r) => s + r.value, 0);

  // Compare with the same number of days at the start of the previous period.
  const elapsed = daysBetween(period.start, now) + 1;
  const prevCut = { start: prevPeriod.start, end: addDays(prevPeriod.start, elapsed - 1) };
  const ids = new Set(spendable.map((e) => e.id));
  const prevTotal = state.transactions.filter((t) => ids.has(t.envelopeId) && inPeriod(t.spentAt, prevCut)).reduce((s, t) => s + t.amount, 0);
  const diff = prevTotal ? Math.round(((total - prevTotal) / prevTotal) * 100) : 0;
  const prevMonth = monthName(prevPeriod.start);

  return (
    <Screen>
      <AppBar
        title="Laporan"
        actions={
          <>
            <IconButton label="Periode sebelumnya" icon={ChevronLeft} />
            <IconButton label="Periode berikutnya" icon={ChevronRight} disabled />
          </>
        }
      />

      <Link href="/wrapped" className="promo-surface block overflow-hidden rounded-lg p-5 text-left">
        <small className="relative text-[13px] font-semibold opacity-70">Ringkasan {prevMonth} sudah siap</small>
        <h3 className="relative mt-1.5 max-w-[16ch] text-[22px] font-extrabold leading-[1.15] tracking-[-0.03em]">
          Kantong Wrapped {prevMonth} {prevPeriod.start.getFullYear()}
        </h3>
        <span className="relative mt-[18px] inline-flex h-[38px] items-center gap-2 rounded-xl bg-white px-3.5 text-sm font-bold text-[#121826]">
          <Ico icon={Sparkles} size={18} />
          Putar ringkasan
        </span>
      </Link>

      <SummaryCard label={`Total keluar ${monthName(period.start)}`} amount={total} className="mt-3">
        {prevTotal > 0 && (
          <Trend tone={diff <= 0 ? "good" : "bad"} icon={diff <= 0 ? ArrowDownRight : ArrowUpRight}>
            {diff <= 0 ? `${Math.abs(diff)}% lebih hemat dari ${prevMonth}` : `${diff}% lebih boros dari ${prevMonth}`}
          </Trend>
        )}
        <SplitBar items={rows} />
      </SummaryCard>

      <Card className="mt-3">
        {rows.map(({ env, value }) => (
          <ListRow
            key={env.id}
            href={`/amplop/${env.id}`}
            lead={<CategoryTile icon={env.icon} color={env.color} />}
            title={env.name}
            subtitle={`${total ? Math.round((value / total) * 100) : 0}% dari total`}
            end={formatRp(value)}
            endSub={`dari ${formatShort(env.budget)}`}
          />
        ))}
      </Card>

      <SectionHeader title="Per hari" aside={monthName(period.start)} />
      <Card className="px-[18px] pb-4 pt-1">
        <DailyBars totals={dailyTotals(state, period)} todayIndex={daysBetween(period.start, now)} start={period.start} end={period.end} />
      </Card>
    </Screen>
  );
}
