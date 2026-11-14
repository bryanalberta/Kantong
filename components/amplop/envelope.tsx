"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { formatRp, formatShort } from "@/lib/money";
import type { Envelope as Env } from "@/lib/types";
import { CategoryIcon, Ico, colorVar } from "@/components/ui/icon";
import { Money, cx } from "@/components/ui/primitives";

const surface = (env: Env) => ({ "--c": colorVar(env.color) }) as CSSProperties;

function Tile({ env, size = 36 }: { env: Env; size?: number }) {
  return (
    <span className="grid flex-none place-items-center rounded-[11px] bg-white/16" style={{ width: size, height: size }}>
      <CategoryIcon name={env.icon} size={19} />
    </span>
  );
}

function Bar({ pct, className }: { pct: number; className?: string }) {
  return (
    <span className={cx("relative block h-[3px] overflow-hidden rounded-sm bg-white/24", className)}>
      <i className="absolute inset-y-0 left-0 rounded-sm bg-white transition-[width] duration-700 ease-(--ease)" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </span>
  );
}

/** `budget` is the effective budget this period (base + moves + extra income); defaults to the base budget. */
function describe(env: Env, left: number, budget = env.budget) {
  const pct = budget > 0 ? Math.round((left / budget) * 100) : 0;
  if (env.kind === "tabungan") return { sub: "Belum disetor ke target", amount: left, end: "aman", pct: Math.min(100, pct) };
  if (left < 0) return { sub: `dari ${formatShort(budget)}`, amount: left, end: "terlewati", pct: 0 };
  return { sub: env.kind === "tetap" ? "Tagihan rutin" : `dari ${formatShort(budget)}`, amount: left, end: `${pct}% tersisa`, pct };
}

/** One envelope in the home stack. Pass `href={null}` for a static preview (landing page). */
export function EnvelopeCard({ env, left, budget, bump, href }: { env: Env; left: number; budget?: number; bump?: number; href?: string | null }) {
  const d = describe(env, left, budget);
  const body = (
    <>
      <span className="relative flex items-center gap-3">
        <Tile env={env} />
        <span className="min-w-0 flex-1 leading-tight">
          <b className="block text-[15px] font-bold">{env.name}</b>
          <small className="text-xs font-medium opacity-80">{d.sub}</small>
        </span>
        <span className="text-right leading-tight">
          <b className="block text-base font-bold tracking-[-0.01em]">{formatRp(d.amount)}</b>
          <small className="text-xs font-medium opacity-80">{d.end}</small>
        </span>
      </span>
      <Bar pct={d.pct} className="mt-[11px]" />
    </>
  );
  const cls = "env-surface block h-[124px] rounded-lg px-4 py-3.5";
  const target = href === undefined ? `/amplop/${env.id}` : href;
  return (
    <motion.div
      key={bump ?? "still"}
      initial={false}
      animate={bump ? { y: [0, -10, 0] } : undefined}
      transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
      className="[&+&]:-mt-11"
    >
      {target ? (
        <Link href={target} className={cx(cls, "transition-transform duration-300 ease-(--ease) hover:-translate-y-1")} style={surface(env)}>
          {body}
        </Link>
      ) : (
        <div className={cls} style={surface(env)}>
          {body}
        </div>
      )}
    </motion.div>
  );
}

export function EnvelopeStack({ children }: { children: ReactNode }) {
  return <div className="relative">{children}</div>;
}

/** Large envelope on the detail screen. */
export function EnvelopeHero({ env, left, budget, periodLabel }: { env: Env; left: number; budget?: number; periodLabel: string }) {
  const d = describe(env, left, budget);
  return (
    <div className="env-surface rounded-lg px-5 pb-[22px] pt-5" style={surface(env)}>
      <span className="relative flex items-center gap-3">
        <Tile env={env} />
        <span className="leading-tight">
          <b className="block text-[15px] font-bold">Amplop {env.name}</b>
          <small className="text-xs font-medium opacity-80">{periodLabel}</small>
        </span>
      </span>
      <div className="relative mt-6 text-[13px] font-medium opacity-80">
        {env.kind === "tabungan" ? "Belum disetor ke target" : left < 0 ? "Melewati anggaran" : "Sisa di amplop"}
      </div>
      <Money value={d.amount} className="relative mt-1.5 text-[44px]" />
      <Bar pct={d.pct} className="mt-[18px]" />
      <div className="relative mt-2.5 flex justify-between text-[12.5px] font-medium opacity-80">
        <span>Anggaran {formatRp(budget ?? env.budget)}</span>
        <span>{env.kind === "tabungan" ? "Tidak dihitung ke jatah harian" : d.end}</span>
      </div>
    </div>
  );
}

/** Small selectable envelope for sheets. */
export function MiniEnvelope({ env, left, selected, onSelect }: { env: Env; left: number; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cx(
        "relative flex h-[68px] w-[100px] flex-none flex-col justify-between rounded-[15px] px-[11px] py-2.5 text-left text-white transition-shadow",
        selected && "shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--ink)]",
      )}
      style={{ ...surface(env), background: `var(--rosette) no-repeat right -50px top -50px / 120px 120px, var(--c)` }}
    >
      <CategoryIcon name={env.icon} size={17} />
      {selected && (
        <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-white" style={{ color: colorVar(env.color) }}>
          <Ico icon={Check} size={13} strokeWidth={2.6} />
        </span>
      )}
      <span className="leading-tight">
        <b className="block text-[13px] font-bold">{env.name}</b>
        <small className="tnum text-[11.5px] font-medium opacity-80">{formatShort(left)}</small>
      </span>
    </button>
  );
}
