"use client";

import { ChartColumn, House, Plus, ReceiptText, Target, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ico } from "@/components/ui/icon";
import { cx } from "@/components/ui/primitives";
import { useUI } from "./ui-provider";

const TABS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/beranda", label: "Beranda", icon: House },
  { href: "/riwayat", label: "Riwayat", icon: ReceiptText },
  { href: "/target", label: "Target", icon: Target },
  { href: "/laporan", label: "Laporan", icon: ChartColumn },
];

/** Floating tab bar (4 tabs) + separate red "catat" button. Hidden on pushed screens. */
export function FloatingNav() {
  const pathname = usePathname();
  const { openSheet } = useUI();
  const hidden = pathname.startsWith("/amplop") || pathname.startsWith("/wrapped");

  return (
    <motion.nav
      aria-label="Navigasi utama"
      initial={false}
      animate={{ y: hidden ? 140 : 0, opacity: hidden ? 0 : 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 36 }}
      className={cx(
        "fixed bottom-[calc(env(safe-area-inset-bottom)+18px)] left-1/2 z-20 flex w-[min(440px,100%)] -translate-x-1/2 gap-2 px-3.5",
        hidden && "pointer-events-none",
      )}
    >
      <div className="flex h-16 min-w-0 flex-1 items-center justify-between rounded-3xl bg-nav px-2 shadow-[0_18px_36px_-16px_rgb(15_20_32/0.55)]">
        {TABS.map((t) => {
          const active = pathname.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={cx("relative flex h-12 min-w-11 items-center gap-1.5 rounded-[17px] px-3 transition-colors", active ? "text-white" : "text-nav-ink hover:text-white")}
            >
              {active && (
                <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-[17px] bg-white/10" transition={{ type: "spring", stiffness: 420, damping: 36 }} />
              )}
              <Ico icon={t.icon} size={22} className="relative" />
              <span className={cx("relative overflow-hidden whitespace-nowrap text-[13px] font-bold transition-[max-width] duration-300 ease-(--ease)", active ? "max-w-24" : "max-w-0")}>
                {t.label}
              </span>
            </Link>
          );
        })}
      </div>
      <button
        type="button"
        aria-label="Catat pengeluaran"
        onClick={() => openSheet({ type: "catat" })}
        className="grid size-16 flex-none place-items-center rounded-3xl max-[380px]:w-[58px] bg-merah text-white shadow-[0_18px_30px_-14px_var(--merah)] transition-transform active:scale-95"
      >
        <Ico icon={Plus} size={26} strokeWidth={2.1} />
      </button>
    </motion.nav>
  );
}
