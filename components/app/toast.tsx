"use client";

import { CircleCheck, Undo2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { Ico } from "@/components/ui/icon";
import { useUI } from "./ui-provider";

export function Toast() {
  const { toast, hideToast } = useUI();
  const pathname = usePathname();
  const lifted = pathname.startsWith("/amplop");
  return (
    <div className="pointer-events-none fixed inset-x-0 z-25 mx-auto max-w-[440px] px-3.5" style={{ bottom: lifted ? "calc(env(safe-area-inset-bottom) + 24px)" : "calc(env(safe-area-inset-bottom) + 96px)" }}>
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.key}
            role="status"
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
            className="pointer-events-auto flex items-center gap-2.5 rounded-[18px] bg-ink py-3 pl-4 pr-3 text-sm font-semibold text-bg"
          >
            <Ico icon={CircleCheck} size={18} className="text-[#4fbf8b]" />
            <span className="flex-1">{toast.message}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  toast.undo?.();
                  hideToast();
                }}
                className="flex h-[34px] items-center gap-1.5 rounded-[10px] bg-bg/14 px-3 text-[13.5px] font-bold"
              >
                <Ico icon={Undo2} size={16} />
                Urungkan
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
