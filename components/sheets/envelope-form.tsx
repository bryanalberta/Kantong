"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useUI } from "@/components/app/ui-provider";
import { AmountField, ColorPicker, ConfirmButton, FieldError, IconPicker, OptionRow, TextField } from "@/components/ui/form";
import { Button } from "@/components/ui/primitives";
import { baseIncome, formatRp, savingsEnvelope } from "@/lib/money";
import { COLOR_CHOICES, ICON_CHOICES } from "@/lib/setup";
import { actions, newId, type KantongView } from "@/lib/store";
import type { ColorKey, EnvelopeKind, IconKey } from "@/lib/types";

/** Create or edit an envelope. Deleting archives it so past records keep their envelope. */
export function EnvelopeForm({ view, id }: { view: KantongView; id?: string }) {
  const { state } = view;
  const router = useRouter();
  const { closeSheet, showToast } = useUI();
  const existing = id ? state.envelopes.find((e) => e.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? "");
  const [kind, setKind] = useState<EnvelopeKind>(existing?.kind ?? "harian");
  const [budget, setBudget] = useState(existing?.budget ?? 0);
  const [color, setColor] = useState<ColorKey>(existing?.color ?? "biru");
  const [icon, setIcon] = useState<IconKey>(existing?.icon ?? "bag");
  const [error, setError] = useState("");

  const total = baseIncome(state) - (existing?.budget ?? 0) + budget;
  const kinds: { value: EnvelopeKind; label: string }[] = [
    { value: "harian", label: "Jajan harian" },
    { value: "tetap", label: "Tagihan tetap" },
  ];
  if (!savingsEnvelope(state) || existing?.kind === "tabungan") kinds.push({ value: "tabungan", label: "Tabungan" });

  const save = () => {
    if (!name.trim()) return setError("Nama amplop belum diisi.");
    const env = { id: existing?.id ?? newId("env"), name: name.trim(), kind, budget, color, icon };
    const undo = actions.saveEnvelope(existing ? { ...existing, ...env } : env);
    closeSheet();
    showToast(existing ? "Amplop diperbarui" : `Amplop ${env.name} ditambahkan`, undo);
  };

  const remove = () => {
    if (!existing) return;
    const undo = actions.archiveEnvelope(existing.id);
    closeSheet();
    router.push("/beranda");
    showToast(`Amplop ${existing.name} dihapus`, undo);
  };

  return (
    <>
      <TextField label="Nama amplop" value={name} onChange={(v) => {
          setName(v);
          setError("");
        }} placeholder="Misal: Kos dan listrik" autoFocus={!existing} />
      <OptionRow<EnvelopeKind> label="Jenis" value={kind} onChange={setKind} options={kinds} />
      <p className="mt-2 text-[12.5px] leading-relaxed text-ink-2">
        {kind === "harian"
          ? "Dihitung ke angka aman dipakai hari ini."
          : kind === "tetap"
            ? "Untuk tagihan rutin. Tidak dihitung ke jatah harian."
            : "Disisihkan di awal bulan. Bisa disetor ke target."}
      </p>
      <AmountField label="Anggaran per bulan" value={budget} onChange={setBudget} aside={`Total uang bulanan ${formatRp(total)}`} size="md" />
      <ColorPicker value={color} onChange={setColor} choices={COLOR_CHOICES} />
      <IconPicker value={icon} onChange={setIcon} color={color} choices={ICON_CHOICES} />
      <FieldError>{error}</FieldError>
      <Button onClick={save}>{existing ? "Simpan perubahan" : "Tambah amplop"}</Button>
      {existing && (
        <div className="mt-2.5">
          <ConfirmButton icon={Trash2} label="Hapus amplop" confirmLabel="Ketuk lagi untuk menghapus" onConfirm={remove} />
          <p className="mt-2 text-center text-xs text-ink-3">Riwayat transaksinya tetap tersimpan.</p>
        </div>
      )}
    </>
  );
}
