"use client";

import { CalendarDays, Delete, PencilLine, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { MiniEnvelope } from "@/components/amplop/envelope";
import { useUI } from "@/components/app/ui-provider";
import { ConfirmButton, FieldError, FieldLabel, OptionRow } from "@/components/ui/form";
import { Ico } from "@/components/ui/icon";
import { Button, Chip, Money, Segmented, cx } from "@/components/ui/primitives";
import { relativeDay } from "@/lib/format";
import { activeEnvelopes, addDays, formatChip, leftIn, sameDay, startOfDay } from "@/lib/money";
import { actions, type KantongView } from "@/lib/store";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "del"] as const;
type Kind = "keluar" | "masuk";

/**
 * One form for recording and editing both spending and extra income.
 * New spending is the app's main action, so it keeps the custom keypad and the red button.
 */
export function TransactionForm({
  view,
  envelopeId,
  mode = "keluar",
  txId,
  incomeId,
}: {
  view: KantongView;
  envelopeId?: string;
  mode?: Kind;
  txId?: string;
  incomeId?: string;
}) {
  const { state, now, period } = view;
  const { sheet, closeSheet, showToast, bumpEnvelope, setFreshTx } = useUI();
  const editingTx = txId ? state.transactions.find((t) => t.id === txId) : undefined;
  const editingIncome = incomeId ? state.adjustments.find((a) => a.id === incomeId) : undefined;
  const editing = !!(editingTx || editingIncome);

  const [kind, setKind] = useState<Kind>(editingIncome ? "masuk" : editingTx ? "keluar" : mode);
  const [entry, setEntry] = useState(String(editingTx?.amount ?? editingIncome?.amount ?? ""));
  const [note, setNote] = useState(editingTx?.note ?? editingIncome?.note ?? "");
  const original = new Date(editingTx?.spentAt ?? editingIncome?.at ?? now);
  const [day, setDay] = useState(startOfDay(original).getTime());
  const [pickingDay, setPickingDay] = useState(false);
  const [error, setError] = useState("");

  const envelopes = activeEnvelopes(state).filter((e) => (kind === "keluar" ? e.kind !== "tabungan" : true));
  const initialEnv = editingTx?.envelopeId ?? editingIncome?.envelopeId ?? envelopeId;
  const [envId, setEnvId] = useState(envelopes.some((e) => e.id === initialEnv) ? initialEnv : envelopes[0]?.id);
  const selectedEnv = envelopes.find((e) => e.id === envId) ?? envelopes[0];
  const amount = parseInt(entry || "0", 10);

  // Last 7 days, plus the original date when editing something older.
  const days = Array.from({ length: 7 }, (_, i) => startOfDay(addDays(now, -i)).getTime());
  if (!days.includes(day)) days.push(day);

  const press = (k: (typeof KEYS)[number]) => {
    setError("");
    if (k === "del") return setEntry((e) => e.slice(0, -1));
    setEntry((e) => (e.length >= 9 || (e === "" && k.startsWith("0")) ? e : e + k));
  };

  const when = () => {
    const d = new Date(day);
    if (sameDay(d, original)) d.setHours(original.getHours(), original.getMinutes());
    else if (sameDay(d, now)) d.setHours(now.getHours(), now.getMinutes());
    else d.setHours(12, 0);
    return d.toISOString();
  };

  const save = () => {
    if (!amount) return setError("Nominal belum diisi.");
    if (!selectedEnv) return setError("Pilih amplop dulu.");
    const label = note.trim() || (kind === "masuk" ? "Pemasukan tambahan" : selectedEnv.name);

    if (editingTx) {
      const undo = actions.updateTransaction({ ...editingTx, amount, note: label, envelopeId: selectedEnv.id, spentAt: when() });
      closeSheet();
      return showToast("Pengeluaran diperbarui", undo);
    }
    if (editingIncome) {
      const undo = actions.updateIncome({ ...editingIncome, amount, note: label, envelopeId: selectedEnv.id, at: when() });
      closeSheet();
      return showToast("Pemasukan diperbarui", undo);
    }
    if (kind === "masuk") {
      const { undo } = actions.addIncome({ envelopeId: selectedEnv.id, amount, note: label, at: when() });
      closeSheet();
      bumpEnvelope(selectedEnv.id);
      return showToast(`Pemasukan ditambahkan ke ${selectedEnv.name}`, undo);
    }
    const { tx, undo } = actions.addTransaction({ envelopeId: selectedEnv.id, amount, note: label, spentAt: when() });
    closeSheet();
    bumpEnvelope(selectedEnv.id);
    setFreshTx(tx.id);
    showToast(`Pengeluaran disimpan ke ${selectedEnv.name}`, undo);
  };

  const remove = () => {
    if (editingTx) {
      const undo = actions.removeTransaction(editingTx.id);
      closeSheet();
      showToast("Pengeluaran dihapus", undo);
    } else if (editingIncome) {
      const undo = actions.removeAdjustment(editingIncome.id);
      closeSheet();
      showToast("Pemasukan dihapus", undo);
    }
  };

  // On a computer the keypad also follows the physical keyboard, unless a field or button has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!sheet || (e.repeat && e.key === "Enter") || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement;
      if (el.closest("input, select, textarea")) {
        if (e.key === "Enter") save();
        return;
      }
      if (/^\d$/.test(e.key)) press(e.key as (typeof KEYS)[number]);
      else if (e.key === "Backspace") press("del");
      else if (e.key === "Enter" && !el.closest("button, a")) save();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const quick = kind === "keluar" ? [10_000, 15_000, 25_000] : [50_000, 100_000, 250_000];

  return (
    <>
      {!editing && (
        <div className="mt-4">
          <Segmented<Kind>
            value={kind}
            onChange={(k) => {
              setKind(k);
              setError("");
            }}
            options={[
              { value: "keluar", label: "Pengeluaran" },
              { value: "masuk", label: "Pemasukan" },
            ]}
          />
        </div>
      )}

      <Money value={amount} className={cx("text-[50px]", editing ? "mt-4" : "-mt-1", !amount && "text-ink-3", kind === "masuk" && amount > 0 && "text-hijau")} />
      <FieldError>{error}</FieldError>

      <div className="flex flex-wrap gap-2">
        {quick.map((v) => (
          <Chip
            key={v}
            pressed={amount === v}
            onClick={() => {
              setEntry(String(v));
              setError("");
            }}
          >
            {formatChip(v)}
          </Chip>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
        <label className="flex h-[42px] items-center gap-2.5 rounded-md bg-surface-2 px-3.5 text-ink-3">
          <Ico icon={PencilLine} size={18} />
          <input
            value={note}
            maxLength={40}
            onChange={(e) => setNote(e.target.value)}
            placeholder={kind === "masuk" ? "Dari mana? Misal: honor" : "Tambah catatan"}
            aria-label="Catatan"
            className="min-w-0 flex-1 bg-transparent text-[14.5px] font-medium text-ink outline-none focus-visible:outline-none placeholder:text-ink-3"
          />
        </label>
        <button
          type="button"
          aria-expanded={pickingDay}
          onClick={() => setPickingDay((v) => !v)}
          className={cx("flex h-[42px] items-center gap-2 rounded-md px-3 text-[13.5px] font-semibold transition-colors", pickingDay ? "bg-ink text-bg" : "bg-surface-2")}
        >
          <Ico icon={CalendarDays} size={18} />
          {relativeDay(new Date(day), now)}
        </button>
      </div>
      {pickingDay && (
        <div className="mt-3">
          <OptionRow<number>
            value={day}
            onChange={(v) => {
              setDay(v);
              setPickingDay(false);
            }}
            options={days.map((d) => ({ value: d, label: relativeDay(new Date(d), now) }))}
          />
        </div>
      )}

      <FieldLabel>{kind === "masuk" ? "Masuk ke amplop" : "Ambil dari amplop"}</FieldLabel>
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-[3px]">
        {envelopes.map((e) => (
          <MiniEnvelope key={e.id} env={e} left={leftIn(state, e, period)} selected={e.id === selectedEnv?.id} onSelect={() => setEnvId(e.id)} />
        ))}
      </div>

      <div className="my-3.5 grid grid-cols-3 gap-1">
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => press(k)}
            aria-label={k === "del" ? "Hapus angka" : undefined}
            className="grid h-[50px] place-items-center rounded-[14px] text-2xl font-semibold transition-colors active:bg-surface-2"
          >
            {k === "del" ? <Ico icon={Delete} size={22} /> : k}
          </button>
        ))}
      </div>

      <Button variant={editing || kind === "masuk" ? "ink" : "accent"} onClick={save}>
        {editing ? "Simpan perubahan" : kind === "masuk" ? "Simpan pemasukan" : "Simpan pengeluaran"}
      </Button>
      {editing && (
        <div className="mt-2.5">
          <ConfirmButton
            icon={Trash2}
            label={editingIncome ? "Hapus pemasukan" : "Hapus pengeluaran"}
            confirmLabel="Ketuk lagi untuk menghapus"
            onConfirm={remove}
          />
        </div>
      )}
    </>
  );
}
