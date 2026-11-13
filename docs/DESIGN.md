# Kantong — Design System v2

Referensi hidup: `mockup/index.html` (prototipe yang bisa diklik + panduan gaya).

## Ide visual: "uang kertas Rupiah, dicetak rapi"
Warna amplop diambil dari pecahan Rupiah. Ornamennya **rosette guilloche** (pola pengaman
melingkar seperti di uang kertas) dan **bingkai cetak** tipis di dalam setiap amplop. Semua
yang lain tenang: latar netral, tinta biru-hitam, banyak ruang kosong, tanpa dekorasi lain.

Elemen paling berani hanya satu: **tumpukan amplop**. Jangan menambah ornamen di tempat lain.

## Warna
### Netral
| Token | Terang | Gelap | Peran |
|---|---|---|---|
| `--bg` | `#F3F4F1` | `#0D1018` | Latar layar |
| `--surface` | `#FFFFFF` | `#161B26` | Kartu, sheet, input |
| `--surface-2` | `#EEF0EC` | `#1D2330` | Isian sekunder, segmented, tombol keypad |
| `--ink` | `#0F1420` | `#EDEFF3` | Teks utama, tombol utama |
| `--ink-2` | `#565E6E` | `#A3AAB8` | Teks sekunder |
| `--ink-3` | `#8C93A1` | `#6E7687` | Placeholder, keterangan sumbu |
| `--line` | `#E2E5E7` | `#262D3B` | Garis tepi, pemisah |

### Amplop (pecahan Rupiah)
| Token | Terang | Gelap | Amplop | Pecahan |
|---|---|---|---|---|
| `--merah` | `#B3282F` | `#C23B42` | Makan, **aksi catat** | 100rb |
| `--biru` | `#24508F` | `#3463A6` | Transport | 50rb |
| `--hijau` | `#23654A` | `#2B7655` | Tabungan, status baik | 20rb |
| `--ungu` | `#5B3F86` | `#6C509B` | Nongkrong | 10rb |
| `--cokelat` | `#85592F` | `#946639` | Kuliah | 5rb |
| `--abu` | `#5D6571` | `#687180` | Langganan | 2rb |

Aturan warna:
- **Merah hanya untuk aksi "catat"** (FAB, tombol simpan, tombol Catat di detail) dan amplop Makan.
- Tombol utama lain memakai `--ink`. Tombol sekunder memakai `--surface` + garis.
- Tile ikon kategori = warna amplop 13% (`color-mix`) dengan ikon warna penuh.
- Status selalu teks + warna (badge "Terbayar", "2 hari lagi"), tidak pernah warna saja.

## Tipografi
**Plus Jakarta Sans**, dirancang Tokotype di Jakarta. Satu keluarga untuk semua teks.

| Peran | Ukuran / berat | Tracking |
|---|---|---|
| Angka utama (beranda) | 60 / 800 | -0.045em, "Rp" 0.34em naik ke atas |
| Angka ringkasan | 34–44 / 800 | -0.045em |
| Judul layar | 28 / 800 | -0.035em |
| Judul sheet | 18 / 700 | -0.02em |
| Judul bagian | 17 / 700 | -0.015em |
| Isi / daftar | 14.5 / 600 | normal |
| Keterangan | 12.5 / 500 | normal |

- Nominal di daftar memakai `font-feature-settings: "tnum"` agar rata.
- Sentence case di mana-mana. Tidak ada ALL CAPS.
- Format: `Rp42.500`, ringkas `Rp1,2 jt` / `Rp590rb`.

## Ikon
Set ikon sendiri (lihat `<symbol>` di mockup): grid 24px, garis 1.7, ujung dan sudut bulat,
tanpa isian. Ukuran: 22px (nav), 20px (tile), 18px (tombol), 16px (badge). Jangan mencampur
dengan set ikon lain. Di implementasi Next.js boleh diganti **Lucide** dengan `strokeWidth={1.7}`.

## Radius & elevasi
| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--r-xl` | 28px | — |
| `--r-lg` | 20px | Amplop, kartu, notice, promo |
| `--r-md` | 14px | Icon button, input, segmented |
| `--r-sm` | 10px | Badge, chip kecil |
| Sheet | 40px | Bottom sheet mengambang (inset 8px) |
| Nav | 24px | Tab bar dan FAB |

Bayangan hanya dua: `--shadow-1` (kartu, hampir tak terlihat) dan `--shadow-2` (elemen
mengambang: segmented aktif, nav). Mode gelap: tanpa bayangan kartu.

## Komponen (semua layar memakai set yang sama)
| Komponen | Spesifikasi |
|---|---|
| App bar | Judul 28/800 kiri + maksimal 2 icon button kanan. Layar dorong: tombol kembali, judul tengah 17/700, menu. |
| Icon button | 42×42, `--r-md`, surface + garis. |
| Amplop | 124px, `--r-lg`, warna pecahan, rosette kanan atas, bingkai dalam 5px, tile ikon 36px, nama + keterangan, nominal + persen, bar 3px. Ditumpuk dengan overlap 44px. |
| Kartu daftar | Surface, garis, `--r-lg`. Baris: tile 40px, judul 14.5/600, keterangan 12.5, nominal kanan. Pemisah 1px. |
| Kartu ringkasan | Label 13/600 + angka 34/800 + trend chip / grafik. |
| Chip filter | 36px, `--r-md`, titik warna amplop; aktif = ink. |
| Segmented | 2 opsi, latar `--surface-2`, opsi aktif surface + shadow-2. |
| Tombol | 52px, radius 16. Varian: accent (merah, catat), ink (utama), line (sekunder), dashed (tambah). |
| Badge | 24px, `--r-sm`: netral, soon (merah 12%), ok (hijau 12%). |
| Bottom sheet | Mengambang, radius 40, grab handle, header judul + tombol tutup. |
| Toast | Ink, ikon centang hijau, aksi "Urungkan" untuk catat. |
| Nav | Tab bar ink mengambang (4 tab) + FAB merah terpisah. Tab aktif melebar dan menampilkan label. Disembunyikan di layar dorong. |

## Struktur layar
```
Tab bar: Beranda | Riwayat | Target | Laporan      FAB: Catat (selalu sama)

Beranda   salam + notifikasi → angka aman hari ini → garis periode → tumpukan amplop
          → pengingat langganan → transaksi hari ini
Riwayat   ringkasan bulan + grafik harian → cari → filter amplop → daftar per hari
Target    segmented Tabungan / Langganan → ringkasan → kartu target / daftar tagihan
Laporan   kartu Wrapped → total + perbandingan + bar komposisi → rincian per amplop → grafik harian
Detail    (dorong) amplop besar → 3 statistik → Catat / Pindah dana → transaksi amplop
Sheet     Catat pengeluaran, Pindah dana
Wrapped   story layar penuh, 5 slide, tap kanan/kiri
```

## Gerak
- Satu momen utama: setelah simpan, angka "aman hari ini" menghitung turun dan amplop terangkat sekali.
- Lainnya hanya respons tindakan: sheet naik (420ms), layar detail geser dari kanan (400ms),
  label tab melebar, slide Wrapped naik halus.
- Easing tunggal `cubic-bezier(.2,.8,.2,1)`. Hormati `prefers-reduced-motion`.

## Suara & copy
- Bahasa Indonesia santai, kata "kamu". Tombol menyebut hasilnya ("Simpan pengeluaran",
  "Pindahkan Rp50.000 ke Makan"), toast memakai kata yang sama ("Pengeluaran disimpan").
- Layar kosong mengajak bertindak. Error tidak minta maaf: "Nominal belum diisi."

## Dilarang (anti AI slop)
Gradient dekoratif, glassmorphism, glow, emoji ikon, kartu identik dengan bayangan tebal,
label ALL CAPS, eyebrow di atas setiap judul, pemisah `·`, panah `→` di tombol, data palsu
bergaya "John Doe".
