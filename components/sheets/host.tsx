"use client";

import { useState, type ReactNode } from "react";
import { useUI, type SheetState } from "@/components/app/ui-provider";
import { Sheet } from "@/components/ui/sheet";
import { useKantong, type KantongView } from "@/lib/store";
import { EnvelopeForm } from "./envelope-form";
import { DepositSheet, GoalSheet } from "./goal-sheets";
import { MoveFunds } from "./move-funds";
import { ProfileSheet } from "./profile-sheet";
import { RemindersSheet } from "./reminders-sheet";
import { SubscriptionSheet } from "./subscription-sheet";
import { SyncConflictSheet } from "./sync-sheets";
import { TransactionForm } from "./transaction-form";

type Open = NonNullable<SheetState>;

function title(s: Open, view: KantongView): string {
  switch (s.type) {
    case "catat":
      return "Catat";
    case "transaksi":
      return "Ubah pengeluaran";
    case "pemasukan":
      return "Ubah pemasukan";
    case "pindah":
      return "Pindah dana";
    case "amplop":
      return s.id ? "Ubah amplop" : "Tambah amplop";
    case "langganan":
      return s.id ? "Langganan" : "Tambah langganan";
    case "target":
      return s.id ? "Target" : "Buat target";
    case "setor":
      return "Setor ke target";
    case "profil":
      return view.state.mode === "demo" ? "Profil demo" : "Profil";
    case "pengingat":
      return "Pengingat";
    case "sinkron":
      return "Pilih data yang dipakai";
  }
}

function Body({ s, view }: { s: Open; view: KantongView }) {
  switch (s.type) {
    case "catat":
      return <TransactionForm view={view} envelopeId={s.envelopeId} mode={s.mode} />;
    case "transaksi":
      return <TransactionForm view={view} txId={s.id} />;
    case "pemasukan":
      return <TransactionForm view={view} incomeId={s.id} />;
    case "pindah":
      return <MoveFunds view={view} fromId={s.fromId} />;
    case "amplop":
      return <EnvelopeForm view={view} id={s.id} />;
    case "langganan":
      return <SubscriptionSheet view={view} id={s.id} />;
    case "target":
      return <GoalSheet view={view} id={s.id} />;
    case "setor":
      return <DepositSheet view={view} goalId={s.goalId} />;
    case "profil":
      return <ProfileSheet view={view} />;
    case "pengingat":
      return <RemindersSheet view={view} />;
    case "sinkron":
      return <SyncConflictSheet />;
  }
}

/** Ignores taps while the sheet is closing, so a quick double tap on "Simpan" never saves twice. */
function WhileOpen({ children }: { children: ReactNode }) {
  const { sheet } = useUI();
  return <div inert={!sheet}>{children}</div>;
}

/** The single host for every bottom sheet in the app. */
export function Sheets() {
  const view = useKantong();
  const { sheet, closeSheet } = useUI();
  // Keep the last sheet's content mounted while it animates out; remount on every open.
  const [shown, setShown] = useState<{ s: Open; n: number } | null>(null);
  if (sheet && sheet !== shown?.s) setShown({ s: sheet, n: (shown?.n ?? 0) + 1 });

  return (
    <Sheet open={!!sheet && !!view} title={shown && view ? title(shown.s, view) : ""} onClose={closeSheet}>
      {shown && view && (
        <WhileOpen key={shown.n}>
          <Body s={shown.s} view={view} />
        </WhileOpen>
      )}
    </Sheet>
  );
}
