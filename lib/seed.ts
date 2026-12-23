import { addDays, daysBetween, periodFor, previousPeriod, type Period } from "./money";
import type { Adjustment, Envelope, Goal, KantongState, Subscription, Transaction } from "./types";

/**
 * Data contoh yang realistis untuk mahasiswa rantau.
 * Dibangkitkan relatif terhadap tanggal hari ini agar aplikasi selalu terlihat "hidup":
 * periode lalu lengkap (untuk Wrapped) + periode sekarang sampai jam ini.
 * Deterministik per tanggal (PRNG ber-seed), jadi hasilnya stabil.
 */

const ENVELOPES: Envelope[] = [
  { id: "makan", name: "Makan", icon: "utensils", color: "merah", budget: 1_250_000, kind: "harian" },
  { id: "transport", name: "Transport", icon: "bus", color: "biru", budget: 350_000, kind: "harian" },
  { id: "nongkrong", name: "Nongkrong", icon: "coffee", color: "ungu", budget: 400_000, kind: "harian" },
  { id: "kuliah", name: "Kuliah", icon: "book", color: "cokelat", budget: 150_000, kind: "harian" },
  { id: "langganan", name: "Langganan", icon: "play", color: "abu", budget: 210_000, kind: "tetap" },
  { id: "tabungan", name: "Tabungan", icon: "coins", color: "hijau", budget: 640_000, kind: "tabungan" },
];

const SUBSCRIPTIONS: Subscription[] = [
  { id: "data", name: "Paket data Telkomsel", amount: 75_000, day: 3, monogram: "T", envelopeId: "langganan" },
  { id: "icloud", name: "iCloud+ 50 GB", amount: 15_000, day: 8, monogram: "i", envelopeId: "langganan" },
  { id: "spotify", name: "Spotify Premium", amount: 54_990, day: 16, monogram: "S", envelopeId: "langganan" },
  { id: "youtube", name: "YouTube Premium", amount: 59_000, day: 21, monogram: "Y", envelopeId: "langganan" },
];

type Item = [note: string, minK: number, maxK: number];
const LUNCH: Item[] = [["Nasi padang", 22, 28], ["Warteg", 14, 18], ["Ayam geprek", 18, 23], ["Gado-gado", 15, 20], ["Soto ayam", 16, 22]];
const DINNER: Item[] = [["Mie ayam", 15, 20], ["Bakso", 15, 20], ["Nasi goreng", 17, 23], ["Pecel lele", 18, 24], ["Sate ayam", 22, 30]];
const COMMUTE: Item[] = [["Ojek ke kampus", 12, 16], ["KRL", 4, 8], ["Ojek ke kampus", 12, 16]];
const COFFEE: Item[] = [["Kopi susu gula aren", 15, 22], ["Es teh manis", 5, 8], ["Boba", 18, 25]];
const NIGHT: Item[] = [["Martabak manis", 35, 45], ["Nongkrong di kafe", 30, 45], ["Seblak", 15, 22]];
const STUDY: Item[] = [["Print laporan praktikum", 8, 15], ["Fotokopi modul", 5, 10], ["Jilid makalah", 10, 15]];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateDay(day: Date, forceEmpty: boolean): Omit<Transaction, "id">[] {
  if (forceEmpty) return [];
  const rand = mulberry32(day.getFullYear() * 10_000 + (day.getMonth() + 1) * 100 + day.getDate());
  const pick = (list: Item[]) => list[Math.floor(rand() * list.length)];
  const price = ([, lo, hi]: Item) => Math.round((lo + rand() * (hi - lo)) * 2) * 500;
  const at = (h: number, spread = 1) => {
    const d = new Date(day);
    d.setHours(h + Math.floor(rand() * spread), Math.floor(rand() * 60), 0, 0);
    return d.toISOString();
  };
  const out: Omit<Transaction, "id">[] = [];
  const add = (envelopeId: string, item: Item, iso: string) => out.push({ envelopeId, note: item[0], amount: price(item), spentAt: iso });

  const dow = day.getDay();
  const weekday = dow >= 1 && dow <= 5;

  if (weekday && rand() < 0.9) add("transport", pick(COMMUTE), at(7));
  if (dow === 6 && rand() < 0.3) add("transport", pick(COMMUTE), at(10, 3));
  if (rand() < (weekday ? 0.35 : 0.4)) add("nongkrong", pick(COFFEE), at(8, 2));
  if (rand() < (dow === 0 ? 0.6 : 0.85)) add("makan", pick(LUNCH), at(11, 3));
  if (weekday && rand() < 0.18) add("kuliah", pick(STUDY), at(11, 3));
  if (dow === 0) add("makan", ["Belanja mingguan", 70, 95], at(17));
  if (rand() < 0.65) add("makan", pick(DINNER), at(18, 3));
  if (dow === 6 && rand() < 0.65) add("nongkrong", ["Nonton bioskop", 45, 55], at(21));
  else if (rand() < (weekday ? 0.15 : 0.3)) add("nongkrong", pick(NIGHT), at(21, 2));

  return out;
}

function generatePeriod(p: Period, until: Date, subs: Subscription[], emptyDayIndex: number | null): Transaction[] {
  const txs: Transaction[] = [];
  for (let i = 0, d = new Date(p.start); d <= p.end; i++, d = addDays(d, 1)) {
    if (d > until) break;
    const key = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    const items = generateDay(d, i === emptyDayIndex);
    for (const s of subs) {
      if (s.day === d.getDate()) {
        const at = new Date(d);
        at.setHours(9, 0, 0, 0);
        items.push({ envelopeId: s.envelopeId, note: s.name, amount: s.amount, spentAt: at.toISOString(), subscriptionId: s.id });
      }
    }
    items
      .filter((t) => new Date(t.spentAt) <= until)
      .forEach((t, j) => txs.push({ ...t, id: `seed-${key}-${j}` }));
  }
  return txs;
}

function ym(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** A moment on day `day` of the period at `hour`, or null when that moment is still in the future. */
function at(p: Period, day: number, hour: number, now: Date): string | null {
  const d = addDays(p.start, day - 1);
  d.setHours(hour, 0, 0, 0);
  return d <= now && d <= p.end ? d.toISOString() : null;
}

/** Sample data goes stale: after three days, or in a new month, the demo is generated again. */
export function seedExpired(createdAt: string, now: Date): boolean {
  const made = new Date(createdAt);
  return !(daysBetween(made, now) < 3 && made.getMonth() === now.getMonth());
}

export function createSeed(now: Date): KantongState {
  const payday = 1;
  const current = periodFor(now, payday);
  const prev = previousPeriod(current, payday);
  const goals: Goal[] = [
    { id: "laptop", name: "Laptop baru", icon: "laptop", color: "biru", target: 8_000_000, saved: 3_250_000, deadline: ym(new Date(now.getFullYear(), now.getMonth() + 4, 1)) },
    { id: "bali", name: "Liburan ke Bali", icon: "plane", color: "ungu", target: 2_500_000, saved: 1_900_000, deadline: ym(new Date(now.getFullYear(), now.getMonth() + 2, 1)) },
    { id: "darurat", name: "Dana darurat", icon: "shield", color: "hijau", target: 5_000_000, saved: 1_200_000, deadline: ym(new Date(now.getFullYear(), now.getMonth() + 13, 1)) },
  ];
  const transactions = [
    ...generatePeriod(prev, now, SUBSCRIPTIONS, 13),
    ...generatePeriod(current, now, SUBSCRIPTIONS, null),
  ].sort((a, b) => b.spentAt.localeCompare(a.spentAt));

  // A few budget changes this period, so moves, extra income and deposits show up in the demo.
  const plan: (Omit<Adjustment, "id" | "at"> & { day: number; hour: number })[] = [
    { day: 2, hour: 10, envelopeId: "tabungan", amount: -300_000, kind: "setor", note: "Setor ke Laptop baru", goalId: "laptop", groupId: "seed-setor" },
    { day: 6, hour: 16, envelopeId: "makan", amount: 250_000, kind: "pemasukan", note: "Honor asisten praktikum" },
    { day: 9, hour: 20, envelopeId: "kuliah", amount: -50_000, kind: "pindah", note: "Ke Makan", groupId: "seed-pindah" },
    { day: 9, hour: 20, envelopeId: "makan", amount: 50_000, kind: "pindah", note: "Dari Kuliah", groupId: "seed-pindah" },
  ];
  const adjustments: Adjustment[] = plan.flatMap(({ day, hour, ...a }, i) => {
    const iso = at(current, day, hour, now);
    return iso ? [{ ...a, id: `seed-adj-${i}`, at: iso }] : [];
  });

  return {
    version: 2,
    mode: "demo",
    profile: { name: "Raka", payday },
    envelopes: ENVELOPES.map((e) => ({ ...e })),
    transactions,
    adjustments,
    subscriptions: SUBSCRIPTIONS.map((s) => ({ ...s })),
    goals,
    closedPeriods: [],
    createdAt: now.toISOString(),
  };
}
