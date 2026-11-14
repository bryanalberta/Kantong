"use client";

import type { Reminder } from "./reminders";

/**
 * Device reminders without a server: when Kantong is opened, urgent reminders are shown once per day
 * as system notifications through a small service worker. Scheduled push while the app is closed
 * needs a backend and arrives with account sync.
 */

const PREF = "kantong:notify";
const SENT = "kantong:notified";

export type NotifyState = "unsupported" | "denied" | "off" | "on";

export function notifySupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator;
}

export function readNotifyState(): NotifyState {
  if (!notifySupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  try {
    return localStorage.getItem(PREF) === "1" && Notification.permission === "granted" ? "on" : "off";
  } catch {
    return "off";
  }
}

async function registration() {
  return navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready);
}

export async function enableNotifications(): Promise<NotifyState> {
  if (!notifySupported()) return "unsupported";
  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";
  try {
    localStorage.setItem(PREF, "1");
  } catch {}
  const reg = await registration();
  await reg.showNotification("Pengingat Kantong aktif", {
    body: "Kami akan mengingatkan tagihan dan amplop yang menipis saat kamu membuka Kantong.",
    icon: "/pwa-192.png",
    badge: "/pwa-192.png",
    tag: "kantong-welcome",
  });
  return "on";
}

export function disableNotifications(): NotifyState {
  try {
    localStorage.removeItem(PREF);
  } catch {}
  return readNotifyState();
}

const today = () => new Date().toISOString().slice(0, 10);

/** Shows today's urgent reminders that have not been shown yet. Safe to call on every app open. */
export async function deliverReminders(reminders: Reminder[], urlFor: (r: Reminder) => string) {
  if (readNotifyState() !== "on") return;
  let sent: { day: string; ids: string[] } = { day: today(), ids: [] };
  try {
    const raw = JSON.parse(localStorage.getItem(SENT) ?? "null");
    if (raw?.day === today()) sent = raw;
  } catch {}
  const fresh = reminders.filter((r) => r.tone === "urgent" && !sent.ids.includes(r.id));
  if (!fresh.length) return;
  const reg = await registration();
  for (const r of fresh) {
    await reg.showNotification(r.title, { body: r.body, icon: "/pwa-192.png", badge: "/pwa-192.png", tag: r.id, data: { url: urlFor(r) } });
    sent.ids.push(r.id);
  }
  try {
    localStorage.setItem(SENT, JSON.stringify(sent));
  } catch {}
}
