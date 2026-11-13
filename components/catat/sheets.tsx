"use client";

import { CalendarDays, Delete, Moon, PencilLine, RotateCcw, Sun, SunMoon } from "lucide-react";
import { useState } from "react";
import { MiniEnvelope } from "@/components/amplop/envelope";
import { useUI } from "@/components/app/ui-provider";
import { CategoryIcon, Ico, colorVar } from "@/components/ui/icon";
import { Button, Chip, Money, Segmented, cx } from "@/components/ui/primitives";
import { Sheet, SubLabel } from "@/components/ui/sheet";
import { formatRp, formatShort, leftIn } from "@/lib/money";
import { actions, useKantong, type KantongView } from "@/lib/store";

/* =========================================================
   Catat pengeluaran
   ========================================================= */
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "del"] as const;

function QuickAdd({ view, initialEnvelope }: { view: KantongView; initialEnvelope?: string }) {
  const { closeSheet, showToast, bumpEnvelope, setFreshTx } = useUI();
  const spendable = view.state.envelopes.filter((e) => e.kind !== "tabungan");
  const [entry, setEntry] = useState("");
  const [note, setNote] = useState("");
  const [envId, setEnvId] = useState(initialEnvelope && spendable.some((e) => e.id === initialEnvelope) ? initialEnvelope : spendable[0]?.id);
  const [error, setError] = useState("");
  const amount = parseInt(entry || "0", 10);

  const press = (k: (typeof KEYS)[number]) => {
    setError("");
    if (k === "del") return setEntry((e) => e.slice(0, -1));
    setEntry((e) => (e.length >= 9 || (e === "" && k.startsWith("0")) ? e : e + k));
  };

  const save = () => {
    const env = spendable.find((e) => e.id === envId);
    if (!amount) return setError("Nominal belum diisi.");
    if (!env) return setError("Pilih amplop dulu.");
    const tx = actions.addTransaction({ envelopeId: env.id, amount, note: note.trim() || env.name, spentAt: new Date().toISOString() });
    closeSheet();
    bumpEnvelope(env.id);
    setFreshTx(tx.id);
    showToast(`Pengeluaran disimpan ke ${env.name}`, () => actions.removeTransaction(tx.id));
  };

  return (
    <>
      <Money value={amount} className={cx("mt-4 text-[50px]", !amount && "text-ink-3")} />
      <div className="mt-1.5 min-h-[18px] text-[13px] font-semibold text-merah" role="alert">{error}</div>
      <div className="mt-1.5 grid grid-cols-[1fr_auto] gap-2">
        <label className="flex h-[42px] items-center gap-2.5 rounded-md bg-surface-2 px-3.5 text-ink-3">
          <Ico icon={PencilLine} size={18} />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Tambah catatan"
            aria-label="Catatan"
            className="min-w-0 flex-1 bg-transparent text-[14.5px] font-medium text-ink outline-none placeholder:text-ink-3"
          />
        </label>
        <span className="flex h-[42px] items-center gap-2 rounded-md bg-surface-2 px-3 text-[13.5px] font-semibold">
          <Ico icon={CalendarDays} size={18} />
          Hari ini
        </span>
      </div>
      <SubLabel>Ambil dari amplop</SubLabel>
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-[3px]">
        {spendable.map((e) => (
          <MiniEnvelope key={e.id} env={e} left={leftIn(view.state, e, view.period)} selected={e.id === envId} onSelect={() => setEnvId(e.id)} />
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
      <Button variant="accent" onClick={save}>Simpan pengeluaran</Button>
    </>
  );
}

/* =========================================================
   Pindah dana
   ========================================================= */
function MoveFunds({ view, fromId }: { view: KantongView; fromId: string }) {
  const { closeSheet, showToast } = useUI();
  const from = view.state.envelopes.find((e) => e.id === fromId);
  const targets = view.state.envelopes.filter((e) => e.id !== fromId);
  const available = from ? Math.max(0, leftIn(view.state, from, view.period)) : 0;
  const [toId, setToId] = useState(targets.find((e) => e.id === "makan")?.id ?? targets[0]?.id);
  const [amount, setAmount] = useState(Math.min(50_000, available));
  if (!from) return null;
  const to = targets.find((e) => e.id === toId);
  const presets = [25_000, 50_000, 100_000];

  const move = () => {
    if (!to || !amount || amount > available) return;
    actions.moveFunds(from.id, to.id, amount);
    closeSheet();
    showToast(`${formatRp(amount)} dipindahkan ke ${to.name}`, () => actions.moveFunds(to.id, from.id, amount));
  };

  return (
    <>
      <div className="mt-3.5 flex items-center gap-3 rounded-md bg-surface-2 p-3">
        <span className="tile" style={{ "--c": colorVar(from.color) } as React.CSSProperties}>
          <CategoryIcon name={from.icon} />
        </span>
        <span className="leading-tight">
          <b className="block text-[14.5px] font-semibold">Dari {from.name}</b>
          <small className="tnum text-[12.5px] font-medium text-ink-2">Sisa {formatRp(available)}</small>
        </span>
      </div>
      <SubLabel>Ke amplop</SubLabel>
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-[3px]">
        {targets.map((e) => (
          <MiniEnvelope key={e.id} env={e} left={e.kind === "tabungan" ? e.budget : leftIn(view.state, e, view.period)} selected={e.id === toId} onSelect={() => setToId(e.id)} />
        ))}
      </div>
      <SubLabel>Nominal</SubLabel>
      <Money value={amount} className="text-[50px]" />
      <div className="mt-3.5 flex flex-wrap gap-2">
        {presets.map((v) => (
          <Chip key={v} pressed={amount === v} disabled={v > available} onClick={() => setAmount(v)}>
            {formatShort(v)}
          </Chip>
        ))}
        <Chip pressed={amount === available && !presets.includes(available)} disabled={!available} onClick={() => setAmount(available)}>
          Semua sisa
        </Chip>
      </div>
      <Button className="mt-5" disabled={!amount || !to} onClick={move}>
        {to ? `Pindahkan ${formatRp(amount)} ke ${to.name}` : "Pilih amplop tujuan"}
      </Button>
    </>
  );
}

/* =========================================================
   Profil & pengaturan
   ========================================================= */
type Theme = "light" | "dark" | "system";
function readTheme(): Theme {
  try {
    const t = localStorage.getItem("kantong:theme");
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

function Profile({ view }: { view: KantongView }) {
  const { closeSheet, showToast } = useUI();
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [confirming, setConfirming] = useState(false);

  const applyTheme = (t: Theme) => {
    setTheme(t);
    try {
      if (t === "system") localStorage.removeItem("kantong:theme");
      else localStorage.setItem("kantong:theme", t);
    } catch {}
    if (t === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
  };

  return (
    <>
      <div className="mt-4 flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-full bg-ink text-base font-bold text-bg">{view.state.profile.name[0]}</span>
        <span className="leading-tight">
          <b className="block text-base font-bold">{view.state.profile.name}</b>
          <small className="text-[13px] font-medium text-ink-2">Uang bulanan {formatRp(view.state.income)}, kiriman tiap tanggal {view.state.profile.payday}</small>
        </span>
      </div>
      <SubLabel>Tema</SubLabel>
      <Segmented<Theme>
        value={theme}
        onChange={applyTheme}
        options={[
          { value: "light", label: "Terang" },
          { value: "dark", label: "Gelap" },
          { value: "system", label: "Sistem" },
        ]}
      />
      <div className="-mt-3 mb-2 flex justify-center gap-6 text-ink-3" aria-hidden>
        <Ico icon={Sun} size={16} />
        <Ico icon={Moon} size={16} />
        <Ico icon={SunMoon} size={16} />
      </div>
      <SubLabel>Data contoh</SubLabel>
      <p className="text-[13.5px] leading-relaxed text-ink-2">
        Semua data tersimpan di perangkat ini. Atur ulang untuk membuat data contoh baru sesuai tanggal hari ini.
      </p>
      <Button
        variant={confirming ? "accent" : "line"}
        icon={RotateCcw}
        className="mt-3"
        onClick={() => {
          if (!confirming) return setConfirming(true);
          actions.resetDemo();
          closeSheet();
          showToast("Data contoh dibuat ulang");
        }}
      >
        {confirming ? "Ya, hapus dan buat ulang" : "Atur ulang data contoh"}
      </Button>
    </>
  );
}

/* =========================================================
   Host
   ========================================================= */
export function Sheets() {
  const view = useKantong();
  const { sheet, closeSheet } = useUI();
  // Keep the last sheet's content mounted while it animates out; remount on every open.
  const [shown, setShown] = useState<{ s: NonNullable<typeof sheet>; n: number } | null>(null);
  if (sheet && sheet !== shown?.s) setShown({ s: sheet, n: (shown?.n ?? 0) + 1 });
  const s = shown?.s;
  const title = s?.type === "catat" ? "Catat pengeluaran" : s?.type === "pindah" ? "Pindah dana" : "Profil";
  return (
    <Sheet open={!!sheet && !!view} title={title} onClose={closeSheet}>
      <div key={shown?.n}>
        {view && s?.type === "catat" && <QuickAdd view={view} initialEnvelope={s.envelopeId} />}
        {view && s?.type === "pindah" && <MoveFunds view={view} fromId={s.fromId} />}
        {view && s?.type === "profil" && <Profile view={view} />}
      </div>
    </Sheet>
  );
}
