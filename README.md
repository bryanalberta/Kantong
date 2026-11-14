# Kantong

Aplikasi keuangan pribadi dengan sistem amplop untuk mahasiswa dan first jobber di Indonesia.
Uang bulanan dibagi ke amplop, dan setiap hari kamu cukup melihat satu angka:
**berapa yang aman dipakai hari ini**.

## Fitur
- **Landing page** dengan dua jalur: *Coba demo* (data contoh) dan *Mulai pakai sendiri*.
- **Onboarding 4 langkah**: nama, uang bulanan dan tanggal kiriman, pilih amplop, bagi uang (dengan saran otomatis).
- **Beranda**: angka aman hari ini, garis periode, tumpukan amplop, pengingat tagihan, transaksi hari ini, dan kartu tutup bulan.
- **Catat**: pengeluaran atau pemasukan tambahan, nominal cepat (10rb, 15rb, 25rb), pilih tanggal, Urungkan 5 detik.
- **Edit dan hapus** setiap transaksi dan pemasukan.
- **Kelola amplop**: tambah, ubah nama/anggaran/warna/ikon, hapus (riwayat tetap tersimpan).
- **Pindah dana** antar amplop.
- **Langganan**: tagihan per bulan, status jatuh tempo, tandai sudah dibayar.
- **Target tabungan**: buat target, setor dari tabungan bulan ini, lihat kebutuhan per bulan.
- **Riwayat dan Laporan** per periode, bisa mundur ke bulan sebelumnya.
- **Kantong Wrapped**: ringkasan bulan lalu bergaya story, dihitung dari data asli, bisa dibagikan sebagai gambar Story 1080×1920.
- **Pengingat**: tagihan yang jatuh tempo, amplop yang menipis atau terlewati, bulan yang belum ditutup, target yang mendekati tenggat; bisa dikirim sebagai notifikasi perangkat.
- **Akun dan sinkronisasi** (Supabase): masuk dengan Google atau link email, data pribadi tersinkron antar perangkat dengan penggabungan tiga arah. Opsional: tanpa kunci, semuanya tetap berjalan di perangkat.
- **Mode demo terpisah** dari data pribadi, tema terang/gelap, dan bisa dipasang di HP (PWA).

## Stack
Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Lucide · Vitest

Local-first: data disimpan di `localStorage` dan tetap bisa dipakai offline. Bila Supabase diaktifkan
(lihat `docs/SUPABASE.md`), data pribadi tersinkron ke akun. Data contoh di mode demo dibangkitkan
relatif terhadap tanggal hari ini.

## Menjalankan
```bash
pnpm install
cp .env.example .env.local   # opsional, untuk akun dan sinkronisasi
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
components/sheets/    semua bottom sheet (catat, edit, pindah dana, amplop, langganan, target, profil)
components/onboarding alur /mulai
components/screens/   satu file per layar
lib/money.ts          format Rupiah, periode, rumus "aman dipakai hari ini"
lib/seed.ts           data contoh deterministik
lib/wrapped.ts        ringkasan bulanan
lib/store.ts          store local-first, slot demo dan pribadi, undo per aksi
lib/setup.ts          template amplop onboarding dan saran pembagian
lib/subscriptions.ts  status jatuh tempo langganan
lib/reminders.ts      daftar pengingat; lib/notify.ts mengirimnya lewat service worker
lib/wrapped-image.ts  poster Wrapped 9:16 di canvas
lib/sync/             mapping, diff/merge, dan engine sinkron Supabase
supabase/migrations/  skema database dan row level security
docs/                 PRD, design system, panduan Supabase
mockup/               prototipe HTML awal
```
