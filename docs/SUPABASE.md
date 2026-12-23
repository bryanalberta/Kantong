# Mengaktifkan akun dan sinkronisasi (Supabase)

Tanpa langkah ini Kantong tetap berjalan penuh di perangkat (local-first). Setelah diaktifkan,
pengguna bisa masuk dengan Google atau link email, dan data pribadinya tersinkron antar perangkat.
Mode demo tidak pernah ikut tersinkron.

## 1. Buat project
1. Masuk ke supabase.com, buat project baru (region terdekat, misalnya Singapore).
2. Catat **Project URL** dan **publishable key** (atau anon key lama) di *Project Settings → API*.

## 2. Jalankan skema database
Pilih salah satu:
- **SQL Editor**: buka *SQL Editor → New query*, tempel isi `supabase/migrations/20261114000000_init.sql`, lalu *Run*.
- **Supabase CLI**: `supabase link --project-ref <ref>` lalu `supabase db push`.

Skema membuat 6 tabel (`profiles`, `envelopes`, `subscriptions`, `goals`, `transactions`,
`adjustments`), semuanya dengan row level security: setiap pengguna hanya bisa membaca dan menulis
barisnya sendiri.

## 3. Isi variabel lingkungan
Salin `.env.example` menjadi `.env.local`, lalu isi:

```
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_ACCOUNTS=on
```

`NEXT_PUBLIC_ACCOUNTS=on` adalah sakelar login. Tanpa nilai itu, login dan sinkronisasi tidak tampil
walaupun kuncinya sudah diisi. Nyalakan setelah langkah 2 dan 4 selesai.

Jalankan ulang `pnpm dev`. Nilai `NEXT_PUBLIC_*` ditanam saat build, jadi untuk Vercel isi juga di
*Project Settings → Environment Variables* lalu deploy ulang.

## 4. Atur login
Di *Authentication → URL Configuration*:
- **Site URL**: alamat produksi, misalnya `https://kantong.vercel.app`.
- **Redirect URLs**: tambahkan `http://localhost:3000/masuk` dan `https://<domain-produksi>/masuk`.

Link email (magic link) aktif secara bawaan. Untuk **Google**:
1. Di Google Cloud Console buat *OAuth client ID* (Web application).
2. Authorized redirect URI: `https://<ref>.supabase.co/auth/v1/callback`.
3. Di Supabase *Authentication → Providers → Google*, isi Client ID dan Client Secret, lalu aktifkan.

## Cara kerja sinkronisasi
- Perangkat tetap menjadi sumber tampilan; Supabase adalah salinan bersama.
- Setiap perubahan dikirim sekitar 1 detik kemudian. Saat aplikasi dibuka lagi atau kembali online,
  Kantong menarik perubahan dari perangkat lain.
- Setelah setiap sinkron, perangkat menyimpan *snapshot*. Penggabungan tiga arah (server, perangkat,
  snapshot) membuat edit di dua perangkat tidak saling menimpa; untuk baris yang sama, edit di
  perangkat yang sedang dipakai yang menang.
- Saat pertama kali masuk dan perangkat serta akun sama-sama punya data berbeda, pengguna memilih
  salah satu salinan.
- Kode: `lib/supabase.ts` (client), `lib/sync/mapping.ts` (konversi, diff, merge),
  `lib/sync/engine.ts` (tarik/kirim), `components/app/sync-provider.tsx` (pemicu).
  Diuji di `lib/sync/*.test.ts` dengan server tiruan di memori.
