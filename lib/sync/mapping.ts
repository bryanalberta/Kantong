import type { Adjustment, Envelope, Goal, KantongState, Subscription, Transaction } from "../types";

/**
 * Pure conversion between the local state and Supabase rows, plus the diff/merge used by sync.
 * Rows are kept as canonical JSON strings so "did this change?" is a string comparison.
 */

export const TABLES = ["envelopes", "subscriptions", "goals", "transactions", "adjustments"] as const;
export type TableName = (typeof TABLES)[number];

export interface ProfileRow {
  name: string;
  payday: number;
  closed_periods: string[];
}

/** Canonical form: id → JSON string of the row (without user_id / updated_at). */
export interface Canon {
  profile: string | null;
  tables: Record<TableName, Record<string, string>>;
}

export interface Diff {
  profile: ProfileRow | null;
  upserts: Record<TableName, Record<string, unknown>[]>;
  deletes: Record<TableName, string[]>;
}

const iso = (v: string) => new Date(v).toISOString();
const emptyTables = <T>(make: () => T) => Object.fromEntries(TABLES.map((t) => [t, make()])) as Record<TableName, T>;

/* ---------- local → row ---------- */
const envelopeRow = (e: Envelope, sort: number) => ({ id: e.id, name: e.name, icon: e.icon, color: e.color, kind: e.kind, budget: e.budget, archived: !!e.archived, sort });
const subscriptionRow = (s: Subscription) => ({ id: s.id, envelope_id: s.envelopeId, name: s.name, amount: s.amount, day: s.day, monogram: s.monogram });
const goalRow = (g: Goal) => ({ id: g.id, name: g.name, icon: g.icon, color: g.color, target: g.target, saved: g.saved, deadline: g.deadline });
const transactionRow = (t: Transaction) => ({
  id: t.id,
  envelope_id: t.envelopeId,
  amount: t.amount,
  note: t.note,
  spent_at: iso(t.spentAt),
  subscription_id: t.subscriptionId ?? null,
});
const adjustmentRow = (a: Adjustment) => ({
  id: a.id,
  envelope_id: a.envelopeId,
  amount: a.amount,
  kind: a.kind,
  note: a.note,
  at: iso(a.at),
  group_id: a.groupId ?? null,
  goal_id: a.goalId ?? null,
});

export function toCanon(s: KantongState): Canon {
  const profile: ProfileRow = { name: s.profile.name, payday: s.profile.payday, closed_periods: [...s.closedPeriods].sort() };
  const put = <T extends { id: string }>(list: T[], row: (x: T, i: number) => object) =>
    Object.fromEntries(list.map((x, i) => [x.id, JSON.stringify(row(x, i))]));
  return {
    profile: JSON.stringify(profile),
    tables: {
      envelopes: put(s.envelopes, envelopeRow),
      subscriptions: put(s.subscriptions, subscriptionRow),
      goals: put(s.goals, goalRow),
      transactions: put(s.transactions, transactionRow),
      adjustments: put(s.adjustments, adjustmentRow),
    },
  };
}

/* ---------- row (from Supabase) → canonical ---------- */
type AnyRow = Record<string, unknown>;
const num = (v: unknown) => Number(v);
const str = (v: unknown) => (v == null ? "" : String(v));
const opt = (v: unknown) => (v == null ? null : String(v));

/** Normalises rows coming back from Postgres (timestamps, bigint as string) into canonical JSON. */
export function rowsToCanon(profile: AnyRow | null, rows: Record<TableName, AnyRow[]>): Canon {
  const canon: Canon = { profile: null, tables: emptyTables(() => ({})) };
  if (profile) {
    canon.profile = JSON.stringify({
      name: str(profile.name),
      payday: num(profile.payday),
      closed_periods: [...((profile.closed_periods as string[]) ?? [])].sort(),
    } satisfies ProfileRow);
  }
  const map: Record<TableName, (r: AnyRow) => object> = {
    envelopes: (r) => ({ id: str(r.id), name: str(r.name), icon: str(r.icon), color: str(r.color), kind: str(r.kind), budget: num(r.budget), archived: !!r.archived, sort: num(r.sort) }),
    subscriptions: (r) => ({ id: str(r.id), envelope_id: str(r.envelope_id), name: str(r.name), amount: num(r.amount), day: num(r.day), monogram: str(r.monogram) }),
    goals: (r) => ({ id: str(r.id), name: str(r.name), icon: str(r.icon), color: str(r.color), target: num(r.target), saved: num(r.saved), deadline: str(r.deadline) }),
    transactions: (r) => ({ id: str(r.id), envelope_id: str(r.envelope_id), amount: num(r.amount), note: str(r.note), spent_at: iso(str(r.spent_at)), subscription_id: opt(r.subscription_id) }),
    adjustments: (r) => ({ id: str(r.id), envelope_id: str(r.envelope_id), amount: num(r.amount), kind: str(r.kind), note: str(r.note), at: iso(str(r.at)), group_id: opt(r.group_id), goal_id: opt(r.goal_id) }),
  };
  for (const t of TABLES) for (const r of rows[t]) canon.tables[t][str(r.id)] = JSON.stringify(map[t](r));
  return canon;
}

/* ---------- canonical → local ---------- */
export function canonToState(c: Canon, base: Pick<KantongState, "createdAt">): KantongState {
  const parse = <T>(t: TableName) => Object.values(c.tables[t]).map((j) => JSON.parse(j) as T);
  const profile: ProfileRow = c.profile ? JSON.parse(c.profile) : { name: "Kamu", payday: 1, closed_periods: [] };
  type E = ReturnType<typeof envelopeRow>;
  type S = ReturnType<typeof subscriptionRow>;
  type G = ReturnType<typeof goalRow>;
  type T = ReturnType<typeof transactionRow>;
  type A = ReturnType<typeof adjustmentRow>;
  return {
    version: 2,
    mode: "pribadi",
    profile: { name: profile.name, payday: profile.payday },
    closedPeriods: profile.closed_periods,
    createdAt: base.createdAt,
    envelopes: parse<E>("envelopes")
      .sort((a, b) => a.sort - b.sort)
      .map((e) => ({ id: e.id, name: e.name, icon: e.icon as Envelope["icon"], color: e.color as Envelope["color"], kind: e.kind as Envelope["kind"], budget: e.budget, ...(e.archived ? { archived: true } : {}) })),
    subscriptions: parse<S>("subscriptions").map((s) => ({ id: s.id, envelopeId: s.envelope_id, name: s.name, amount: s.amount, day: s.day, monogram: s.monogram })),
    goals: parse<G>("goals").map((g) => ({ id: g.id, name: g.name, icon: g.icon as Goal["icon"], color: g.color as Goal["color"], target: g.target, saved: g.saved, deadline: g.deadline })),
    transactions: parse<T>("transactions")
      .map((t) => ({ id: t.id, envelopeId: t.envelope_id, amount: t.amount, note: t.note, spentAt: t.spent_at, ...(t.subscription_id ? { subscriptionId: t.subscription_id } : {}) }))
      .sort((a, b) => b.spentAt.localeCompare(a.spentAt)),
    adjustments: parse<A>("adjustments").map((a) => ({
      id: a.id,
      envelopeId: a.envelope_id,
      amount: a.amount,
      kind: a.kind as Adjustment["kind"],
      note: a.note,
      at: a.at,
      ...(a.group_id ? { groupId: a.group_id } : {}),
      ...(a.goal_id ? { goalId: a.goal_id } : {}),
    })),
  };
}

/* ---------- diff & merge ---------- */
export const emptyCanon = (): Canon => ({ profile: null, tables: emptyTables(() => ({})) });

/** What changed locally since the last successful sync. */
export function diffCanon(local: Canon, base: Canon): Diff {
  const d: Diff = { profile: null, upserts: emptyTables(() => []), deletes: emptyTables(() => []) };
  if (local.profile && local.profile !== base.profile) d.profile = JSON.parse(local.profile);
  for (const t of TABLES) {
    for (const [id, json] of Object.entries(local.tables[t])) if (base.tables[t][id] !== json) d.upserts[t].push(JSON.parse(json));
    for (const id of Object.keys(base.tables[t])) if (!(id in local.tables[t])) d.deletes[t].push(id);
  }
  return d;
}

export const isEmptyDiff = (d: Diff) => !d.profile && TABLES.every((t) => d.upserts[t].length === 0 && d.deletes[t].length === 0);

/**
 * Three-way merge: start from the server, then re-apply what this device changed since the
 * last sync (`base`). Local edits win for rows touched on both sides.
 */
export function mergeCanon(remote: Canon, local: Canon, base: Canon): { merged: Canon; push: Diff } {
  const push = diffCanon(local, base);
  const merged: Canon = { profile: push.profile ? local.profile : (remote.profile ?? local.profile), tables: emptyTables(() => ({})) };
  for (const t of TABLES) {
    const out = { ...remote.tables[t] };
    for (const row of push.upserts[t] as { id: string }[]) out[row.id] = local.tables[t][row.id];
    for (const id of push.deletes[t]) delete out[id];
    merged.tables[t] = out;
  }
  return { merged, push };
}

export const sameCanon = (a: Canon, b: Canon) => isEmptyDiff(diffCanon(a, b)) && isEmptyDiff(diffCanon(b, a));
