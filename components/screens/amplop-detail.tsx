"use client";

import { ArrowLeftRight, Ellipsis, Plus, Target } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { EnvelopeHero } from "@/components/amplop/envelope";
import { useUI } from "@/components/app/ui-provider";
import { Button, Card, IconButton, PushBar, Screen, SectionHeader } from "@/components/ui/primitives";
import { shortDate } from "@/lib/format";
import { daysBetween, envelopeDailyAllowance, formatShort, inPeriod, leftIn, spentIn } from "@/lib/money";
import { useKantong } from "@/lib/store";
import { ScreenSkeleton } from "./skeleton";
import { GroupedTransactions } from "./tx-list";

export function AmplopDetailScreen() {
  const view = useKantong();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { openSheet } = useUI();
  const back = () => (window.history.length > 1 ? router.back() : router.push("/beranda"));

  if (!view) return <ScreenSkeleton />;
  const { state, now, period } = view;
  const env = state.envelopes.find((e) => e.id === id);

  if (!env) {
    return (
      <Screen>
        <PushBar title="Amplop" onBack={back} />
        <Card className="p-6 text-center text-sm text-ink-2">
          Amplop ini tidak ditemukan.{" "}
          <Link href="/beranda" className="font-semibold text-ink underline underline-offset-4">
            Kembali ke beranda
          </Link>
        </Card>
      </Screen>
    );
  }

  const left = leftIn(state, env, period);
  const spent = spentIn(state, env.id, period);
  const elapsed = daysBetween(period.start, now) + 1;
  const txs = state.transactions.filter((t) => t.envelopeId === env.id && inPeriod(t.spentAt, period));

  const stats: [string, string][] =
    env.kind === "harian"
      ? [
          ["Terpakai", formatShort(spent)],
          ["Rata-rata", `${formatShort(spent / elapsed)}/hari`],
          ["Jatah", `${formatShort(envelopeDailyAllowance(state, env, now))}/hari`],
        ]
      : env.kind === "tetap"
        ? [
            ["Terbayar", formatShort(spent)],
            ["Tagihan", `${state.subscriptions.length} aktif`],
            ["Sisa", formatShort(left)],
          ]
        : [
            ["Bulan ini", formatShort(env.budget)],
            ["Total", formatShort(state.goals.reduce((s, g) => s + g.saved, 0))],
            ["Target", `${state.goals.length} aktif`],
          ];

  return (
    <Screen className="pb-10">
      <PushBar title={env.name} onBack={back} actions={<IconButton label="Pengaturan amplop" icon={Ellipsis} />} />
      <EnvelopeHero env={env} left={left} periodLabel={`Periode ${shortDate(period.start)} – ${shortDate(period.end)}`} />

      <Card className="mt-4 grid grid-cols-3">
        {stats.map(([k, v]) => (
          <div key={k} className="px-3.5 py-3.5 leading-[1.3] [&+&]:border-l [&+&]:border-line">
            <small className="block text-xs font-medium text-ink-2">{k}</small>
            <b className="tnum mt-1 block text-[15.5px] font-bold tracking-[-0.01em]">{v}</b>
          </div>
        ))}
      </Card>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {env.kind === "tabungan" ? (
          <Button variant="ink" icon={Target} onClick={() => router.push("/target")}>
            Lihat target
          </Button>
        ) : (
          <Button variant="accent" icon={Plus} onClick={() => openSheet({ type: "catat", envelopeId: env.id })}>
            Catat
          </Button>
        )}
        <Button variant="line" icon={ArrowLeftRight} onClick={() => openSheet({ type: "pindah", fromId: env.id })}>
          Pindah dana
        </Button>
      </div>

      <SectionHeader title="Transaksi" aside={`${txs.length} catatan`} />
      <GroupedTransactions
        txs={txs}
        envelopes={state.envelopes}
        now={now}
        empty={env.kind === "tabungan" ? "Dana tabungan disisihkan otomatis setiap tanggal kiriman." : "Belum ada transaksi di amplop ini."}
      />
    </Screen>
  );
}
