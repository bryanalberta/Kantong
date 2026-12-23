"use client";

import { Bell, ChevronRight, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { EnvelopeCard, EnvelopeStack } from "@/components/amplop/envelope";
import { useUI } from "@/components/app/ui-provider";
import { Ico } from "@/components/ui/icon";
import { Button, Card, CategoryTile, Empty, IconButton, Screen, SectionHeader, cx } from "@/components/ui/primitives";
import { dayName, greeting, longDate, monthName, shortDate } from "@/lib/format";
import {
  activeEnvelopes,
  budgetIn,
  daysBetween,
  daysLeft,
  formatRp,
  leftIn,
  leftoverIn,
  nextPayday,
  periodKey,
  periodLength,
  safeToday,
  sameDay,
  savingsEnvelope,
  txInPeriod,
} from "@/lib/money";
import { actions, useHasPersonal, useKantong } from "@/lib/store";
import { computeReminders } from "@/lib/reminders";
import { upcomingBills } from "@/lib/subscriptions";
import { AnimatedMoney } from "./animated-money";
import { ScreenSkeleton } from "./skeleton";
import { EntryRow, entriesIn } from "./tx-list";

export function BerandaScreen() {
  const view = useKantong();
  const router = useRouter();
  const hasPersonal = useHasPersonal();
  const { bump, openSheet, showToast } = useUI();
  if (!view) return <ScreenSkeleton />;
  const { state, now, period, prevPeriod } = view;

  const envelopes = activeEnvelopes(state);
  const safe = safeToday(state, now);
  const todayIndex = daysBetween(period.start, now);
  const totalLeft = envelopes.reduce((s, e) => s + leftIn(state, e, period), 0);
  const today = entriesIn(state, period, { adjustments: ["pemasukan"] }).filter((e) => sameDay(new Date(e.at), now));
  const todaySpent = today.reduce((s, e) => s + (e.kind === "tx" ? e.tx.amount : 0), 0);
  const byId = new Map(state.envelopes.map((e) => [e.id, e]));
  const bills = upcomingBills(state, now);
  const reminders = computeReminders(state, now);
  const bill = bills[0];

  // Month close: offered once the previous period has records and has not been closed.
  const prevKey = periodKey(prevPeriod);
  const prevLeft = leftoverIn(state, prevPeriod);
  const savings = savingsEnvelope(state);
  const showClose = !state.closedPeriods.includes(prevKey) && txInPeriod(state, prevPeriod).length > 0;
  const prevMonth = monthName(prevPeriod.start);
  const close = (move: boolean) => {
    const amount = move ? Math.max(0, prevLeft) : 0;
    const undo = actions.closePeriod(prevKey, amount, prevMonth);
    showToast(amount > 0 ? `${formatRp(amount)} dipindahkan ke Tabungan` : `${prevMonth} ditutup`, undo);
  };

  return (
    <Screen>
      {state.mode === "demo" && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-md bg-surface-2 py-2 pl-3.5 pr-2 text-[13px] font-medium text-ink-2">
          <span>Kamu sedang melihat data contoh.</span>
          <button type="button" onClick={() => (hasPersonal ? actions.switchMode("pribadi") : router.push("/mulai"))} className="h-8 flex-none rounded-[10px] bg-surface px-3 font-semibold text-ink shadow-soft">
            {hasPersonal ? "Buka data pribadi" : "Mulai pakai sendiri"}
          </button>
        </div>
      )}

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
          <b className="block text-[15.5px] font-bold">
            {greeting(now)}, {state.profile.name}
          </b>
          <small className="text-[13px] font-medium text-ink-2">{longDate(now)}</small>
        </div>
        <IconButton
          label={reminders.length ? `Pengingat, ${reminders.length} baru` : "Pengingat"}
          icon={Bell}
          dot={reminders.length > 0}
          onClick={() => openSheet({ type: "pengingat" })}
        />
      </header>

      <section>
        <div className="text-sm font-semibold text-ink-2">Aman dipakai hari ini</div>
        <AnimatedMoney value={safe} className={cx("mt-2.5 text-[60px]", safe < 0 && "text-merah")} />
        <p className="mt-3 max-w-[34ch] text-sm leading-normal text-ink-2">
          {envelopes.every((e) => e.kind !== "harian")
            ? "Tambahkan amplop jajan harian untuk melihat jatah harianmu."
            : safe >= 0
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
            <b className="font-bold text-ink">{daysLeft(now, period)} hari</b> sampai kiriman
          </span>
          <span>{shortDate(nextPayday(period))}</span>
        </div>
      </section>

      {showClose && (
        <div className="promo-surface mt-7 overflow-hidden rounded-lg p-5">
          <small className="relative text-[13px] font-semibold opacity-70">{prevMonth} sudah selesai</small>
          <h3 className="relative mt-1.5 text-xl font-extrabold leading-snug tracking-[-0.025em]">
            {prevLeft > 0 ? `Ada sisa ${formatRp(prevLeft)} dari amplop harian.` : `Amplop harian lewat ${formatRp(-prevLeft)}.`}
          </h3>
          <p className="relative mt-1.5 text-[13.5px] leading-relaxed opacity-75">
            {prevLeft > 0 && savings ? "Pindahkan ke Tabungan supaya tidak terpakai tanpa sadar." : "Tutup bulan ini untuk mulai lembaran baru."}
          </p>
          <div className="relative mt-4 flex flex-wrap gap-2">
            {prevLeft > 0 && savings && (
              <button type="button" onClick={() => close(true)} className="h-10 rounded-xl bg-white px-4 text-sm font-bold text-[#121826]">
                Pindahkan ke Tabungan
              </button>
            )}
            <button type="button" onClick={() => close(false)} className="h-10 rounded-xl bg-white/12 px-4 text-sm font-bold">
              {prevLeft > 0 && savings ? "Tutup tanpa memindah" : "Tutup bulan"}
            </button>
          </div>
        </div>
      )}

      <SectionHeader title="Amplop" aside={<span className="tnum">Sisa {formatRp(totalLeft)}</span>} />
      {envelopes.length ? (
        <EnvelopeStack>
          {envelopes.map((e) => (
            <EnvelopeCard key={e.id} env={e} left={leftIn(state, e, period)} budget={budgetIn(state, e, period)} bump={bump?.id === e.id ? bump.key : undefined} />
          ))}
        </EnvelopeStack>
      ) : (
        <Card>
          <Empty>Belum ada amplop. Buat amplop pertama untuk mulai membagi uang bulananmu.</Empty>
        </Card>
      )}
      <Button variant="dashed" icon={Plus} className="mt-3" onClick={() => openSheet({ type: "amplop" })}>
        Tambah amplop
      </Button>

      {bill && (
        <button
          type="button"
          onClick={() => openSheet({ type: "langganan", id: bill.sub.id })}
          className="mt-4 flex w-full items-center gap-3 rounded-lg border border-line bg-surface px-3.5 py-3 text-left shadow-soft"
        >
          <CategoryTile monogram={bill.sub.monogram} />
          <span className="min-w-0 flex-1 leading-[1.3]">
            <b className="block truncate text-sm font-semibold">
              {bill.sub.name}{" "}
              {bill.status.inDays < 0
                ? `lewat ${-bill.status.inDays} hari`
                : bill.status.inDays === 0
                  ? "ditagih hari ini"
                  : bill.status.inDays === 1
                    ? "ditagih besok"
                    : `ditagih ${dayName(bill.status.due)}`}
            </b>
            <small className="text-[12.5px] font-medium text-ink-2">
              {formatRp(bill.sub.amount)}
              {bills.length > 1 ? `, dan ${bills.length - 1} tagihan lain` : ", ketuk untuk menandai dibayar"}
            </small>
          </span>
          <Ico icon={ChevronRight} size={18} className="text-ink-3" />
        </button>
      )}

      <SectionHeader title="Hari ini" aside={<span className="tnum">{formatRp(-todaySpent)}</span>} />
      <Card>
        {today.length ? (
          today.map((e) => {
            const env = byId.get(e.kind === "tx" ? e.tx.envelopeId : e.adj.envelopeId);
            return env ? <EntryRow key={e.kind === "tx" ? e.tx.id : e.adj.id} entry={e} env={env} /> : null;
          })
        ) : (
          <Empty>Belum ada catatan hari ini. Jajan apa tadi?</Empty>
        )}
      </Card>
    </Screen>
  );
}
