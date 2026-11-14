"use client";

import { useUI } from "@/components/app/ui-provider";
import { Card, CategoryTile, Empty, ListRow } from "@/components/ui/primitives";
import { clock, dayName, shortDate } from "@/lib/format";
import { addDays, formatRp, inPeriod, sameDay, type Period } from "@/lib/money";
import type { Adjustment, AdjustmentKind, Envelope, KantongState, Transaction } from "@/lib/types";

/** A row in a money list: spending, or a budget change (income, move, deposit). */
export type Entry = { kind: "tx"; at: string; tx: Transaction } | { kind: "adj"; at: string; adj: Adjustment };

const ADJ_LABEL: Record<AdjustmentKind, string> = {
  pemasukan: "Pemasukan",
  pindah: "Pindah dana",
  setor: "Setor target",
  sisa: "Sisa bulan lalu",
  kembali: "Dana kembali",
};

/** Spending plus, optionally, budget changes within a period. */
export function entriesIn(
  state: KantongState,
  p: Period,
  opts: { envelopeId?: string; adjustments?: AdjustmentKind[] } = {},
): Entry[] {
  const out: Entry[] = [];
  for (const tx of state.transactions) {
    if (inPeriod(tx.spentAt, p) && (!opts.envelopeId || tx.envelopeId === opts.envelopeId)) out.push({ kind: "tx", at: tx.spentAt, tx });
  }
  const kinds = opts.adjustments ?? [];
  for (const adj of state.adjustments) {
    if (kinds.includes(adj.kind) && inPeriod(adj.at, p) && (!opts.envelopeId || adj.envelopeId === opts.envelopeId)) out.push({ kind: "adj", at: adj.at, adj });
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}

const entryAmount = (e: Entry) => (e.kind === "tx" ? -e.tx.amount : e.adj.amount);

export function EntryRow({ entry, env }: { entry: Entry; env: Envelope }) {
  const { freshTx, openSheet } = useUI();
  const time = clock(new Date(entry.at));
  if (entry.kind === "tx") {
    const { tx } = entry;
    return (
      <ListRow
        lead={<CategoryTile icon={env.icon} color={env.color} />}
        title={tx.note}
        subtitle={`${env.name}, ${time}`}
        end={formatRp(-tx.amount)}
        highlight={tx.id === freshTx}
        onClick={() => openSheet({ type: "transaksi", id: tx.id })}
      />
    );
  }
  const { adj } = entry;
  return (
    <ListRow
      lead={<CategoryTile icon={env.icon} color={env.color} />}
      title={adj.note}
      subtitle={`${ADJ_LABEL[adj.kind]}, ${env.name}, ${time}`}
      end={<span className={adj.amount > 0 ? "text-hijau" : undefined}>{adj.amount > 0 ? `+${formatRp(adj.amount)}` : formatRp(adj.amount)}</span>}
      onClick={adj.kind === "pemasukan" ? () => openSheet({ type: "pemasukan", id: adj.id }) : undefined}
    />
  );
}

function dayLabel(d: Date, now: Date) {
  if (sameDay(d, now)) return "Hari ini";
  if (sameDay(d, addDays(now, -1))) return "Kemarin";
  return `${dayName(d)}, ${shortDate(d)}`;
}

/** Entries grouped per day, newest first, with each day's net total. */
export function GroupedEntries({ entries, envelopes, now, empty }: { entries: Entry[]; envelopes: Envelope[]; now: Date; empty: string }) {
  if (entries.length === 0) {
    return (
      <Card>
        <Empty>{empty}</Empty>
      </Card>
    );
  }
  const byId = new Map(envelopes.map((e) => [e.id, e]));
  const groups = new Map<string, Entry[]>();
  for (const e of entries) {
    const d = new Date(e.at);
    const k = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  return (
    <div>
      {[...groups.values()].map((items, i) => {
        const d = new Date(items[0].at);
        const spent = items.filter((x) => x.kind === "tx").reduce((s, x) => s + entryAmount(x), 0);
        return (
          <section key={`${d.toDateString()}`}>
            <div className={`mx-1 mb-2 flex justify-between text-[13px] font-semibold text-ink-2 ${i === 0 ? "mt-1" : "mt-[22px]"}`}>
              <span>{dayLabel(d, now)}</span>
              <span className="tnum">{formatRp(spent)}</span>
            </div>
            <Card>
              {items.map((x) => {
                const env = byId.get(x.kind === "tx" ? x.tx.envelopeId : x.adj.envelopeId);
                return env ? <EntryRow key={x.kind === "tx" ? x.tx.id : x.adj.id} entry={x} env={env} /> : null;
              })}
            </Card>
          </section>
        );
      })}
    </div>
  );
}
