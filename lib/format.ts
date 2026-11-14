const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export const dayName = (d: Date) => HARI[d.getDay()];
export const monthName = (d: Date) => BULAN[d.getMonth()];
export const monthShort = (d: Date) => BULAN_PENDEK[d.getMonth()];

/** Sabtu, 14 November */
export const longDate = (d: Date) => `${dayName(d)}, ${d.getDate()} ${monthName(d)}`;
/** 14 Nov */
export const shortDate = (d: Date) => `${d.getDate()} ${monthShort(d)}`;
/** 08.12 */
export const clock = (d: Date) => `${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`;
/** Maret 2027 from "2027-03" */
export function monthYear(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return `${BULAN[m - 1]} ${y}`;
}

export function greeting(d: Date): string {
  const h = d.getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

/** "Hari ini", "Kemarin", or "Kam 12" — for compact date choices. */
export function relativeDay(d: Date, now: Date): string {
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const diff = Math.round((b - a) / 86_400_000);
  if (diff === 0) return "Hari ini";
  if (diff === 1) return "Kemarin";
  return `${HARI[d.getDay()].slice(0, 3)} ${d.getDate()}`;
}
