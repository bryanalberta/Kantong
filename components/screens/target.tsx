"use client";

import { Check, PiggyBank, Plus } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { CSSProperties } from "react";
import { useUI } from "@/components/app/ui-provider";
import { perMonth } from "@/components/sheets/goal-sheets";
import { CategoryIcon, Ico, colorVar } from "@/components/ui/icon";
import { AppBar, Badge, Button, Card, CategoryTile, Empty, IconButton, ListRow, Screen, Segmented, SummaryCard } from "@/components/ui/primitives";
import { monthYear } from "@/lib/format";
import { formatRp, formatShort, leftIn, savingsEnvelope } from "@/lib/money";
import { useKantong } from "@/lib/store";
import { subscriptionStatus } from "@/lib/subscriptions";
import { ScreenSkeleton } from "./skeleton";

type Tab = "tabungan" | "langganan";

export function TargetScreen() {
  const view = useKantong();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { openSheet } = useUI();
  const tab: Tab = params.get("tab") === "langganan" ? "langganan" : "tabungan";
  if (!view) return <ScreenSkeleton title="Target" />;
  const { state, now, period } = view;

  const setTab = (t: Tab) => router.replace(t === "tabungan" ? pathname : `${pathname}?tab=${t}`, { scroll: false });
  const savings = savingsEnvelope(state);
  const unallocated = savings ? Math.max(0, leftIn(state, savings, period)) : 0;
  const subsMonthly = state.subscriptions.reduce((s, x) => s + x.amount, 0);
  const bills = [...state.subscriptions].sort((a, b) => a.day - b.day).map((sub) => ({ sub, status: subscriptionStatus(state, sub, now) }));
  const paid = bills.filter((b) => b.status.paid).reduce((s, b) => s + b.sub.amount, 0);

  return (
    <Screen>
      <AppBar
        title="Target"
        actions={
          <IconButton
            label={tab === "tabungan" ? "Buat target" : "Tambah langganan"}
            icon={Plus}
            onClick={() => openSheet(tab === "tabungan" ? { type: "target" } : { type: "langganan" })}
          />
        }
      />
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: "tabungan", label: "Tabungan" },
          { value: "langganan", label: "Langganan" },
        ]}
      />

      {tab === "tabungan" ? (
        <>
          <SummaryCard label="Total tabungan" amount={state.goals.reduce((s, g) => s + g.saved, 0) + unallocated} className="mb-3">
            {savings ? (
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-[12.5px] font-medium text-ink-2">
                  <b className="tnum font-bold text-ink">{formatRp(unallocated)}</b> belum disetor ke target
                </span>
                {unallocated > 0 && state.goals.some((g) => g.saved < g.target) && (
                  <button
                    type="button"
                    onClick={() => openSheet({ type: "setor" })}
                    className="flex h-9 flex-none items-center gap-1.5 rounded-[11px] bg-ink px-3 text-[13px] font-bold text-bg"
                  >
                    <Ico icon={PiggyBank} size={16} />
                    Setor
                  </button>
                )}
              </div>
            ) : (
              <p className="mt-3 text-[12.5px] text-ink-2">Buat amplop Tabungan untuk menyisihkan uang setiap bulan.</p>
            )}
          </SummaryCard>

          {state.goals.length ? (
            <div className="grid gap-3">
              {state.goals.map((g) => {
                const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => openSheet({ type: "target", id: g.id })}
                    className="rounded-lg border border-line bg-surface p-4 text-left shadow-soft transition-colors hover:border-ink-3"
                    style={{ "--c": colorVar(g.color) } as CSSProperties}
                  >
                    <div className="flex items-center gap-3">
                      <span className="tile">
                        <CategoryIcon name={g.icon} />
                      </span>
                      <span className="min-w-0 flex-1 leading-[1.3]">
                        <b className="block text-[14.5px] font-semibold">{g.name}</b>
                        <small className="text-[12.5px] font-medium text-ink-2">Target {monthYear(g.deadline)}</small>
                      </span>
                      {pct >= 100 ? (
                        <Badge tone="ok" icon={Check}>
                          Tercapai
                        </Badge>
                      ) : (
                        <span className="tnum text-[15px] font-extrabold tracking-[-0.01em]">{pct}%</span>
                      )}
                    </div>
                    <div className="mt-4 h-2 overflow-hidden rounded bg-surface-2">
                      <i className="block h-full rounded" style={{ width: `${pct}%`, background: "var(--c)" }} />
                    </div>
                    <div className="mt-2.5 flex justify-between text-[12.5px] font-medium text-ink-2">
                      <span>
                        <b className="tnum font-bold text-ink">{formatRp(g.saved)}</b> dari {formatShort(g.target)}
                      </span>
                      <span>{pct >= 100 ? "Siap dipakai" : `${formatShort(perMonth(g, now))} per bulan`}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <Card>
              <Empty>Belum ada target. Tentukan satu hal yang ingin kamu beli atau siapkan.</Empty>
            </Card>
          )}
          <Button variant="dashed" icon={Plus} className="mt-3" onClick={() => openSheet({ type: "target" })}>
            Buat target
          </Button>
        </>
      ) : (
        <>
          <SummaryCard label="Langganan per bulan" amount={subsMonthly} className="mb-3">
            <div className="mt-3 flex justify-between text-[12.5px] font-medium text-ink-2">
              <span>
                Terbayar <b className="tnum font-bold text-ink">{formatRp(paid)}</b>
              </span>
              <span>
                Belum <b className="tnum font-bold text-ink">{formatRp(subsMonthly - paid)}</b>
              </span>
            </div>
          </SummaryCard>
          <Card>
            {bills.length ? (
              bills.map(({ sub, status }) => (
                <ListRow
                  key={sub.id}
                  onClick={() => openSheet({ type: "langganan", id: sub.id })}
                  lead={<CategoryTile monogram={sub.monogram} />}
                  title={sub.name}
                  subtitle={`Setiap tanggal ${sub.day}`}
                  end={formatRp(sub.amount)}
                  endSub={
                    <Badge tone={status.tone} icon={status.paid ? Check : undefined}>
                      {status.label}
                    </Badge>
                  }
                />
              ))
            ) : (
              <Empty>Belum ada langganan. Catat tagihan rutin supaya tidak ada yang terlewat.</Empty>
            )}
          </Card>
          <Button variant="dashed" icon={Plus} className="mt-3" onClick={() => openSheet({ type: "langganan" })}>
            Tambah langganan
          </Button>
        </>
      )}
    </Screen>
  );
}
