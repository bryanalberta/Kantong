# Kantong — Product Requirements (v1)

## Ringkasan
Kantong adalah aplikasi keuangan pribadi untuk mahasiswa dan first jobber di Indonesia,
berbasis sistem **amplop**: uang bulanan dibagi ke amplop (Makan, Transport, Nongkrong, ...),
dan setiap pengeluaran diambil dari salah satu amplop. Pertanyaan yang dijawab Kantong setiap
hari hanya satu: **"Hari ini aman jajan berapa?"**

## Masalah
- Aplikasi keuangan yang ada terlalu rumit (akuntansi, banyak akun) atau terlalu generik.
- Mencatat pengeluaran terasa merepotkan, jadi orang berhenti setelah seminggu.
- Mahasiswa sering "kaget" di tanggal 20-an: uang habis padahal kiriman belum datang.

## Target pengguna
1. **Mahasiswa rantau** — terima uang saku bulanan, bayar kos, makan di luar.
2. **First jobber** — gaji pertama, mulai menabung, punya beberapa langganan.

## Prinsip produk
1. **Catat dalam 2 tap.** Nominal → amplop → selesai. Catatan dan tanggal opsional.
2. **Satu angka utama.** Beranda selalu dibuka dengan "aman dipakai hari ini".
3. **Jujur, bukan menghakimi.** Amplop yang habis ditandai jelas, tanpa nada menyalahkan.
4. **Laporan yang ingin dibagikan.** Ringkasan bulanan bergaya "Wrapped".

## Fitur MVP (wajib untuk rilis pertama)
| Fitur | Detail |
|---|---|
| Onboarding | Isi pemasukan bulanan + tanggal gajian/kiriman, pilih template amplop, atur nominal tiap amplop (total harus = pemasukan). |
| Beranda | Angka "aman dipakai hari ini" = sisa amplop harian ÷ sisa hari sampai tanggal gajian. Daftar amplop dengan sisa dan bar pemakaian. |
| Catat cepat | Keypad nominal besar, pilih amplop, simpan. Shortcut nominal cepat (10rb, 15rb, 25rb). Undo 5 detik setelah simpan. |
| Riwayat | Daftar transaksi dikelompokkan per hari, filter per amplop, edit/hapus. |
| Pindah dana | Pindahkan sisa dari satu amplop ke amplop lain (misal Nongkrong → Makan). |
| Langganan | Daftar langganan bulanan (Spotify, YouTube Premium, paket data) + pengingat H-2. |
| Target tabungan | Satu atau lebih target (Laptop baru Rp8jt) dengan progres visual. |
| Kantong Wrapped | Laporan bulanan dalam 5–6 slide: total keluar, amplop paling boros, hari paling hemat, streak mencatat, perbandingan bulan lalu. Bisa diekspor jadi gambar 9:16 untuk Story. |
| Akun | Login email magic link / Google (Supabase Auth). Data tersimpan per pengguna. |

## Nanti (setelah MVP)
- Foto struk → nominal otomatis (OCR).
- PWA offline + sinkronisasi.
- Amplop bersama (kas kos/pasangan).
- Ekspor CSV.

## Bukan tujuan
- Tidak menghubungkan rekening bank / e-wallet.
- Tidak memberi saran investasi.

## Alur utama
```
Buka app → Beranda ("Aman dipakai hari ini Rp42.500")
        → tombol Catat → ketik 18000 → pilih "Makan" → Simpan
        → kembali ke Beranda, angka berkurang dengan animasi
```

## Model data (Supabase / Postgres)
Mengikuti model local-first v2 di `lib/types.ts`, supaya migrasi ke Supabase tinggal memindahkan data.
```
profiles       (id, name, payday int, created_at)
envelopes      (id, user_id, name, icon, color, kind 'harian'|'tetap'|'tabungan', budget bigint, archived bool, sort int)
transactions   (id, user_id, envelope_id, amount bigint, note, spent_at timestamptz, subscription_id null)
adjustments    (id, user_id, envelope_id, amount bigint, kind 'pindah'|'pemasukan'|'setor'|'sisa'|'kembali',
                note, at timestamptz, group_id null, goal_id null)
subscriptions  (id, user_id, envelope_id, name, amount bigint, day int, monogram)
goals          (id, user_id, name, icon, color, target bigint, saved bigint, deadline date)
closed_periods (user_id, period_start date)
```
- Anggaran efektif amplop di satu periode = `budget` + jumlah `adjustments` di periode itu.
- Pindah dana = dua baris `adjustments` dengan `group_id` yang sama (minus dan plus).
- Semua nominal disimpan sebagai **bigint rupiah** (tanpa desimal).
- Row Level Security: setiap tabel `user_id = auth.uid()`.

## Rumus "aman dipakai hari ini"
```
sisa_harian     = jumlah sisa semua amplop harian (bukan tabungan, bukan tetap)
awal_hari_ini   = sisa_harian + pengeluaran_hari_ini   # sisa sebelum jajan hari ini
hari_tersisa    = hari dari hari ini sampai (tanggal gajian berikutnya - 1), minimal 1
aman_hari_ini   = floor(awal_hari_ini / hari_tersisa) - pengeluaran_hari_ini
```
Jika hasilnya negatif, tampilkan "Hari ini sudah lewat Rp…" dan saran amplop yang bisa dipindah.

## Metrik sukses (untuk cerita portofolio)
- Waktu catat transaksi < 5 detik.
- Pengguna masih mencatat di hari ke-14 (retensi D14).
- Jumlah Wrapped yang diekspor/dibagikan.

## Tech stack
Next.js (App Router) + TypeScript, Tailwind CSS, shadcn/ui (dikustom total), Motion, Supabase
(Auth, Postgres, RLS), Recharts atau visx untuk grafik, deploy di Vercel.
