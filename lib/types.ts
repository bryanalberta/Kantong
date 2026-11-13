export type ColorKey = "merah" | "biru" | "hijau" | "ungu" | "cokelat" | "abu";
export type IconKey = "utensils" | "bus" | "coffee" | "book" | "play" | "coins" | "laptop" | "plane" | "shield";

/**
 * harian   — dipakai untuk jajan sehari-hari, dihitung ke "aman dipakai hari ini"
 * tetap    — tagihan rutin (langganan), tidak dihitung ke jatah harian
 * tabungan — disisihkan, tidak dihitung ke jatah harian
 */
export type EnvelopeKind = "harian" | "tetap" | "tabungan";

export interface Envelope {
  id: string;
  name: string;
  icon: IconKey;
  color: ColorKey;
  /** Anggaran per periode, dalam rupiah (integer). */
  budget: number;
  kind: EnvelopeKind;
}

export interface Transaction {
  id: string;
  envelopeId: string;
  /** Rupiah, integer, selalu positif. */
  amount: number;
  note: string;
  /** ISO string, waktu lokal saat transaksi terjadi. */
  spentAt: string;
}

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  /** Tanggal tagihan tiap bulan (1–31). */
  day: number;
  monogram: string;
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

export interface KantongState {
  version: 1;
  profile: { name: string; payday: number };
  income: number;
  envelopes: Envelope[];
  transactions: Transaction[];
  subscriptions: Subscription[];
  goals: Goal[];
}
