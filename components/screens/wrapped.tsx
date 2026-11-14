"use client";

import { LoaderCircle, Share, X } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useUI } from "@/components/app/ui-provider";
import { Ico } from "@/components/ui/icon";
import { Money } from "@/components/ui/primitives";
import { dayName, monthName, shortDate } from "@/lib/format";
import { formatRp } from "@/lib/money";
import { useKantong } from "@/lib/store";
import { summarize, type WrappedSummary } from "@/lib/wrapped";
import { shareWrappedPoster } from "@/lib/wrapped-image";

type Slide = { bg: string; body: ReactNode };

function slides(w: WrappedSummary): Slide[] {
  const saving = w.saving;
  const month = monthName(w.period.start);
  const hours = w.peak.hours;
  const maxH = Math.max(1, ...hours);
  return [
    {
      bg: "var(--merah)",
      body: (
        <>
          <div className="tnum text-[200px] font-extrabold leading-[0.86] tracking-[-0.055em]">{w.streak}</div>
          <p className="mt-[18px] max-w-[20ch] text-[21px] font-semibold leading-[1.32] tracking-[-0.015em]">hari berturut-turut kamu mencatat pengeluaran.</p>
          <p className="mt-3 max-w-[30ch] text-sm font-medium leading-normal opacity-80">{w.txCount} catatan sepanjang {month}.</p>
        </>
      ),
    },
    {
      bg: "var(--biru)",
      body: (
        <>
          <Money value={w.total} className="text-[62px]" />
          <p className="mt-[18px] max-w-[20ch] text-[21px] font-semibold leading-[1.32] tracking-[-0.015em]">keluar dari {formatRp(w.income)} uang bulananmu.</p>
          <div className="mt-[22px] grid grid-cols-2 gap-4 text-[13.5px] font-medium opacity-90">
            <div>
              <b className="mb-0.5 block text-[22px] font-extrabold tracking-[-0.02em]">{formatRp(Math.abs(w.left))}</b>
              {w.left >= 0 ? "sisa, bisa masuk ke Tabungan" : "melewati anggaran"}
            </div>
            <div>
              <b className="mb-0.5 block text-[22px] font-extrabold tracking-[-0.02em]">{formatRp(saving)}</b>
              sudah disisihkan di awal bulan
            </div>
          </div>
        </>
      ),
    },
    w.firstEmpty
      ? {
          bg: `var(--${w.firstEmpty.envelope.color})`,
          body: (
            <>
              <div className="text-[84px] font-extrabold leading-[0.86] tracking-[-0.055em]">{w.firstEmpty.envelope.name}</div>
              <p className="mt-[18px] max-w-[20ch] text-[21px] font-semibold leading-[1.32] tracking-[-0.015em]">
                jadi amplop yang paling cepat habis, tanggal {w.firstEmpty.date.getDate()}.
              </p>
              <p className="mt-3 max-w-[30ch] text-sm font-medium leading-normal opacity-80">Bulan ini, coba pindahkan dana lebih awal begitu amplopnya mulai menipis.</p>
            </>
          ),
        }
      : {
          bg: "var(--hijau)",
          body: (
            <>
              <div className="text-[96px] font-extrabold leading-[0.86] tracking-[-0.055em]">Aman</div>
              <p className="mt-[18px] max-w-[20ch] text-[21px] font-semibold leading-[1.32] tracking-[-0.015em]">tidak ada amplop yang habis sebelum waktunya.</p>
            </>
          ),
        },
    {
      bg: "#121826",
      body: (
        <>
          <div className="mb-2.5 flex h-[190px] items-end gap-[5px]" aria-hidden>
            {hours.map((v, i) => (
              <i
                key={i}
                className={`flex-1 rounded-t ${i + 6 >= w.peak.from && i + 6 < w.peak.to ? "bg-white" : "bg-white/30"}`}
                style={{ height: `${Math.max(3, (v / maxH) * 100)}%` }}
              />
            ))}
          </div>
          <div className="mb-3.5 flex justify-between text-xs font-medium opacity-70">
            <span>06.00</span>
            <span>12.00</span>
            <span>18.00</span>
            <span>24.00</span>
          </div>
          <p className="max-w-[20ch] text-[21px] font-semibold leading-[1.32] tracking-[-0.015em]">
            Jam jajan favoritmu: {String(w.peak.from).padStart(2, "0")}.00 sampai {String(w.peak.to).padStart(2, "0")}.00.
          </p>
          <p className="mt-3 max-w-[30ch] text-sm font-medium leading-normal opacity-80">{w.peak.share}% catatan jajanmu terjadi di jam ini.</p>
        </>
      ),
    },
    {
      bg: "var(--hijau)",
      body: (
        <>
          <div className="text-[76px] font-extrabold leading-[0.86] tracking-[-0.055em]">
            {dayName(w.cheapest.date)},
            <br />
            {shortDate(w.cheapest.date)}
          </div>
          <p className="mt-[18px] max-w-[20ch] text-[21px] font-semibold leading-[1.32] tracking-[-0.015em]">
            hari paling hemat. {formatRp(w.cheapest.amount)} keluar seharian.
          </p>
        </>
      ),
    },
  ];
}

export function WrappedScreen() {
  const view = useKantong();
  const router = useRouter();
  const { showToast } = useUI();
  const [i, setI] = useState(0);
  const [sharing, setSharing] = useState(false);
  const close = useCallback(() => (window.history.length > 1 ? router.back() : router.push("/laporan")), [router]);

  const summary = view ? summarize(view.state, view.prevPeriod) : null;
  const list = summary ? slides(summary) : [];
  const last = list.length - 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") setI((x) => Math.min(last, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, last]);

  const share = async () => {
    if (!summary || sharing) return;
    setSharing(true);
    try {
      const result = await shareWrappedPoster(summary);
      if (result === "downloaded") showToast("Gambar Wrapped disimpan, siap diunggah ke Story");
    } catch {
      showToast("Gambar belum bisa dibuat di browser ini");
    } finally {
      setSharing(false);
    }
  };

  const bg = list[i]?.bg ?? "#121826";

  return (
    <div className="fixed inset-0 z-40 mx-auto max-w-[440px] overflow-hidden text-white transition-colors duration-500" style={{ backgroundColor: bg }}>
      <div className="absolute inset-0" style={{ background: "var(--rosette-lg) no-repeat center 120px / 520px 520px" }} aria-hidden />

      <div className="absolute inset-x-[18px] top-[calc(env(safe-area-inset-top)+20px)] z-10 flex gap-1">
        {list.map((_, j) => (
          <i key={j} className={`h-[3px] flex-1 rounded-sm ${j <= i ? "bg-white" : "bg-white/28"}`} />
        ))}
      </div>
      <div className="absolute inset-x-[18px] top-[calc(env(safe-area-inset-top)+34px)] z-10 flex items-center justify-between">
        <div className="leading-tight">
          <b className="block text-[13.5px] font-bold">Kantong Wrapped</b>
          <small className="text-xs font-medium opacity-70">
            {summary ? `${monthName(summary.period.start)} ${summary.period.start.getFullYear()}` : ""}
          </small>
        </div>
        <button type="button" onClick={close} aria-label="Tutup" className="grid size-10 place-items-center rounded-xl bg-white/12">
          <Ico icon={X} size={18} />
        </button>
      </div>

      {!summary ? (
        <div className="absolute inset-0 flex flex-col justify-end px-[26px] pb-14">
          <p className="max-w-[22ch] text-[21px] font-semibold leading-snug">Belum ada data bulan lalu. Wrapped muncul setelah satu periode penuh tercatat.</p>
        </div>
      ) : (
        <>
          {/* Enter-only, so a slide never waits on the previous one to animate out. */}
          <motion.div
              key={i}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
              className={`pointer-events-none absolute inset-0 flex flex-col justify-end px-[26px] pt-36 ${
                i === last ? "pb-[calc(env(safe-area-inset-bottom)+124px)]" : "pb-[calc(env(safe-area-inset-bottom)+56px)]"
              }`}
            >
              {list[i].body}
            </motion.div>

          <div className="absolute inset-x-0 bottom-0 top-28 z-[5] grid grid-cols-[1fr_2fr]">
            <button type="button" aria-label="Slide sebelumnya" onClick={() => setI((x) => Math.max(0, x - 1))} />
            <button type="button" aria-label="Slide berikutnya" onClick={() => (i === last ? close() : setI(i + 1))} />
          </div>

          {i === last && (
            <button
              type="button"
              onClick={share}
              disabled={sharing}
              aria-busy={sharing}
              style={{ bottom: "calc(env(safe-area-inset-bottom) + 48px)" }}
              className="absolute left-[26px] z-10 flex h-12 items-center gap-2 rounded-[15px] bg-white px-[18px] text-[15px] font-bold text-[#121826]"
            >
              <Ico icon={sharing ? LoaderCircle : Share} size={18} className={sharing ? "animate-spin" : undefined} />
              {sharing ? "Menyiapkan gambar" : "Bagikan ke Story"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
