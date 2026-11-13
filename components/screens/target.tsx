"use client";

import { Check, Plus } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { CSSProperties } from "react";
import { CategoryIcon, colorVar } from "@/components/ui/icon";
import { AppBar, Badge, Button, Card, CategoryTile, IconButton, ListRow, Screen, Segmented, SummaryCard, Trend } from "@/components/ui/primitives";
import { monthYear } from "@/lib/format";
import { daysBetween, formatRp, formatShort, leftIn, monthsUntil } from "@/lib/money";
import { useKantong } from "@/lib/store";
import { ScreenSkeleton } from "./skeleton";

type Tab = "tabungan" | "langganan";

export function TargetScreen() {
  const view = useKantong();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tab: Tab = params.get("tab") === "langganan" ? "langganan" : "tabungan";
  if (!view) return <ScreenSkeleton title="Target" />;
  const { state, now, period } = view;

  const setTab = (t: Tab) => router.replace(t === "tabungan" ? pathname : `${pathname}?tab=${t}`, { scroll: false });
  const saving = state.envelopes.find((e) => e.kind === "tabungan");
  const subsEnv = state.envelopes.find((e) => e.kind === "tetap");

  return (
    <Screen>
      <AppBar title="Target" actions={<IconButton label={tab === "tabungan" ? "Tambah target" : "Tambah langganan"} icon={Plus} />} />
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
          <SummaryCard label="Total tabungan" amount={state.goals.reduce((s, g) => s + g.saved, 0)} className="mb-3">
            {saving && <Trend tone="good" icon={Plus}>{formatRp(saving.budget)} disisihkan bulan ini</Trend>}
          </SummaryCard>
          <div className="grid gap-3">
            {state.goals.map((g) => {
              const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
              const perMonth = Math.ceil((g.target - g.saved) / monthsUntil(now, g.deadline) / 10_000) * 10_000;
              return (
                <Card key={g.id} className="p-4" style={{ "--c": colorVar(g.color) } as CSSProperties}>
                  <div className="flex items-center gap-3">
                    <span className="tile">
                      <CategoryIcon name={g.icon} />
                    </span>
                    <span className="min-w-0 flex-1 leading-[1.3]">
                      <b className="block text-[14.5px] font-semibold">{g.name}</b>
                      <small className="text-[12.5px] font-medium text-ink-2">Target {monthYear(g.deadline)}</small>
                    </span>
                    <span className="tnum text-[15px] font-extrabold tracking-[-0.01em]">{pct}%</span>
                  </div>
                  <div className="mt-4 h-2 overflow-hidden rounded bg-surface-2">
                    <i className="block h-full rounded" style={{ width: `${pct}%`, background: "var(--c)" }} />
                  </div>
                  <div className="mt-2.5 flex justify-between text-[12.5px] font-medium text-ink-2">
                    <span>
                      <b className="tnum font-bold text-ink">{formatRp(g.saved)}</b> dari {formatShort(g.target)}
                    </span>
                    <span>{pct >= 100 ? "Tercapai" : `${formatShort(perMonth)} per bulan`}</span>
                  </div>
                </Card>
              );
            })}
          </div>
          <Button variant="dashed" icon={Plus} className="mt-3">Tambah target</Button>
        </>
      ) : (
        <>
          <SummaryCard label="Langganan per bulan" amount={state.subscriptions.reduce((s, x) => s + x.amount, 0)} className="mb-3">
            {subsEnv && (
              <div className="mt-3 flex justify-between text-[12.5px] font-medium text-ink-2">
                <span>Amplop {subsEnv.name}</span>
                <span>
                  <b className="tnum font-bold text-ink">{formatRp(leftIn(state, subsEnv, period))}</b> tersisa
                </span>
              </div>
            )}
          </SummaryCard>
          <Card>
            {[...state.subscriptions]
              .sort((a, b) => a.day - b.day)
              .map((s) => {
                const paid = state.transactions.some(
                  (t) => t.envelopeId === subsEnv?.id && t.note === s.name && new Date(t.spentAt) >= period.start,
                );
                const due = new Date(now.getFullYear(), now.getMonth(), s.day);
                const inDays = daysBetween(now, due);
                return (
                  <ListRow
                    key={s.id}
                    lead={<CategoryTile monogram={s.monogram} />}
                    title={s.name}
                    subtitle={`Setiap tanggal ${s.day}`}
                    end={formatRp(s.amount)}
                    endSub={
                      paid ? (
                        <Badge tone="ok" icon={Check}>Terbayar</Badge>
                      ) : inDays <= 0 ? (
                        <Badge tone="soon">Hari ini</Badge>
                      ) : (
                        <Badge tone={inDays <= 3 ? "soon" : "neutral"}>{inDays} hari lagi</Badge>
                      )
                    }
                  />
                );
              })}
          </Card>
          <Button variant="dashed" icon={Plus} className="mt-3">Tambah langganan</Button>
        </>
      )}
    </Screen>
  );
}
