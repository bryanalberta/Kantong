# Kantong — panduan untuk agen coding (Claude Code / Codex)

Baca dulu sebelum menulis kode:
- `docs/PRD.md` — fitur, model data, rumus "aman dipakai hari ini".
- `docs/DESIGN.md` — warna, tipografi, bentuk, gerak, dan daftar yang dilarang.
- `mockup/index.html` — referensi visual dan interaksi yang sudah disetujui. Bila ragu, samakan dengan mockup.

## Status (23 Des 2026)
Selesai, semua local-first (localStorage):
- Langkah 1–3, 5–7: landing page (`/`), onboarding (`/mulai`), semua layar, Wrapped.
- Kelola amplop (tambah/ubah/hapus = arsip), edit/hapus transaksi, pilih tanggal (7 hari terakhir),
  nominal cepat, pemasukan tambahan, pindah dana, langganan (tandai dibayar), target + setor,
  navigasi periode di Riwayat/Laporan, tutup bulan (sisa ke Tabungan), PWA (manifest + ikon).
- Ekspor Wrapped sebagai gambar Story 1080×1920 (`lib/wrapped-image.ts`, canvas, Web Share atau unduh).
- Pusat pengingat (lonceng → sheet "Pengingat", `lib/reminders.ts`) dan notifikasi perangkat lewat
  `public/sw.js`: dikirim sekali sehari saat aplikasi dibuka (`lib/notify.ts`).
- Supabase (langkah 4): skema + RLS di `supabase/migrations`, login Google/link email di `/masuk`,
  sinkron dua arah slot pribadi (`lib/sync/`). Aktif hanya bila `.env.local` diisi dan `NEXT_PUBLIC_ACCOUNTS=on`; lihat
  `docs/SUPABASE.md`. Tanpa kunci, aplikasi tetap local-first.
- Saldo awal bila mulai di tengah periode (`splitRemaining` di `lib/setup.ts`), disimpan sebagai penyesuaian
  `pindah` tanpa pasangan. Cadangan file (`lib/backup.ts`). Data demo dibuat ulang setelah 3 hari.
- Cache offline di `public/sw.js`, hanya aktif di produksi (`/sw.js?offline`). Bila mengubah isi file itu,
  naikkan nama `CACHE`.
Belum: push terjadwal saat aplikasi tertutup (butuh server function).

Aturan sinkron: perubahan data pribadi harus lewat `actions` di `lib/store.ts` supaya terkirim.
Bila menambah field ke `lib/types.ts`, perbarui juga migrasi baru di `supabase/migrations`,
`lib/sync/mapping.ts`, dan test-nya.

Model data v2 (`lib/types.ts`): anggaran efektif per periode = `envelope.budget` + jumlah `adjustments`
di periode itu (pindah, pemasukan, setor, sisa, kembali). Jangan mengubah `envelope.budget` untuk
perubahan sekali jalan. Store punya dua slot terpisah: `kantong:v2:demo` dan `kantong:v2:pribadi`;
setiap aksi di `lib/store.ts` mengembalikan fungsi `undo`.

## Stack
Next.js 16 (App Router, `cacheComponents` + `partialPrefetching`) + React 19 + TypeScript strict,
Tailwind CSS v4 (token di `app/globals.css`), Motion 14, Lucide, Vitest 3. Package manager: pnpm dengan
`nodeLinker: hoisted` (path pendek untuk batas 260 karakter Windows). Tidak memakai shadcn/ui: primitif
ada di `components/ui/primitives.tsx`.

Catatan Next 16: komponen klien yang membaca URL (`usePathname`, `useParams`, `useSearchParams`) harus
dibungkus `<Suspense>` atau build gagal di route dinamis.

Perintah: `pnpm dev`, `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`.

## Struktur yang diharapkan
```
app/masuk                      login magic link / Google (client-side PKCE)
app/(app)/layout.tsx           FloatingNav (4 tab + FAB catat), Toaster, sheet global
app/(app)/beranda              angka aman hari ini, garis periode, tumpukan amplop, pengingat, hari ini
app/(app)/amplop/[id]          detail amplop (layar dorong, nav disembunyikan)
app/(app)/riwayat              ringkasan bulan, cari, filter amplop, daftar per hari
app/(app)/target               segmented Tabungan / Langganan
app/(app)/laporan              kartu Wrapped, komposisi, rincian, grafik harian
app/(app)/wrapped/[bulan]      story layar penuh
components/ui/                 AppBar, IconButton, Card, ListRow, CategoryTile, Chip, Segmented,
                               Button (accent|ink|line|dashed), Badge, Sheet, MoneyDisplay
components/amplop/             Envelope, EnvelopeStack, Rosette, MiniEnvelope
components/sheets/             host (satu-satunya Sheet), transaction-form (catat/edit/pemasukan), move-funds,
                               envelope-form, subscription-sheet, goal-sheets (target + setor), profile-sheet
components/ui/form.tsx         TextField, AmountField, Stepper, ColorPicker, IconPicker, OptionRow, ConfirmButton
components/onboarding/         alur /mulai
components/landing/            CTA landing page
lib/money.ts                   format Rupiah, ringkas (rb/jt), hitung aman hari ini (dengan unit test)
supabase/migrations/           skema + RLS
lib/supabase.ts, lib/sync/     client Supabase, mapping/diff/merge, engine sinkron
```
Setiap layar hanya boleh dirakit dari komponen di `components/ui` dan `components/amplop`.
Jangan membuat varian baru per layar; tambahkan prop ke komponen yang ada.

## Aturan
1. Nominal selalu `bigint` rupiah / `number` integer. Jangan pakai float untuk uang.
2. Format tampilan: `Rp42.500` (locale `id-ID`). Shortcut keypad: `10rb`, `15rb`, `25rb`.
3. Semua copy UI dalam Bahasa Indonesia, sentence case, kata "kamu". Tombol menyebut hasilnya.
4. Warna amplop hanya dari token pecahan Rupiah di DESIGN.md. Merah khusus aksi catat.
   Teks merah/hijau memakai `text-merah`/`text-hijau` (lebih terang di mode gelap); latar tetap `bg-*`.
   Font: Plus Jakarta Sans (next/font/google). Ikon: Lucide dengan `strokeWidth={1.7}`.
5. Jangan menambahkan gradient dekoratif, glassmorphism, emoji ikon, label ALL CAPS, atau `→` di tombol.
6. Setiap fitur: mobile-first (390px), dark mode, fokus keyboard terlihat, `prefers-reduced-motion`.
7. `lib/money.ts` wajib punya test (Vitest) untuk rumus aman hari ini, termasuk kasus negatif dan hari terakhir.

## Urutan pengerjaan
1. Scaffold Next.js + Tailwind + token desain (terang & gelap) + Plus Jakarta Sans.
2. Komponen `components/ui` + Envelope/EnvelopeStack + Rosette + FloatingNav, cocokkan dengan mockup.
3. Beranda dengan data dummy + QuickAddSheet (alur catat 2 tap, undo 5 detik).
4. Supabase: skema, RLS, auth, ganti data dummy.
5. Onboarding (pemasukan, tanggal gajian, bagi amplop).
6. Riwayat, pindah dana, langganan, target.
7. Wrapped + ekspor gambar 9:16.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
