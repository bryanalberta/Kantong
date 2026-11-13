"use client";

import { useUI } from "@/components/app/ui-provider";
import { Card, CategoryTile, Empty, ListRow } from "@/components/ui/primitives";
import { clock, dayName, shortDate } from "@/lib/format";
import { addDays, formatRp, sameDay } from "@/lib/money";
import type { Envelope, Transaction } from "@/lib/types";

export function TxRow({ tx, env }: { tx: Transaction; env: Envelope }) {
  const { freshTx } = useUI();
  return (
    <ListRow
      lead={<CategoryTile icon={env.icon} color={env.color} />}
      title={tx.note}
      subtitle={`${env.name}, ${clock(new Date(tx.spentAt))}`}
      end={formatRp(-tx.amount)}
      highlight={tx.id === freshTx}
    />
  );
}

function dayLabel(d: Date, now: Date) {
  if (sameDay(d, now)) return "Hari ini";
  if (sameDay(d, addDays(now, -1))) return "Kemarin";
  return `${dayName(d)}, ${shortDate(d)}`;
}

/** Transactions grouped per day, newest first. */
export function GroupedTransactions({ txs, envelopes, now, empty }: { txs: Transaction[]; envelopes: Envelope[]; now: Date; empty: string }) {
  if (txs.length === 0) {
    return (
      <Card>
        <Empty>{empty}</Empty>
      </Card>
    );
  }
  const byId = new Map(envelopes.map((e) => [e.id, e]));
  const groups = new Map<string, Transaction[]>();
  for (const t of [...txs].sort((a, b) => b.spentAt.localeCompare(a.spentAt))) {
    const d = new Date(t.spentAt);
    const k = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }
  return (
    <div>
      {[...groups.values()].map((items, i) => {
        const d = new Date(items[0].spentAt);
        return (
          <section key={items[0].id}>
            <div className={`mx-1 mb-2 flex justify-between text-[13px] font-semibold text-ink-2 ${i === 0 ? "mt-1" : "mt-[22px]"}`}>
              <span>{dayLabel(d, now)}</span>
              <span className="tnum">{formatRp(-items.reduce((s, t) => s + t.amount, 0))}</span>
            </div>
            <Card>
              {items.map((t) => {
                const env = byId.get(t.envelopeId);
                return env ? <TxRow key={t.id} tx={t} env={env} /> : null;
              })}
            </Card>
          </section>
        );
      })}
    </div>
  );
}
