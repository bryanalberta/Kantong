"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

export type SheetState =
  | { type: "catat"; envelopeId?: string; mode?: "keluar" | "masuk" }
  | { type: "transaksi"; id: string }
  | { type: "pemasukan"; id: string }
  | { type: "pindah"; fromId: string }
  | { type: "amplop"; id?: string }
  | { type: "langganan"; id?: string }
  | { type: "target"; id?: string }
  | { type: "setor"; goalId?: string }
  | { type: "profil" }
  | { type: "pengingat" }
  | { type: "sinkron" }
  | null;

export interface ToastState {
  key: number;
  message: string;
  undo?: () => void;
}

interface UI {
  sheet: SheetState;
  openSheet: (s: Exclude<SheetState, null>) => void;
  closeSheet: () => void;
  toast: ToastState | null;
  showToast: (message: string, undo?: () => void) => void;
  hideToast: () => void;
  /** Envelope that should do its "bump" after a save, with a key to retrigger it. */
  bump: { id: string; key: number } | null;
  bumpEnvelope: (id: string) => void;
  /** Transaction that should flash once in lists. */
  freshTx: string | null;
  setFreshTx: (id: string | null) => void;
}

const Ctx = createContext<UI | null>(null);

export function UIProvider({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<SheetState>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [bump, setBump] = useState<UI["bump"]>(null);
  const [freshTx, setFreshTx] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);

  const hideToast = useCallback(() => setToast(null), []);
  const showToast = useCallback((message: string, undo?: () => void) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ key: ++counter.current, message, undo });
    timer.current = setTimeout(() => setToast(null), 5000);
  }, []);
  const openSheet = useCallback((s: Exclude<SheetState, null>) => {
    setToast(null);
    setSheet(s);
  }, []);
  const closeSheet = useCallback(() => setSheet(null), []);
  const bumpEnvelope = useCallback((id: string) => setBump({ id, key: ++counter.current }), []);

  const value = useMemo(
    () => ({ sheet, openSheet, closeSheet, toast, showToast, hideToast, bump, bumpEnvelope, freshTx, setFreshTx }),
    [sheet, openSheet, closeSheet, toast, showToast, hideToast, bump, bumpEnvelope, freshTx],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUI(): UI {
  const v = useContext(Ctx);
  if (!v) throw new Error("useUI must be used inside <UIProvider>");
  return v;
}
