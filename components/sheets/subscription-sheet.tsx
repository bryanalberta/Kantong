"use client";

import { Check, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useUI } from "@/components/app/ui-provider";
import { AmountField, ConfirmButton, FieldError, OptionRow, Stepper, TextField } from "@/components/ui/form";
import { Badge, Button, CategoryTile } from "@/components/ui/primitives";
import { activeEnvelopes, formatRp } from "@/lib/money";
import { monogramOf } from "@/lib/setup";
import { actions, newId, type KantongView } from "@/lib/store";
import { subscriptionStatus } from "@/lib/subscriptions";

/** Subscription detail (pay, edit, delete) or the create/edit form. */
export function SubscriptionSheet({ view, id }: { view: KantongView; id?: string }) {
  const existing = id ? view.state.subscriptions.find((s) => s.id === id) : undefined;
  const [editing, setEditing] = useState(!existing);
  if (!existing || editing) return <SubscriptionForm view={view} id={existing?.id} />;
  return <SubscriptionDetail view={view} id={existing.id} onEdit={() => setEditing(true)} />;
}

function SubscriptionDetail({ view, id, onEdit }: { view: KantongView; id: string; onEdit: () => void }) {
  const { state, now } = view;
  const { closeSheet, showToast } = useUI();
  const sub = state.subscriptions.find((s) => s.id === id);
  if (!sub) return null;
  const env = state.envelopes.find((e) => e.id === sub.envelopeId);
  const status = subscriptionStatus(state, sub, now);

  const pay = () => {
    const undo = actions.paySubscription(sub, new Date().toISOString());
    closeSheet();
    showToast(`${sub.name} ditandai dibayar`, undo);
  };
  const remove = () => {
    const undo = actions.removeSubscription(sub.id);
    closeSheet();
    showToast("Langganan dihapus", undo);
  };

  return (
    <>
      <div className="mt-5 flex items-center gap-3">
        <CategoryTile monogram={sub.monogram} />
        <div className="min-w-0 flex-1 leading-tight">
          <b className="block truncate text-base font-bold">{sub.name}</b>
          <small className="text-[13px] font-medium text-ink-2">
            Setiap tanggal {sub.day}, dari amplop {env?.name ?? "yang dihapus"}
          </small>
        </div>
      </div>
      <div className="mt-5 flex items-end justify-between rounded-lg bg-surface-2 p-4">
        <div>
          <div className="text-[13px] font-semibold text-ink-2">Tagihan bulan ini</div>
          <div className="money mt-1.5 text-[30px]">
            <span className="rp">Rp</span>
            {sub.amount.toLocaleString("id-ID")}
          </div>
        </div>
        <Badge tone={status.tone} icon={status.paid ? Check : undefined}>
          {status.label}
        </Badge>
      </div>
      <div className="mt-5 grid gap-2.5">
        {!status.paid && <Button onClick={pay}>Tandai sudah dibayar</Button>}
        <Button variant="line" icon={Pencil} onClick={onEdit}>
          Ubah langganan
        </Button>
        <ConfirmButton icon={Trash2} label="Hapus langganan" confirmLabel="Ketuk lagi untuk menghapus" onConfirm={remove} />
      </div>
      {!status.paid && <p className="mt-3 text-center text-xs text-ink-3">Menandai dibayar akan mencatat {formatRp(sub.amount)} sebagai pengeluaran.</p>}
    </>
  );
}

function SubscriptionForm({ view, id }: { view: KantongView; id?: string }) {
  const { state } = view;
  const { closeSheet, showToast } = useUI();
  const existing = id ? state.subscriptions.find((s) => s.id === id) : undefined;
  const envs = activeEnvelopes(state).filter((e) => e.kind !== "tabungan");
  const defaultEnv = envs.find((e) => e.kind === "tetap") ?? envs[0];

  const [name, setName] = useState(existing?.name ?? "");
  const [amount, setAmount] = useState(existing?.amount ?? 0);
  const [day, setDay] = useState(existing?.day ?? 1);
  const [envId, setEnvId] = useState(existing?.envelopeId ?? defaultEnv?.id ?? "");
  const [error, setError] = useState("");

  const save = () => {
    if (!name.trim()) return setError("Nama langganan belum diisi.");
    if (!amount) return setError("Nominal tagihan belum diisi.");
    if (!envId) return setError("Buat amplop dulu untuk membayar tagihan ini.");
    const sub = { id: existing?.id ?? newId("sub"), name: name.trim(), amount, day, envelopeId: envId, monogram: monogramOf(name) };
    const undo = actions.saveSubscription(sub);
    closeSheet();
    showToast(existing ? "Langganan diperbarui" : `${sub.name} ditambahkan`, undo);
  };

  return (
    <>
      <TextField label="Nama" value={name} onChange={setName} placeholder="Misal: Spotify Premium" autoFocus={!existing} />
      <AmountField label="Tagihan per bulan" value={amount} onChange={setAmount} size="md" />
      <Stepper label="Tanggal tagihan" value={day} onChange={setDay} min={1} max={31} format={(v) => `Tanggal ${v}`} />
      <OptionRow label="Dibayar dari amplop" value={envId} onChange={setEnvId} options={envs.map((e) => ({ value: e.id, label: e.name }))} />
      <FieldError>{error}</FieldError>
      <Button onClick={save}>{existing ? "Simpan perubahan" : "Tambah langganan"}</Button>
    </>
  );
}
