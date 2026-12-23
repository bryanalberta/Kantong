"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { Ico } from "./icon";

/** Floating bottom sheet: inset 8px, radius 40, grab handle, title + close. */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDivElement>(null);

  // Move focus into the sheet when it opens and back to where it was when it closes.
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    if (!dialog.current?.contains(before)) dialog.current?.focus({ preventScroll: true });
    return () => {
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !dialog.current) return;
      const items = [...dialog.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input, select, textarea")];
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === dialog.current)) last?.focus();
      else if (!e.shiftKey && (at === last || !dialog.current.contains(at))) first?.focus();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="pointer-events-none fixed inset-0 z-30">
          <div className="relative mx-auto h-full max-w-[440px]">
            <motion.div
              className="pointer-events-auto absolute inset-0 bg-[rgb(8_10_16/0.45)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={onClose}
            />
            <motion.div
              ref={dialog}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label={title}
              className="pointer-events-auto absolute inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+8px)] max-h-[calc(100dvh-24px)] overflow-y-auto overscroll-contain rounded-[40px] outline-none bg-surface px-5 pb-[22px] pt-2.5 shadow-[0_-10px_40px_-20px_rgb(0_0_0/0.4)] no-scrollbar"
              initial={{ y: "110%" }}
              animate={{ y: 0 }}
              exit={{ y: "110%" }}
              transition={{ type: "spring", stiffness: 420, damping: 40 }}
            >
              <div className="mx-auto mb-3 h-[5px] w-[38px] rounded-full bg-line" />
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold tracking-[-0.02em]">{title}</h3>
                <button type="button" aria-label="Tutup" onClick={onClose} className="grid size-9 place-items-center rounded-xl bg-surface-2">
                  <Ico icon={X} size={18} />
                </button>
              </div>
              {children}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function SubLabel({ children }: { children: ReactNode }) {
  return <div className="mb-2 mt-4 text-[13px] font-semibold text-ink-2">{children}</div>;
}
