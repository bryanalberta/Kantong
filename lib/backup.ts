import type { Adjustment, Envelope, Goal, KantongState, Subscription, Transaction } from "./types";

/**
 * Backup file for personal data: the state itself plus a small header.
 * Personal data lives in the browser, so this is the only copy for people without an account.
 */
const APP = "kantong";

export function backupJson(state: KantongState, now: Date): string {
  return JSON.stringify({ app: APP, exportedAt: now.toISOString(), state }, null, 2);
}

export const backupName = (now: Date) =>
  `kantong-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}.json`;

type Row = Record<string, unknown>;
const isRow = (v: unknown): v is Row => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const int = (v: unknown): v is number => Number.isSafeInteger(v);
const date = (v: unknown) => str(v) && !Number.isNaN(Date.parse(v));

const COLORS = ["merah", "biru", "hijau", "ungu", "cokelat", "abu"];
const KINDS = ["harian", "tetap", "tabungan"];
const ADJ_KINDS = ["pindah", "pemasukan", "setor", "sisa", "kembali"];

const isEnvelope = (r: Row) => str(r.id) && str(r.name) && str(r.icon) && COLORS.includes(r.color as string) && int(r.budget) && r.budget >= 0 && KINDS.includes(r.kind as string);
const isTx = (r: Row) => str(r.id) && str(r.envelopeId) && int(r.amount) && r.amount > 0 && typeof r.note === "string" && date(r.spentAt);
const isAdj = (r: Row) => str(r.id) && str(r.envelopeId) && int(r.amount) && ADJ_KINDS.includes(r.kind as string) && typeof r.note === "string" && date(r.at);
const isSub = (r: Row) => str(r.id) && str(r.name) && int(r.amount) && r.amount > 0 && int(r.day) && r.day >= 1 && r.day <= 31 && str(r.envelopeId) && str(r.monogram);
const isGoal = (r: Row) =>
  str(r.id) && str(r.name) && str(r.icon) && COLORS.includes(r.color as string) && int(r.target) && r.target > 0 && int(r.saved) && r.saved >= 0 && str(r.deadline) && /^\d{4}-(0[1-9]|1[0-2])$/.test(r.deadline);

const list = <T>(v: unknown, ok: (r: Row) => boolean): T[] | null => (Array.isArray(v) && v.every((r) => isRow(r) && ok(r)) ? (v as T[]) : null);

/** Reads a backup file. Returns null unless every record is usable, so a bad file can never replace good data. */
export function parseBackup(text: string): KantongState | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRow(raw) || raw.app !== APP || !isRow(raw.state)) return null;
  const s = raw.state;
  if (s.version !== 2 || !isRow(s.profile) || !str(s.profile.name) || !int(s.profile.payday) || s.profile.payday < 1 || s.profile.payday > 31) return null;

  const envelopes = list<Envelope>(s.envelopes, isEnvelope);
  const transactions = list<Transaction>(s.transactions, isTx);
  const adjustments = list<Adjustment>(s.adjustments, isAdj);
  const subscriptions = list<Subscription>(s.subscriptions, isSub);
  const goals = list<Goal>(s.goals, isGoal);
  if (!envelopes || !transactions || !adjustments || !subscriptions || !goals) return null;

  const known = new Set(envelopes.map((e) => e.id));
  if (![...transactions, ...adjustments, ...subscriptions].every((r) => known.has(r.envelopeId))) return null;

  return {
    version: 2,
    mode: "pribadi",
    profile: { name: s.profile.name, payday: s.profile.payday },
    envelopes,
    transactions,
    adjustments,
    subscriptions,
    goals,
    closedPeriods: Array.isArray(s.closedPeriods) ? s.closedPeriods.filter(str) : [],
    createdAt: date(s.createdAt) ? (s.createdAt as string) : new Date().toISOString(),
  };
}
