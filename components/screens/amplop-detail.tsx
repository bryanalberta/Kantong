"use client";

import { ArrowLeftRight, Pencil, PiggyBank, Plus } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { EnvelopeHero } from "@/components/amplop/envelope";
import { useUI } from "@/components/app/ui-provider";
import { Button, Card, IconButton, PushBar, Screen, SectionHeader } from "@/components/ui/primitives";
import { shortDate } from "@/lib/format";
import { budgetIn, daysBetween, envelopeDailyAllowance, formatShort, leftIn, spentIn } from "@/lib/money";
import { useKantong } from "@/lib/store";
import { ScreenSkeleton } from "./skeleton";
import { GroupedEntries, entriesIn } from "./tx-list";

export function AmplopDetailScreen() {
  const view = useKantong();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { openSheet } = useUI();
  const back = () => (window.history.length > 1 ? router.back() : router.push("/beranda"));

  if (!view) return <ScreenSkeleton />;
  const { state, now, period } = view;
  const env = state.envelopes.find((e) => e.id === id);

  if (!env || env.archived) {
    return (
      <Screen>
        <PushBar title="Amplop" onBack={back} />
        <Card className="p-6 text-center text-sm text-ink-2">
          {env?.archived ? "Amplop ini sudah dihapus." : "Amplop ini tidak ditemukan."}{" "}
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
  const entries = entriesIn(state, period, { envelopeId: env.id, adjustments: ["pemasukan", "pindah", "setor", "sisa", "kembali"] });
  const subs = state.subscriptions.filter((s) => s.envelopeId === env.id);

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
            ["Tagihan", `${subs.length} aktif`],
            ["Sisa", formatShort(left)],
          ]
        : [
            ["Bulan ini", formatShort(budgetIn(state, env, period))],
            ["Total", formatShort(state.goals.reduce((s, g) => s + g.saved, 0))],
            ["Target", `${state.goals.length} aktif`],
          ];

  return (
    <Screen className="pb-10">
      <PushBar title={env.name} onBack={back} actions={<IconButton label="Ubah amplop" icon={Pencil} onClick={() => openSheet({ type: "amplop", id: env.id })} />} />
      <EnvelopeHero env={env} left={left} budget={budgetIn(state, env, period)} periodLabel={`Periode ${shortDate(period.start)} – ${shortDate(period.end)}`} />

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
          <Button variant="ink" icon={PiggyBank} onClick={() => openSheet({ type: "setor" })}>
            Setor ke target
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

      <SectionHeader title="Transaksi" aside={`${entries.length} catatan`} />
      <GroupedEntries
        entries={entries}
        envelopes={state.envelopes}
        now={now}
        empty={env.kind === "tabungan" ? "Dana tabungan disisihkan otomatis setiap tanggal kiriman." : "Belum ada transaksi di amplop ini."}
      />
    </Screen>
  );
}
