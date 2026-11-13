# Kantong

Aplikasi keuangan pribadi dengan sistem amplop untuk mahasiswa dan first jobber di Indonesia.
Uang bulanan dibagi ke amplop, dan setiap hari kamu cukup melihat satu angka:
**berapa yang aman dipakai hari ini**.

## Fitur
- **Beranda**: angka aman hari ini (dihitung ulang setiap transaksi), garis periode sampai kiriman berikutnya, tumpukan amplop, pengingat langganan, transaksi hari ini.
- **Catat dalam 2 tap**: keypad, pilih amplop, simpan, dengan tombol Urungkan selama 5 detik.
- **Detail amplop**: sisa, rata-rata per hari, jatah per hari, transaksi per amplop.
- **Pindah dana** antar amplop.
- **Riwayat**: grafik harian, pencarian, filter per amplop.
- **Target**: progres tabungan dan status tagihan langganan.
- **Laporan**: komposisi pengeluaran dan perbandingan dengan bulan lalu.
- **Kantong Wrapped**: ringkasan bulan lalu bergaya Story, dihitung dari data asli (streak, amplop yang paling cepat habis, jam jajan favorit, hari paling hemat).
- Tema terang dan gelap, mobile-first, menghormati `prefers-reduced-motion`.

## Stack
Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Lucide · Vitest

Data saat ini disimpan di `localStorage` (local-first) dengan data contoh yang dibangkitkan
relatif terhadap tanggal hari ini. Integrasi Supabase adalah langkah berikutnya (lihat `docs/PRD.md`).

## Menjalankan
```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm test         # unit test logika uang (lib/money.test.ts)
pnpm typecheck
pnpm lint
pnpm build
```

## Struktur
```
app/(app)/            route: beranda, riwayat, target, laporan, amplop/[id], wrapped
components/ui/        primitif bersama (AppBar, Card, ListRow, Chip, Button, Sheet, ...)
components/amplop/    Envelope, EnvelopeHero, MiniEnvelope
components/catat/     sheet Catat, Pindah dana, Profil
components/screens/   satu file per layar
lib/money.ts          format Rupiah, periode, rumus "aman dipakai hari ini"
lib/seed.ts           data contoh deterministik
lib/wrapped.ts        ringkasan bulanan
lib/store.ts          store local-first (useSyncExternalStore)
docs/                 PRD dan design system
mockup/               prototipe HTML awal
```
