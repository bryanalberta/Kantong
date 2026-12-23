import { ArrowLeftRight, CalendarClock, ChartColumn, Mail, PiggyBank, Smartphone, Sparkles, Wallet, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import { EnvelopeCard, EnvelopeStack } from "@/components/amplop/envelope";
import { LandingCta } from "@/components/landing/cta";
import { Ico } from "@/components/ui/icon";
import { Money } from "@/components/ui/primitives";
import type { Envelope } from "@/lib/types";

export const metadata: Metadata = {
  title: "Kantong — hari ini aman jajan berapa?",
  description: "Kantong membagi uang bulananmu ke amplop dan menghitung berapa yang aman dipakai hari ini.",
};

const PREVIEW: { env: Envelope; left: number }[] = [
  { env: { id: "makan", name: "Makan", icon: "utensils", color: "merah", budget: 1_250_000, kind: "harian" }, left: 677_500 },
  { env: { id: "transport", name: "Transport", icon: "bus", color: "biru", budget: 350_000, kind: "harian" }, left: 261_000 },
  { env: { id: "nongkrong", name: "Nongkrong", icon: "coffee", color: "ungu", budget: 400_000, kind: "harian" }, left: 248_500 },
  { env: { id: "tabungan", name: "Tabungan", icon: "coins", color: "hijau", budget: 640_000, kind: "tabungan" }, left: 640_000 },
];

const STEPS = [
  { title: "Bagi uang bulanan ke amplop", body: "Makan, transport, nongkrong, tabungan. Setiap rupiah punya tempat sejak tanggal kiriman." },
  { title: "Catat jajan dalam dua ketukan", body: "Ketik nominal, pilih amplop, simpan. Salah catat bisa diurungkan dalam lima detik." },
  { title: "Lihat satu angka setiap pagi", body: "Sisa amplop harian dibagi sisa hari. Hemat hari ini, jatah besok ikut naik." },
];

const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: ArrowLeftRight, title: "Pindah dana", body: "Amplop nongkrong menipis? Geser dari amplop lain tanpa mengacaukan hitungan." },
  { icon: CalendarClock, title: "Tagihan dan langganan", body: "Pengingat sebelum jatuh tempo, lalu tandai dibayar dengan satu ketukan." },
  { icon: PiggyBank, title: "Target tabungan", body: "Setor sisa tabungan ke laptop baru atau dana darurat dan lihat progresnya." },
  { icon: Wallet, title: "Pemasukan tambahan", body: "Honor, THR, atau kiriman ekstra langsung menambah amplop pilihanmu." },
  { icon: ChartColumn, title: "Laporan per bulan", body: "Komposisi pengeluaran, grafik harian, dan perbandingan dengan bulan lalu." },
  { icon: Sparkles, title: "Kantong Wrapped", body: "Ringkasan bulanan bergaya story: streak mencatat, jam jajan favorit, hari paling hemat." },
];

export default function Landing() {
  return (
    <div className="min-h-dvh bg-bg">
      <header className="mx-auto flex max-w-[1120px] items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-[11px] bg-merah text-white">
            <Ico icon={Mail} size={20} />
          </span>
          <span className="text-lg font-extrabold tracking-[-0.03em]">Kantong</span>
        </div>
        <LandingCta compact />
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-[1120px] items-center gap-14 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div>
            <h1 className="max-w-[12ch] text-[44px] font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-[64px]">Hari ini aman jajan berapa?</h1>
            <p className="mt-6 max-w-[46ch] text-[17px] leading-relaxed text-ink-2">
              Kantong membagi uang bulananmu ke amplop, lalu menghitung satu angka setiap pagi: berapa yang boleh kamu pakai hari ini supaya cukup sampai kiriman berikutnya.
            </p>
            <div className="mt-8">
              <LandingCta />
            </div>
            <p className="mt-4 text-[13px] font-medium text-ink-3">Tanpa daftar akun. Data tersimpan di perangkatmu.</p>
          </div>

          <div className="mx-auto w-full max-w-[380px] rounded-[36px] border border-line bg-surface p-3 shadow-float">
            <div className="rounded-[26px] bg-bg px-5 pb-5 pt-6">
              <div className="text-[13px] font-semibold text-ink-2">Aman dipakai hari ini</div>
              <Money value={42_500} className="mt-2 text-[52px]" />
              <div className="mt-5 flex gap-[3px]" aria-hidden>
                {Array.from({ length: 30 }, (_, i) => (
                  <i key={i} className={`h-5 flex-1 rounded-[3px] ${i < 13 ? "hatch" : i === 13 ? "bg-ink" : "bg-surface-2"}`} />
                ))}
              </div>
              <div className="mb-6 mt-2 flex justify-between text-[11px] font-medium text-ink-3">
                <span>1 Nov</span>
                <span>
                  <b className="font-bold text-ink">17 hari</b> sampai kiriman
                </span>
                <span>1 Des</span>
              </div>
              <EnvelopeStack>
                {PREVIEW.map(({ env, left }) => (
                  <EnvelopeCard key={env.id} env={env} left={left} href={null} />
                ))}
              </EnvelopeStack>
            </div>
          </div>
        </section>

        {/* How it works — a real sequence, so it is numbered */}
        <section className="border-t border-line">
          <div className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8">
            <h2 className="text-[28px] font-extrabold tracking-[-0.035em] sm:text-[34px]">Cara kerjanya</h2>
            <ol className="mt-10 grid gap-10 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <span className="tnum text-[13px] font-bold text-merah">Langkah {i + 1}</span>
                  <h3 className="mt-2 text-lg font-bold tracking-[-0.015em]">{s.title}</h3>
                  <p className="mt-2 max-w-[36ch] text-[15px] leading-relaxed text-ink-2">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* The formula — the one idea the product is built on */}
        <section className="mx-auto max-w-[1120px] px-5 sm:px-8">
          <div className="promo-surface overflow-hidden rounded-[28px] px-6 py-10 sm:px-12 sm:py-14">
            <p className="relative text-[13px] font-semibold opacity-70">Rumus di balik angkanya</p>
            <div className="relative mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-2 text-[28px] font-extrabold tracking-[-0.035em] sm:text-[44px]">
              <span>Rp962.000</span>
              <span className="opacity-50">÷</span>
              <span>17 hari</span>
              <span className="opacity-50">=</span>
              <span>Rp56.588</span>
            </div>
            <p className="relative mt-5 max-w-[56ch] text-[15px] leading-relaxed opacity-75">
              Sisa semua amplop jajan harian dibagi sisa hari sampai kiriman berikutnya. Tagihan tetap dan tabungan tidak ikut dihitung, jadi angka ini benar-benar bisa kamu pakai.
            </p>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8">
          <h2 className="text-[28px] font-extrabold tracking-[-0.035em] sm:text-[34px]">Semua yang dibutuhkan anak kos</h2>
          <div className="mt-10 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex gap-4 border-t border-line py-6">
                <span className="grid size-10 flex-none place-items-center rounded-xl bg-surface-2 text-ink">
                  <Ico icon={f.icon} size={20} />
                </span>
                <div>
                  <h3 className="text-base font-bold">{f.title}</h3>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">{f.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Install */}
        <section className="border-t border-line">
          <div className="mx-auto flex max-w-[1120px] flex-col gap-8 px-5 py-20 sm:px-8 md:flex-row md:items-center md:justify-between">
            <div className="flex gap-4">
              <span className="grid size-12 flex-none place-items-center rounded-2xl bg-merah text-white">
                <Ico icon={Smartphone} size={22} />
              </span>
              <div>
                <h2 className="text-[22px] font-extrabold tracking-[-0.03em]">Pasang di layar utama HP</h2>
                <p className="mt-2 max-w-[48ch] text-[15px] leading-relaxed text-ink-2">
                  Buka Kantong di browser HP, lalu pilih Tambahkan ke layar utama. Kantong terbuka layar penuh seperti aplikasi biasa.
                </p>
              </div>
            </div>
            <LandingCta />
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-[1120px] px-5 py-8 text-[13px] leading-relaxed text-ink-3 sm:px-8">
          Kantong adalah proyek portofolio, dibangun dengan Next.js 16, React 19, Tailwind CSS 4, dan Motion. Data di mode demo dibuat otomatis.
        </div>
      </footer>
    </div>
  );
}
