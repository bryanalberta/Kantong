"use client";

import { Check, UserRound, Wand2 } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { AmountField, FieldLabel, Stepper, TextField } from "@/components/ui/form";
import { CategoryIcon, Ico, colorVar } from "@/components/ui/icon";
import { Button, PushBar, cx } from "@/components/ui/primitives";
import { daysBetween, daysLeft, formatDigits, formatRp, periodFor } from "@/lib/money";
import { createPersonal, suggestBudgets, TEMPLATES, type EnvelopeTemplate } from "@/lib/setup";
import { actions, useHasPersonal } from "@/lib/store";
import type { Envelope } from "@/lib/types";

const STEPS = ["Nama", "Uang bulanan", "Amplop", "Bagi uang"] as const;
const KIND_LABEL = { harian: "Jajan harian", tetap: "Tagihan tetap", tabungan: "Tabungan" } as const;

export function Onboarding() {
  const router = useRouter();
  const hasPersonal = useHasPersonal();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [income, setIncome] = useState(0);
  const [payday, setPayday] = useState(1);
  const [picked, setPicked] = useState<string[]>(TEMPLATES.filter((t) => t.on).map((t) => t.id));
  const [budgets, setBudgets] = useState<Record<string, number>>({});
  /** Set when leaving step 1, so nothing on this page depends on the clock while it is prerendered. */
  const [today, setToday] = useState<Date | null>(null);
  const [remainingNow, setRemainingNow] = useState(0);

  // Starting mid-period means part of the money is already gone; without this the daily number is far too high.
  const period = today && periodFor(today, payday);
  const midPeriod = !!today && !!period && daysBetween(period.start, today) > 0;

  const selected = TEMPLATES.filter((t) => picked.includes(t.id));
  const allocated = selected.reduce((s, t) => s + (budgets[t.id] ?? 0), 0);
  const remaining = income - allocated;

  const autoSplit = () => setBudgets(suggestBudgets(income, selected));
  const toggle = (t: EnvelopeTemplate) => setPicked((p) => (p.includes(t.id) ? p.filter((x) => x !== t.id) : [...p, t.id]));

  const incomeOk = income >= 10_000 && (!midPeriod || (remainingNow > 0 && remainingNow <= income));
  const canNext = [name.trim().length > 0, incomeOk, selected.length > 0 && selected.some((t) => t.kind === "harian"), remaining === 0][step];
  const hint = [
    "Isi nama dulu.",
    income < 10_000 ? "Isi uang bulanan minimal Rp10.000." : remainingNow > income ? "Sisa uang tidak bisa lebih besar dari uang bulanan." : "Isi sisa uangmu sekarang.",
    "Pilih minimal satu amplop jajan harian.",
    remaining > 0 ? `Masih ada ${formatRp(remaining)} yang belum dibagi.` : `Pembagian lebih ${formatRp(-remaining)} dari uang bulanan.`,
  ][step];

  const next = () => {
    if (!canNext) return;
    if (step === 0) setToday(new Date());
    if (step === 2) autoSplit();
    if (step < 3) return setStep(step + 1);
    const now = new Date();
    const envelopes: Envelope[] = selected.map((t) => ({ id: t.id, name: t.name, icon: t.icon, color: t.color, kind: t.kind, budget: budgets[t.id] ?? 0 }));
    actions.startPersonal(createPersonal({ name, payday, envelopes, now, remaining: midPeriod ? remainingNow : undefined }));
    router.replace("/beranda");
  };

  const back = () => (step === 0 ? router.push("/") : setStep(step - 1));

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-[440px] flex-col bg-bg sm:border-x sm:border-line">
      <main className="flex-1 px-5 pb-36 pt-[calc(env(safe-area-inset-top)+20px)]">
        <PushBar title={`Langkah ${step + 1} dari ${STEPS.length}`} onBack={back} />
        <div className="-mt-1 mb-8 flex gap-1.5" aria-hidden>
          {STEPS.map((s, i) => (
            <i key={s} className={cx("h-1 flex-1 rounded-full transition-colors duration-300", i <= step ? "bg-ink" : "bg-surface-2")} />
          ))}
        </div>

        {/* Enter-only transition: a new step never waits on the previous one to animate out. */}
        <motion.section
            key={step}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {step === 0 && (
              <>
                <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.035em]">Halo, siapa namamu?</h1>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Kantong akan menyapamu setiap pagi. Semua data tersimpan di perangkat ini, tanpa akun.</p>
                <TextField label="Nama panggilan" value={name} onChange={setName} placeholder="Misal: Raka" icon={UserRound} autoFocus maxLength={24} />
                {hasPersonal && (
                  <div className="mt-6 rounded-md bg-surface-2 p-3.5 text-[13.5px] leading-relaxed text-ink-2">
                    Kamu sudah punya data pribadi di perangkat ini. Melanjutkan akan menggantinya.{" "}
                    <Link
                      href="/beranda"
                      onClick={() => actions.switchMode("pribadi")}
                      className="font-semibold text-ink underline underline-offset-4"
                    >
                      Buka data lama
                    </Link>
                  </div>
                )}
              </>
            )}

            {step === 1 && (
              <>
                <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.035em]">Berapa uang bulananmu?</h1>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Uang saku, kiriman, atau gaji yang kamu terima setiap bulan. Pemasukan tambahan bisa dicatat nanti.</p>
                <AmountField label="Uang bulanan" value={income} onChange={setIncome} autoFocus />
                <Stepper label="Diterima setiap tanggal" value={payday} onChange={setPayday} min={1} max={31} format={(v) => `Tanggal ${v}`} />
                {midPeriod ? (
                  <>
                    <AmountField label="Sisa uangmu sekarang" value={remainingNow} onChange={setRemainingNow} size="md" />
                    <p className="mt-3 text-[12.5px] leading-relaxed text-ink-3">
                      Masih {daysLeft(today, period)} hari sampai kiriman berikutnya. Kantong menghitung jatah harianmu dari sisa ini, lalu mulai penuh lagi di periode depan.
                    </p>
                  </>
                ) : (
                  <p className="mt-3 text-[12.5px] leading-relaxed text-ink-3">Periode anggaran berjalan dari tanggal ini sampai sehari sebelum kiriman berikutnya.</p>
                )}
              </>
            )}

            {step === 2 && (
              <>
                <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.035em]">Pilih amplopmu</h1>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Setiap amplop punya anggaran sendiri. Kamu bisa menambah atau mengubahnya kapan saja.</p>
                <div className="mt-6 grid gap-2">
                  {TEMPLATES.map((t) => {
                    const on = picked.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        onClick={() => toggle(t)}
                        className={cx(
                          "flex items-center gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors",
                          on ? "border-ink bg-surface" : "border-line bg-surface hover:border-ink-3",
                        )}
                      >
                        <span className="tile" style={{ "--c": colorVar(t.color) } as CSSProperties}>
                          <CategoryIcon name={t.icon} />
                        </span>
                        <span className="min-w-0 flex-1 leading-[1.3]">
                          <b className="block text-[14.5px] font-semibold">{t.name}</b>
                          <small className="text-[12.5px] font-medium text-ink-2">{KIND_LABEL[t.kind]}</small>
                        </span>
                        <span className={cx("grid size-6 place-items-center rounded-full border-[1.5px] transition-colors", on ? "border-ink bg-ink text-bg" : "border-line")}>
                          {on && <Ico icon={Check} size={14} strokeWidth={2.6} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.035em]">Bagi {formatRp(income)}</h1>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Kami sudah menyarankan pembagian. Ubah angkanya sampai semua uang punya tempat.</p>
                <div className={cx("mt-6 flex items-center justify-between rounded-md px-3.5 py-3 text-[13.5px] font-semibold", remaining === 0 ? "bg-hijau/12 text-hijau" : "bg-merah/10 text-merah")}>
                  <span>{remaining === 0 ? "Semua uang sudah dibagi" : remaining > 0 ? `Belum dibagi ${formatRp(remaining)}` : `Lebih ${formatRp(-remaining)}`}</span>
                  <button type="button" onClick={autoSplit} className="flex items-center gap-1.5 rounded-[10px] bg-surface px-2.5 py-1.5 text-[12.5px] text-ink shadow-soft">
                    <Ico icon={Wand2} size={14} />
                    Bagi otomatis
                  </button>
                </div>
                <FieldLabel>Anggaran per amplop</FieldLabel>
                <div className="overflow-hidden rounded-lg border border-line bg-surface">
                  {selected.map((t) => (
                    <label key={t.id} className="flex items-center gap-3 px-3.5 py-2.5 [&+&]:border-t [&+&]:border-line">
                      <span className="tile" style={{ "--c": colorVar(t.color) } as CSSProperties}>
                        <CategoryIcon name={t.icon} />
                      </span>
                      <span className="min-w-0 flex-1 leading-[1.3]">
                        <b className="block text-[14.5px] font-semibold">{t.name}</b>
                        <small className="text-[12px] font-medium text-ink-3">{income ? Math.round(((budgets[t.id] ?? 0) / income) * 100) : 0}%</small>
                      </span>
                      <span className="flex h-10 w-[132px] items-center gap-1 rounded-[11px] bg-surface-2 px-2.5 focus-within:ring-1 focus-within:ring-ink-3/50">
                        <span className="text-[12px] font-bold text-ink-3">Rp</span>
                        <input
                          inputMode="numeric"
                          aria-label={`Anggaran ${t.name}`}
                          value={budgets[t.id] ? formatDigits(budgets[t.id]) : ""}
                          placeholder="0"
                          onChange={(e) => {
                            const d = e.target.value.replace(/\D/g, "").slice(0, 10);
                            setBudgets((b) => ({ ...b, [t.id]: d ? parseInt(d, 10) : 0 }));
                          }}
                          className="tnum w-full min-w-0 bg-transparent text-right text-[15px] font-bold outline-none focus-visible:outline-none placeholder:text-ink-3"
                        />
                      </span>
                    </label>
                  ))}
                </div>
              </>
            )}
          </motion.section>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-[440px] bg-bg px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3">
        <p className="mb-2.5 min-h-[18px] text-center text-[13px] font-semibold text-ink-3" aria-live="polite">
          {canNext ? " " : hint}
        </p>
        <Button onClick={next} disabled={!canNext}>
          {step === 3 ? "Mulai pakai Kantong" : "Lanjut"}
        </Button>
      </div>
    </div>
  );
}
