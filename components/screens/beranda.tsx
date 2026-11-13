"use client";

import { Bell, ChevronRight } from "lucide-react";
import Link from "next/link";
import { EnvelopeCard, EnvelopeStack } from "@/components/amplop/envelope";
import { useUI } from "@/components/app/ui-provider";
import { Ico } from "@/components/ui/icon";
import { Card, CategoryTile, Empty, IconButton, Screen, SectionHeader, cx } from "@/components/ui/primitives";
import { dayName, greeting, longDate, shortDate } from "@/lib/format";
import { addDays, daysBetween, daysLeft, formatRp, leftIn, nextPayday, periodLength, safeToday, sameDay } from "@/lib/money";
import { useKantong } from "@/lib/store";
import { AnimatedMoney } from "./animated-money";
import { ScreenSkeleton } from "./skeleton";
import { TxRow } from "./tx-list";

export function BerandaScreen() {
  const view = useKantong();
  const { bump, openSheet } = useUI();
  if (!view) return <ScreenSkeleton />;
  const { state, now, period } = view;

  const safe = safeToday(state, now);
  const left = daysLeft(now, period);
  const todayIndex = daysBetween(period.start, now);
  const totalLeft = state.envelopes.reduce((s, e) => s + (e.kind === "tabungan" ? e.budget : leftIn(state, e, period)), 0);
  const todayTx = state.transactions.filter((t) => sameDay(new Date(t.spentAt), now));
  const byId = new Map(state.envelopes.map((e) => [e.id, e]));

  // next unpaid subscription within the period
  const upcoming = state.subscriptions
    .map((s) => {
      let due = new Date(now.getFullYear(), now.getMonth(), s.day);
      if (due < addDays(now, 0) && !sameDay(due, now)) due = new Date(now.getFullYear(), now.getMonth() + 1, s.day);
      return { s, due, inDays: daysBetween(now, due) };
    })
    .filter((x) => x.inDays >= 0 && x.inDays <= 7)
    .sort((a, b) => a.inDays - b.inDays)[0];

  return (
    <Screen>
      <header className="mb-7 flex items-center gap-3">
        <button
          type="button"
          onClick={() => openSheet({ type: "profil" })}
          aria-label="Buka profil"
          className="grid size-[42px] flex-none place-items-center rounded-full bg-ink text-[15px] font-bold text-bg"
        >
          {state.profile.name[0]}
        </button>
        <div className="flex-1 leading-[1.3]">
          <b className="block text-[15.5px] font-bold">{greeting(now)}, {state.profile.name}</b>
          <small className="text-[13px] font-medium text-ink-2">{longDate(now)}</small>
        </div>
        <IconButton label={upcoming ? "Notifikasi, 1 baru" : "Notifikasi"} icon={Bell} dot={!!upcoming} />
      </header>

      <section>
        <div className="text-sm font-semibold text-ink-2">Aman dipakai hari ini</div>
        <AnimatedMoney value={safe} className={cx("mt-2.5 text-[60px]", safe < 0 && "text-merah")} />
        <p className="mt-3 max-w-[34ch] text-sm leading-normal text-ink-2">
          {safe >= 0
            ? "Kalau hari ini kamu belanja di bawah angka ini, jatah harianmu besok ikut naik."
            : `Hari ini sudah lewat ${formatRp(-safe)}. Jatah harian besok akan sedikit turun.`}
        </p>
        <div className="mt-[22px] flex gap-[3px]" aria-hidden>
          {Array.from({ length: periodLength(period) }, (_, i) => (
            <i key={i} className={cx("h-[26px] flex-1 rounded", i < todayIndex ? "hatch" : i === todayIndex ? "bg-ink" : "bg-surface-2")} />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs font-medium text-ink-3">
          <span>{shortDate(period.start)}</span>
          <span>
            <b className="font-bold text-ink">{left} hari</b> sampai kiriman
          </span>
          <span>{shortDate(nextPayday(period))}</span>
        </div>
      </section>

      <SectionHeader title="Amplop" aside={<span className="tnum">Sisa {formatRp(totalLeft)}</span>} />
      <EnvelopeStack>
        {state.envelopes.map((e) => (
          <EnvelopeCard key={e.id} env={e} left={leftIn(state, e, period)} bump={bump?.id === e.id ? bump.key : undefined} />
        ))}
      </EnvelopeStack>

      {upcoming && (
        <Link href="/target?tab=langganan" className="mt-4 flex w-full items-center gap-3 rounded-lg border border-line bg-surface px-3.5 py-3 text-left shadow-soft">
          <CategoryTile monogram={upcoming.s.monogram} />
          <span className="min-w-0 flex-1 leading-[1.3]">
            <b className="block truncate text-sm font-semibold">
              {upcoming.s.name} ditagih {upcoming.inDays === 0 ? "hari ini" : upcoming.inDays === 1 ? "besok" : dayName(upcoming.due)}
            </b>
            <small className="text-[12.5px] font-medium text-ink-2">{formatRp(upcoming.s.amount)} dari amplop Langganan</small>
          </span>
          <Ico icon={ChevronRight} size={18} className="text-ink-3" />
        </Link>
      )}

      <SectionHeader title="Hari ini" aside={<span className="tnum">{formatRp(-todayTx.reduce((s, t) => s + t.amount, 0))}</span>} />
      <Card>
        {todayTx.length ? (
          todayTx.map((t) => {
            const env = byId.get(t.envelopeId);
            return env ? <TxRow key={t.id} tx={t} env={env} /> : null;
          })
        ) : (
          <Empty>Belum ada catatan hari ini. Jajan apa tadi?</Empty>
        )}
      </Card>
    </Screen>
  );
}
