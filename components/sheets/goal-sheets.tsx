"use client";

import { Pencil, PiggyBank, Trash2 } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { useUI } from "@/components/app/ui-provider";
import { AmountField, ColorPicker, ConfirmButton, FieldError, IconPicker, OptionRow, Stepper, TextField } from "@/components/ui/form";
import { CategoryIcon, colorVar } from "@/components/ui/icon";
import { Button, Chip, Empty } from "@/components/ui/primitives";
import { monthYear } from "@/lib/format";
import { formatChip, formatRp, formatShort, leftIn, monthsUntil, savingsEnvelope } from "@/lib/money";
import { COLOR_CHOICES } from "@/lib/setup";
import { actions, newId, type KantongView } from "@/lib/store";
import type { ColorKey, Goal, IconKey } from "@/lib/types";

const GOAL_ICONS: IconKey[] = ["laptop", "plane", "shield", "phone", "house", "gift", "game", "shirt"];

const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const monthsFromNow = (now: Date, n: number) => ym(new Date(now.getFullYear(), now.getMonth() + n, 1));

/** Monthly amount needed to reach the goal by its deadline, rounded up to Rp10.000. */
export function perMonth(goal: Goal, now: Date) {
  return Math.ceil(Math.max(0, goal.target - goal.saved) / monthsUntil(now, goal.deadline) / 10_000) * 10_000;
}

/* =========================================================
   Target: detail or form
   ========================================================= */
export function GoalSheet({ view, id }: { view: KantongView; id?: string }) {
  const goal = id ? view.state.goals.find((g) => g.id === id) : undefined;
  const [editing, setEditing] = useState(!goal);
  if (!goal || editing) return <GoalForm view={view} goal={goal} />;
  return <GoalDetail view={view} goal={goal} onEdit={() => setEditing(true)} />;
}

function GoalDetail({ view, goal, onEdit }: { view: KantongView; goal: Goal; onEdit: () => void }) {
  const { openSheet, closeSheet, showToast } = useUI();
  const pct = Math.min(100, Math.round((goal.saved / goal.target) * 100));
  const done = goal.saved >= goal.target;

  const remove = () => {
    const undo = actions.removeGoal(goal.id);
    closeSheet();
    showToast(goal.saved > 0 ? `Target dihapus, ${formatRp(goal.saved)} kembali ke Tabungan` : "Target dihapus", undo);
  };

  return (
    <div style={{ "--c": colorVar(goal.color) } as CSSProperties}>
      <div className="mt-5 flex items-center gap-3">
        <span className="tile">
          <CategoryIcon name={goal.icon} />
        </span>
        <div className="leading-tight">
          <b className="block text-base font-bold">{goal.name}</b>
          <small className="text-[13px] font-medium text-ink-2">Target {monthYear(goal.deadline)}</small>
        </div>
      </div>
      <div className="mt-5 rounded-lg bg-surface-2 p-4">
        <div className="flex items-end justify-between">
          <div className="money text-[30px]">
            <span className="rp">Rp</span>
            {goal.saved.toLocaleString("id-ID")}
          </div>
          <span className="tnum text-[15px] font-extrabold">{pct}%</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded bg-surface">
          <i className="block h-full rounded" style={{ width: `${pct}%`, background: "var(--c)" }} />
        </div>
        <div className="mt-2.5 flex justify-between text-[12.5px] font-medium text-ink-2">
          <span>dari {formatRp(goal.target)}</span>
          <span>{done ? "Target tercapai" : `${formatShort(perMonth(goal, view.now))} per bulan`}</span>
        </div>
      </div>
      <div className="mt-5 grid gap-2.5">
        {!done && (
          <Button icon={PiggyBank} onClick={() => openSheet({ type: "setor", goalId: goal.id })}>
            Setor ke target
          </Button>
        )}
        <Button variant="line" icon={Pencil} onClick={onEdit}>
          Ubah target
        </Button>
        <ConfirmButton icon={Trash2} label="Hapus target" confirmLabel="Ketuk lagi untuk menghapus" onConfirm={remove} />
      </div>
    </div>
  );
}

function GoalForm({ view, goal }: { view: KantongView; goal?: Goal }) {
  const { now } = view;
  const { closeSheet, showToast } = useUI();
  const [name, setName] = useState(goal?.name ?? "");
  const [target, setTarget] = useState(goal?.target ?? 0);
  const [saved, setSaved] = useState(goal?.saved ?? 0);
  const [months, setMonths] = useState(goal ? monthsUntil(now, goal.deadline) : 6);
  const [color, setColor] = useState<ColorKey>(goal?.color ?? "biru");
  const [icon, setIcon] = useState<IconKey>(goal?.icon ?? "laptop");
  const [error, setError] = useState("");

  const save = () => {
    if (!name.trim()) return setError("Nama target belum diisi.");
    if (!target) return setError("Nominal target belum diisi.");
    const next: Goal = { id: goal?.id ?? newId("goal"), name: name.trim(), target, saved, deadline: monthsFromNow(now, months), color, icon };
    const undo = actions.saveGoal(next);
    closeSheet();
    showToast(goal ? "Target diperbarui" : `Target ${next.name} dibuat`, undo);
  };

  return (
    <>
      <TextField label="Nama target" value={name} onChange={setName} placeholder="Misal: Laptop baru" autoFocus={!goal} />
      <AmountField label="Nominal target" value={target} onChange={setTarget} size="md" />
      {!goal && <AmountField label="Sudah terkumpul" value={saved} onChange={setSaved} size="md" aside="Boleh dikosongkan" />}
      <Stepper label="Ingin tercapai" value={months} onChange={setMonths} min={1} max={60} format={(v) => monthYear(monthsFromNow(now, v))} />
      <ColorPicker value={color} onChange={setColor} choices={COLOR_CHOICES} />
      <IconPicker value={icon} onChange={setIcon} color={color} choices={GOAL_ICONS} />
      <FieldError>{error}</FieldError>
      <Button onClick={save}>{goal ? "Simpan perubahan" : "Buat target"}</Button>
    </>
  );
}

/* =========================================================
   Setor: move this period's savings into a goal
   ========================================================= */
export function DepositSheet({ view, goalId }: { view: KantongView; goalId?: string }) {
  const { state, period } = view;
  const { closeSheet, showToast } = useUI();
  const savings = savingsEnvelope(state);
  const open = state.goals.filter((g) => g.saved < g.target);
  const available = savings ? Math.max(0, leftIn(state, savings, period)) : 0;
  const [goal, setGoal] = useState(open.find((g) => g.id === goalId)?.id ?? open[0]?.id ?? "");
  const [amount, setAmount] = useState(Math.min(available, 100_000));
  const [error, setError] = useState("");
  const selected = open.find((g) => g.id === goal);

  if (!savings) return <Empty>Buat amplop Tabungan dulu untuk menyetor ke target.</Empty>;
  if (!open.length) return <Empty>Semua target sudah tercapai. Buat target baru untuk mulai menabung lagi.</Empty>;

  const deposit = () => {
    if (!selected) return setError("Pilih target dulu.");
    if (!amount) return setError("Nominal belum diisi.");
    if (amount > available) return setError(`Tabungan bulan ini tinggal ${formatRp(available)}.`);
    const undo = actions.depositToGoal(selected.id, amount);
    closeSheet();
    showToast(`${formatRp(amount)} disetor ke ${selected.name}`, undo);
  };

  return (
    <>
      <div className="mt-4 rounded-md bg-surface-2 p-3 text-[13.5px] font-medium text-ink-2">
        Tabungan bulan ini yang belum disetor: <b className="tnum font-bold text-ink">{formatRp(available)}</b>
      </div>
      <OptionRow label="Ke target" value={goal} onChange={setGoal} options={open.map((g) => ({ value: g.id, label: g.name }))} />
      <AmountField label="Nominal" value={amount} onChange={(v) => {
          setAmount(v);
          setError("");
        }} />
      <div className="mt-3 flex flex-wrap gap-2">
        {[50_000, 100_000, 250_000].map((v) => (
          <Chip key={v} pressed={amount === v} disabled={v > available} onClick={() => setAmount(v)}>
            {formatChip(v)}
          </Chip>
        ))}
        <Chip pressed={amount === available && available > 0} disabled={!available} onClick={() => setAmount(available)}>
          Semua
        </Chip>
      </div>
      <FieldError>{error}</FieldError>
      <Button onClick={deposit} disabled={!available}>
        {available ? `Setor ${formatRp(amount)}${selected ? ` ke ${selected.name}` : ""}` : "Tabungan bulan ini sudah habis disetor"}
      </Button>
    </>
  );
}
