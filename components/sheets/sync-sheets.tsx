"use client";

import { Cloud, LogIn, LogOut, RefreshCw, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useUI } from "@/components/app/ui-provider";
import { FieldLabel } from "@/components/ui/form";
import { Ico } from "@/components/ui/icon";
import { Button, cx } from "@/components/ui/primitives";
import { clock } from "@/lib/format";
import { actions } from "@/lib/store";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { sync, useSyncStatus } from "@/lib/sync/engine";

function ConflictOption({ icon, title, detail, onPick, disabled }: { icon: typeof Cloud; title: string; detail: string; onPick: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onPick}
      className="flex w-full items-center gap-3 rounded-lg border border-line bg-surface p-4 text-left transition-colors hover:border-ink disabled:opacity-50"
    >
      <span className="grid size-10 flex-none place-items-center rounded-xl bg-surface-2">
        <Ico icon={icon} size={20} />
      </span>
      <span className="leading-[1.35]">
        <b className="block text-[14.5px] font-semibold">{title}</b>
        <small className="text-[12.5px] font-medium text-ink-2">{detail}</small>
      </span>
    </button>
  );
}

/* =========================================================
   First-sync conflict: both this device and the account have data
   ========================================================= */
export function SyncConflictSheet() {
  const { closeSheet, showToast } = useUI();
  const [busy, setBusy] = useState(false);
  const s = sync.conflictSummary();

  const keep = async (which: "akun" | "perangkat") => {
    setBusy(true);
    await sync.resolve(which);
    actions.switchMode("pribadi");
    closeSheet();
    showToast(which === "akun" ? "Data dari akun dipakai di perangkat ini" : "Data perangkat ini disimpan ke akun");
  };

  return (
    <>
      <p className="mt-3 text-[14px] leading-relaxed text-ink-2">
        Akunmu dan perangkat ini sama-sama punya data. Pilih salah satu untuk dipakai di keduanya. Yang tidak dipilih akan diganti.
      </p>
      <div className="mt-5 grid gap-2.5">
        <ConflictOption disabled={busy} onPick={() => keep("akun")} icon={Cloud} title="Pakai data dari akun" detail={`${s.account.envelopes} amplop, ${s.account.transactions} transaksi`} />
        <ConflictOption disabled={busy} onPick={() => keep("perangkat")} icon={Smartphone} title="Pakai data di perangkat ini" detail={`${s.device.envelopes} amplop, ${s.device.transactions} transaksi`} />
      </div>
    </>
  );
}

/* =========================================================
   Account block inside the profile sheet
   ========================================================= */
export function AccountSection() {
  const router = useRouter();
  const { closeSheet, showToast } = useUI();
  const status = useSyncStatus();

  if (!supabaseConfigured) {
    return (
      <>
        <FieldLabel>Akun dan sinkronisasi</FieldLabel>
        <p className="text-[13.5px] leading-relaxed text-ink-2">
          Sinkronisasi akun belum diaktifkan di versi ini. Semua data tetap tersimpan aman di perangkatmu.
        </p>
      </>
    );
  }

  if (status.phase === "signed-out" || status.phase === "off") {
    return (
      <>
        <FieldLabel>Akun dan sinkronisasi</FieldLabel>
        <p className="mb-3 text-[13.5px] leading-relaxed text-ink-2">Masuk supaya datamu tersimpan di akun dan bisa dibuka dari HP lain.</p>
        <Button
          variant="line"
          icon={LogIn}
          onClick={() => {
            closeSheet();
            router.push("/masuk");
          }}
        >
          Masuk untuk sinkronisasi
        </Button>
      </>
    );
  }

  const line =
    status.phase === "syncing"
      ? "Menyinkronkan…"
      : status.phase === "error"
        ? status.message
        : status.phase === "conflict"
          ? "Pilih data yang dipakai untuk menyelesaikan sinkronisasi."
          : status.lastSyncedAt
            ? `Tersinkron pukul ${clock(new Date(status.lastSyncedAt))}`
            : "Tersambung";

  return (
    <>
      <FieldLabel>Akun dan sinkronisasi</FieldLabel>
      <div className="rounded-lg bg-surface-2 p-4">
        <b className="block truncate text-[14.5px] font-semibold">{status.email ?? "Akun Kantong"}</b>
        <p className={cx("mt-1 text-[12.5px] font-medium", status.phase === "error" ? "text-merah" : "text-ink-2")} aria-live="polite">
          {line}
        </p>
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <Button variant="line" icon={RefreshCw} disabled={status.phase === "syncing"} onClick={() => void sync.syncNow()}>
          Sinkronkan
        </Button>
        <Button
          variant="line"
          icon={LogOut}
          onClick={async () => {
            await getSupabase()?.auth.signOut();
            showToast("Kamu sudah keluar. Data tetap ada di perangkat ini.");
          }}
        >
          Keluar
        </Button>
      </div>
    </>
  );
}
