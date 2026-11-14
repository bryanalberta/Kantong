export type ColorKey = "merah" | "biru" | "hijau" | "ungu" | "cokelat" | "abu";

export type IconKey =
  | "utensils"
  | "bus"
  | "coffee"
  | "book"
  | "play"
  | "coins"
  | "laptop"
  | "plane"
  | "shield"
  | "house"
  | "heart"
  | "gift"
  | "shirt"
  | "game"
  | "phone"
  | "bag";

/**
 * harian   — dipakai untuk jajan sehari-hari, dihitung ke "aman dipakai hari ini"
 * tetap    — tagihan rutin (langganan), tidak dihitung ke jatah harian
 * tabungan — disisihkan, tidak dihitung ke jatah harian (maksimal satu)
 */
export type EnvelopeKind = "harian" | "tetap" | "tabungan";

export interface Envelope {
  id: string;
  name: string;
  icon: IconKey;
  color: ColorKey;
  /** Anggaran dasar per periode, rupiah (integer). */
  budget: number;
  kind: EnvelopeKind;
  /** Amplop yang dihapus disembunyikan, tetapi riwayatnya tetap ada. */
  archived?: boolean;
}

export interface Transaction {
  id: string;
  envelopeId: string;
  /** Rupiah, integer, selalu positif. */
  amount: number;
  note: string;
  /** ISO string. */
  spentAt: string;
  /** Diisi bila transaksi ini adalah pembayaran langganan. */
  subscriptionId?: string;
}

/**
 * Perubahan anggaran amplop di satu periode. Anggaran efektif =
 * anggaran dasar + jumlah penyesuaian di periode itu.
 *
 * pindah    — pindah dana antar amplop (selalu berpasangan, satu groupId)
 * pemasukan — pemasukan tambahan (freelance, THR, kiriman ekstra)
 * setor     — dana tabungan dialokasikan ke target (negatif)
 * sisa      — sisa bulan lalu dipindah ke tabungan saat tutup bulan
 * kembali   — dana target yang dihapus kembali ke tabungan
 */
export type AdjustmentKind = "pindah" | "pemasukan" | "setor" | "sisa" | "kembali";

export interface Adjustment {
  id: string;
  envelopeId: string;
  /** Rupiah, boleh negatif. */
  amount: number;
  kind: AdjustmentKind;
  note: string;
  at: string;
  groupId?: string;
  goalId?: string;
}

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  /** Tanggal tagihan tiap bulan (1–31). */
  day: number;
  monogram: string;
  envelopeId: string;
}

export interface Goal {
  id: string;
  name: string;
  icon: IconKey;
  color: ColorKey;
  target: number;
  saved: number;
  /** Bulan target, format YYYY-MM. */
  deadline: string;
}

export type Mode = "demo" | "pribadi";

export interface KantongState {
  version: 2;
  mode: Mode;
  profile: { name: string; payday: number };
  envelopes: Envelope[];
  transactions: Transaction[];
  adjustments: Adjustment[];
  subscriptions: Subscription[];
  goals: Goal[];
  /** Kunci periode (YYYY-MM-DD tanggal mulai) yang sudah ditutup. */
  closedPeriods: string[];
  createdAt: string;
}
