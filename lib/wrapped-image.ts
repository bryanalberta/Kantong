"use client";

import { dayName, monthName, shortDate } from "./format";
import { formatRp } from "./money";
import type { WrappedSummary } from "./wrapped";

/**
 * Draws the monthly Wrapped as a 1080×1920 story poster on a canvas and returns a PNG.
 * Same visual language as the app: banknote red, guilloche rosette, Plus Jakarta Sans.
 */

const W = 1080;
const H = 1920;
const PAD = 96;
const RED = "#B3282F";

function rosette(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, curves: number) {
  const c = size / 2;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1.4;
  for (let k = 0; k < curves; k++) {
    ctx.beginPath();
    for (let t = 0; t <= 360; t += 2) {
      const a = (t * Math.PI) / 180;
      const r = c * 0.62 + Math.sin(a * 9 + k * 0.29) * c * 0.2 + Math.sin(a * 3 - k * 0.15) * c * 0.08;
      const x = cx + r * Math.cos(a);
      const y = cy + r * Math.sin(a);
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

/** Wraps text into lines that fit `maxWidth`; returns the y after the last line. */
function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(" ");
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lineHeight;
}

function envelopeMark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(x, y, s, s, s * 0.26);
  ctx.fill();
  ctx.strokeStyle = RED;
  ctx.lineWidth = s * 0.07;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const u = s / 24;
  ctx.beginPath();
  ctx.roundRect(x + 4 * u, y + 6.5 * u, 16 * u, 11 * u, 2.2 * u);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 4.6 * u, y + 7.8 * u);
  ctx.lineTo(x + 12 * u, y + 12.8 * u);
  ctx.lineTo(x + 19.4 * u, y + 7.8 * u);
  ctx.stroke();
  ctx.restore();
}

export async function renderWrappedPoster(w: WrappedSummary): Promise<Blob> {
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  if (document.fonts) {
    await Promise.all(["500", "600", "700", "800"].map((wt) => document.fonts.load(`${wt} 48px ${family}`).catch(() => [])));
  }
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia");
  const font = (weight: number, size: number) => `${weight} ${size}px ${family}`;

  // Background, rosette, inner print frame
  ctx.fillStyle = RED;
  ctx.fillRect(0, 0, W, H);
  rosette(ctx, W / 2, 640, 980, 34);
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(36, 36, W - 72, H - 72, 44);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "alphabetic";

  // Header
  envelopeMark(ctx, PAD, PAD + 12, 76);
  ctx.font = font(700, 40);
  ctx.fillText("Kantong Wrapped", PAD + 100, PAD + 50);
  ctx.globalAlpha = 0.75;
  ctx.font = font(500, 32);
  ctx.fillText(`${monthName(w.period.start)} ${w.period.start.getFullYear()}`, PAD + 100, PAD + 92);
  ctx.globalAlpha = 1;

  // Hero: streak
  ctx.font = font(800, 420);
  ctx.letterSpacing = "-24px";
  ctx.fillText(String(w.streak), PAD - 14, 1010);
  ctx.letterSpacing = "0px";
  ctx.font = font(600, 56);
  let y = wrap(ctx, "hari berturut-turut aku mencatat pengeluaran.", PAD, 1100, W - PAD * 2, 70);

  // Divider
  y += 30;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(PAD, y, W - PAD * 2, 2);
  ctx.globalAlpha = 1;
  y += 80;

  // Stats grid
  const stats: [string, string][] = [
    ["Total keluar", formatRp(w.total)],
    w.firstEmpty ? [`Habis duluan, tgl ${w.firstEmpty.date.getDate()}`, w.firstEmpty.envelope.name] : ["Amplop yang habis", "Tidak ada"],
    ["Jam jajan favorit", `${String(w.peak.from).padStart(2, "0")}.00–${String(w.peak.to).padStart(2, "0")}.00`],
    ["Hari paling hemat", `${dayName(w.cheapest.date)}, ${shortDate(w.cheapest.date)}`],
  ];
  const colW = (W - PAD * 2) / 2;
  stats.forEach(([label, value], i) => {
    const x = PAD + (i % 2) * colW;
    const top = y + Math.floor(i / 2) * 190;
    ctx.globalAlpha = 0.75;
    ctx.font = font(500, 32);
    ctx.fillText(label, x, top);
    ctx.globalAlpha = 1;
    ctx.font = font(800, 50);
    let v = value;
    while (ctx.measureText(v).width > colW - 32 && v.length > 4) v = `${v.slice(0, -2)}…`;
    ctx.fillText(v, x, top + 66);
  });

  // Footer
  ctx.globalAlpha = 0.7;
  ctx.font = font(500, 30);
  ctx.fillText("Dibuat dengan Kantong, aplikasi amplop untuk anak kos.", PAD, H - PAD - 10);
  ctx.globalAlpha = 1;

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Gagal membuat gambar"))), "image/png"));
}

/** Shares the poster through the system sheet when files can be shared, otherwise downloads it. */
export async function shareWrappedPoster(w: WrappedSummary): Promise<"shared" | "downloaded" | "cancelled"> {
  const blob = await renderWrappedPoster(w);
  const name = `kantong-wrapped-${monthName(w.period.start).toLowerCase()}-${w.period.start.getFullYear()}.png`;
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Kantong Wrapped" });
      return "shared";
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
}
