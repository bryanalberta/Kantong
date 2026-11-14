"use client";

import { ChevronLeft as ChevronLeftIcon, ChevronRight as ChevronRightIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { formatDigits } from "@/lib/money";
import type { ColorKey, IconKey } from "@/lib/types";
import { CategoryIcon, Ico, colorVar } from "./icon";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export { cx };

/* ---------- Layout ---------- */
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main className={cx("px-5 pb-36 pt-[calc(env(safe-area-inset-top)+20px)]", className)}>{children}</main>
  );
}

export function AppBar({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <header className="mb-5 flex min-h-11 items-center justify-between gap-3">
      <h1 className="text-[28px] font-extrabold tracking-[-0.035em]">{title}</h1>
      {actions && <div className="flex gap-1.5">{actions}</div>}
    </header>
  );
}

export function PushBar({ title, onBack, actions }: { title: string; onBack: () => void; actions?: ReactNode }) {
  return (
    <header className="mb-5 grid min-h-11 grid-cols-[42px_1fr_42px] items-center gap-3">
      <IconButton label="Kembali" icon={ChevronLeftIcon} onClick={onBack} />
      <span className="text-center text-[17px] font-bold tracking-[-0.01em]">{title}</span>
      {actions ?? <span />}
    </header>
  );
}

/** Previous/next period buttons for an AppBar. */
export function PeriodNav({ offset, min, onChange }: { offset: number; min: number; onChange: (o: number) => void }) {
  return (
    <>
      <IconButton label="Periode sebelumnya" icon={ChevronLeftIcon} disabled={offset <= min} onClick={() => onChange(offset - 1)} />
      <IconButton label="Periode berikutnya" icon={ChevronRightIcon} disabled={offset >= 0} onClick={() => onChange(offset + 1)} />
    </>
  );
}

export function SectionHeader({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="mb-3 mt-8 flex items-center justify-between">
      <h2 className="text-[17px] font-bold tracking-[-0.015em]">{title}</h2>
      {aside && <span className="text-[13px] font-semibold text-ink-2">{aside}</span>}
    </div>
  );
}

/* ---------- Buttons ---------- */
type IconButtonProps = { label: string; icon: LucideIcon; dot?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>;
export function IconButton({ label, icon, dot, className, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cx(
        "relative grid size-[42px] flex-none place-items-center rounded-md border border-line bg-surface text-ink shadow-soft transition-colors hover:border-ink-3 disabled:opacity-40",
        className,
      )}
      {...rest}
    >
      <Ico icon={icon} size={18} />
      {dot && <span className="absolute right-[11px] top-[10px] size-[7px] rounded-full bg-merah ring-2 ring-surface" />}
    </button>
  );
}

const BUTTON = {
  accent: "bg-merah text-white",
  ink: "bg-ink text-bg",
  line: "border border-line bg-surface text-ink",
  dashed: "border-[1.5px] border-dashed border-line text-ink-2",
} as const;

export function Button({
  variant = "ink",
  icon,
  children,
  className,
  ...rest
}: { variant?: keyof typeof BUTTON; icon?: LucideIcon; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cx(
        "flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl text-[15px] font-bold transition-transform active:scale-[0.98] disabled:opacity-50",
        BUTTON[variant],
        className,
      )}
      {...rest}
    >
      {icon && <Ico icon={icon} size={18} />}
      {children}
    </button>
  );
}

/* ---------- Surfaces ---------- */
export function Card({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={cx("overflow-hidden rounded-lg border border-line bg-surface shadow-soft", className)} style={style}>
      {children}
    </div>
  );
}

export function SummaryCard({ label, amount, children, className }: { label: string; amount: number; children?: ReactNode; className?: string }) {
  return (
    <Card className={cx("px-[18px] pb-4 pt-[18px]", className)}>
      <div className="text-[13px] font-semibold text-ink-2">{label}</div>
      <Money value={amount} className="mt-2 text-[34px]" />
      {children}
    </Card>
  );
}

/** Category tile: amplop colour at 13% behind a full-colour icon. */
export function CategoryTile({ icon, color, monogram }: { icon?: IconKey; color?: ColorKey; monogram?: string }) {
  if (monogram) {
    return <span className="grid size-10 flex-none place-items-center rounded-xl bg-surface-2 text-[15px] font-extrabold text-ink">{monogram}</span>;
  }
  return (
    <span className="tile" style={{ "--c": color ? colorVar(color) : undefined } as CSSProperties}>
      {icon && <CategoryIcon name={icon} />}
    </span>
  );
}

type RowProps = {
  lead: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  end?: ReactNode;
  endSub?: ReactNode;
  href?: string;
  onClick?: () => void;
  highlight?: boolean;
};
/** One list row; always used inside a Card. */
export function ListRow({ lead, title, subtitle, end, endSub, href, onClick, highlight }: RowProps) {
  const body = (
    <>
      {lead}
      <span className="min-w-0 flex-1 leading-[1.3]">
        <b className="block truncate text-[14.5px] font-semibold">{title}</b>
        {subtitle && <small className="text-[12.5px] font-medium text-ink-2">{subtitle}</small>}
      </span>
      {(end || endSub) && (
        <span className="text-right leading-[1.3]">
          {end && <b className="tnum block text-[14.5px] font-bold">{end}</b>}
          {endSub && <small className="text-xs font-medium text-ink-3">{endSub}</small>}
        </span>
      )}
    </>
  );
  const cls = cx(
    "flex w-full items-center gap-3 px-4 py-[13px] text-left [&+&]:border-t [&+&]:border-line transition-colors",
    highlight && "animate-[rowin_1.2s_var(--ease)]",
    (href || onClick) && "hover:bg-surface-2/60",
  );
  if (href) return <Link href={href} className={cls}>{body}</Link>;
  if (onClick) return <button type="button" className={cls} onClick={onClick}>{body}</button>;
  return <div className={cls}>{body}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-4 py-6 text-center text-sm text-ink-2">{children}</div>;
}

/* ---------- Inputs ---------- */
export function Chip({
  pressed,
  color,
  children,
  ...rest
}: { pressed?: boolean; color?: ColorKey; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cx(
        "inline-flex h-9 flex-none items-center gap-2 rounded-md border px-3.5 text-[13.5px] font-semibold transition-colors disabled:opacity-40",
        pressed ? "border-ink bg-ink text-bg" : "border-line bg-surface text-ink hover:border-ink-3",
      )}
      {...rest}
    >
      {color && <i className="size-2 rounded-[3px]" style={{ background: colorVar(color) }} />}
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" className="mb-[22px] grid rounded-md bg-surface-2 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "h-[38px] rounded-[11px] text-sm font-semibold transition-all",
            value === o.value ? "bg-surface text-ink shadow-float" : "text-ink-2",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Badge({ tone = "neutral", icon, children }: { tone?: "neutral" | "soon" | "ok"; icon?: LucideIcon; children: ReactNode }) {
  const tones = {
    neutral: "bg-surface-2 text-ink-2",
    soon: "bg-merah/12 text-merah",
    ok: "bg-hijau/12 text-hijau",
  };
  return (
    <span className={cx("inline-flex h-6 items-center gap-1 rounded-sm px-2 text-xs font-bold", tones[tone])}>
      {icon && <Ico icon={icon} size={13} strokeWidth={2.4} />}
      {children}
    </span>
  );
}

export function Trend({ tone, icon, children }: { tone: "good" | "bad"; icon: LucideIcon; children: ReactNode }) {
  return (
    <div
      className={cx(
        "mt-3 inline-flex h-7 items-center gap-1.5 rounded-[9px] px-2.5 text-[12.5px] font-bold",
        tone === "good" ? "bg-hijau/12 text-hijau" : "bg-merah/12 text-merah",
      )}
    >
      <Ico icon={icon} size={15} strokeWidth={2.2} />
      {children}
    </div>
  );
}

/* ---------- Money ---------- */
export function Money({ value, className, style }: { value: number; className?: string; style?: CSSProperties }) {
  return (
    <div className={cx("money", className)} style={style}>
      <span className="rp">{value < 0 ? "−" : ""}Rp</span>
      {formatDigits(value)}
    </div>
  );
}
