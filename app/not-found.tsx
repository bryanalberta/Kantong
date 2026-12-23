import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Halaman tidak ditemukan · Kantong" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center bg-bg px-5 sm:border-x sm:border-line">
      <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.035em]">Halaman ini tidak ada</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Alamatnya mungkin salah ketik atau halamannya sudah dipindah. Data kamu tidak terpengaruh.</p>
      <Link href="/beranda" className="mt-6 flex h-[52px] items-center justify-center rounded-2xl bg-ink text-[15px] font-bold text-bg">
        Buka beranda
      </Link>
    </main>
  );
}
