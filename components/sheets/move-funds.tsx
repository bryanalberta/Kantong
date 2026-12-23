"use client";

import { useState } from "react";
import { MiniEnvelope } from "@/components/amplop/envelope";
import { useUI } from "@/components/app/ui-provider";
import { AmountField, FieldError, FieldLabel } from "@/components/ui/form";
import { Button, CategoryTile, Chip } from "@/components/ui/primitives";
import { activeEnvelopes, formatChip, formatRp, leftIn } from "@/lib/money";
import { actions, type KantongView } from "@/lib/store";

export function MoveFunds({ view, fromId }: { view: KantongView; fromId: string }) {
  const { state, period } = view;
  const { closeSheet, showToast } = useUI();
  const from = state.envelopes.find((e) => e.id === fromId);
  const targets = activeEnvelopes(state).filter((e) => e.id !== fromId);
  const available = from ? Math.max(0, leftIn(state, from, period)) : 0;
  const [toId, setToId] = useState(targets.find((e) => e.id === "makan")?.id ?? targets[0]?.id);
  const [amount, setAmount] = useState(Math.min(50_000, available));
  if (!from) return null;
  const to = targets.find((e) => e.id === toId);
  const presets = [25_000, 50_000, 100_000];

  const move = () => {
    if (!to || !amount || amount > available) return;
    const undo = actions.moveFunds(from.id, to.id, amount, { from: from.name, to: to.name });
    closeSheet();
    showToast(`${formatRp(amount)} dipindahkan ke ${to.name}`, undo);
  };

  return (
    <>
      <div className="mt-4 flex items-center gap-3 rounded-md bg-surface-2 p-3">
        <CategoryTile icon={from.icon} color={from.color} />
        <span className="leading-tight">
          <b className="block text-[14.5px] font-semibold">Dari {from.name}</b>
          <small className="tnum text-[12.5px] font-medium text-ink-2">Sisa {formatRp(available)}</small>
        </span>
      </div>
      <FieldLabel>Ke amplop</FieldLabel>
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-[3px]">
        {targets.map((e) => (
          <MiniEnvelope key={e.id} env={e} left={leftIn(state, e, period)} selected={e.id === toId} onSelect={() => setToId(e.id)} />
        ))}
      </div>
      <AmountField label="Nominal" value={amount} onChange={setAmount} />
      <div className="mt-3.5 flex flex-wrap gap-2">
        {presets.map((v) => (
          <Chip key={v} pressed={amount === v} disabled={v > available} onClick={() => setAmount(v)}>
            {formatChip(v)}
          </Chip>
        ))}
        <Chip pressed={amount === available && !presets.includes(available)} disabled={!available} onClick={() => setAmount(available)}>
          Semua sisa
        </Chip>
      </div>
      <FieldError>{amount > available && available > 0 ? `${from.name} tinggal ${formatRp(available)}.` : null}</FieldError>
      <Button disabled={!amount || !to || amount > available} onClick={move}>
        {available === 0 ? "Amplop ini sudah kosong" : to ? `Pindahkan ${formatRp(amount)} ke ${to.name}` : "Pilih amplop tujuan"}
      </Button>
    </>
  );
}
