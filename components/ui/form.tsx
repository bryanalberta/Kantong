"use client";

import { Check, Minus, Plus, type LucideIcon } from "lucide-react";
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { formatDigits } from "@/lib/money";
import type { ColorKey, IconKey } from "@/lib/types";
import { CategoryIcon, Ico, colorVar } from "./icon";
import { Button, cx } from "./primitives";

/* Every form control in Kantong comes from this file, so sheets and onboarding look identical. */

export function FieldLabel({ children, htmlFor, aside }: { children: ReactNode; htmlFor?: string; aside?: ReactNode }) {
  return (
    <div className="mb-2 mt-[18px] flex items-baseline justify-between">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink-2">
        {children}
      </label>
      {aside && <span className="text-xs font-medium text-ink-3">{aside}</span>}
    </div>
  );
}

export function FieldError({ children }: { children?: ReactNode }) {
  return (
    <div role="alert" className="mb-2 mt-2 min-h-[18px] text-[13px] font-semibold leading-normal text-merah">
      {children}
    </div>
  );
}

const fieldBox = "flex h-12 items-center gap-2.5 rounded-md bg-surface-2 px-3.5 text-ink-3 ring-ink-3/50 focus-within:ring-1";

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  icon,
  maxLength = 40,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  icon?: LucideIcon;
  maxLength?: number;
  autoFocus?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className={fieldBox}>
        {icon && <Ico icon={icon} size={18} />}
        <input
          id={id}
          value={value}
          maxLength={maxLength}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold text-ink outline-none focus-visible:outline-none placeholder:font-medium placeholder:text-ink-3"
        />
      </div>
    </div>
  );
}

/** Large rupiah input using the phone's numeric keypad. Value is an integer. */
export function AmountField({
  label,
  value,
  onChange,
  aside,
  autoFocus,
  size = "lg",
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  aside?: ReactNode;
  autoFocus?: boolean;
  size?: "lg" | "md";
}) {
  const id = useId();
  return (
    <div>
      <FieldLabel htmlFor={id} aside={aside}>
        {label}
      </FieldLabel>
      <label
        htmlFor={id}
        className={cx(
          "money flex cursor-text items-start rounded-md bg-surface-2 px-3.5 ring-ink-3/50 focus-within:ring-1",
          size === "lg" ? "py-3 text-[40px]" : "py-2.5 text-[28px]",
          !value && "text-ink-3",
        )}
      >
        <span className="rp">Rp</span>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          autoFocus={autoFocus}
          value={value ? formatDigits(value) : ""}
          placeholder="0"
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
            onChange(digits ? parseInt(digits, 10) : 0);
          }}
          className="w-full min-w-0 bg-transparent font-[inherit] tracking-[inherit] text-ink outline-none focus-visible:outline-none placeholder:text-ink-3"
        />
      </label>
    </div>
  );
}

/** Minus/plus stepper. The value in the middle is a native select, so far-away values take one pick instead of many taps. */
export function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  format = (v) => String(v),
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  format?: (v: number) => string;
}) {
  const id = useId();
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex h-12 items-center justify-between rounded-md bg-surface-2 px-1.5">
        <button type="button" aria-label="Kurangi" disabled={value <= min} onClick={() => onChange(value - 1)} className="grid size-9 place-items-center rounded-[11px] bg-surface shadow-soft disabled:opacity-40">
          <Ico icon={Minus} size={18} />
        </button>
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="tnum h-9 min-w-0 flex-1 cursor-pointer appearance-none rounded-[11px] bg-transparent text-center text-[15px] font-bold [text-align-last:center]"
        >
          {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((v) => (
            <option key={v} value={v} className="bg-surface text-ink">
              {format(v)}
            </option>
          ))}
        </select>
        <button type="button" aria-label="Tambah" disabled={value >= max} onClick={() => onChange(value + 1)} className="grid size-9 place-items-center rounded-[11px] bg-surface shadow-soft disabled:opacity-40">
          <Ico icon={Plus} size={18} />
        </button>
      </div>
    </div>
  );
}

export function ColorPicker({ value, onChange, choices }: { value: ColorKey; onChange: (c: ColorKey) => void; choices: ColorKey[] }) {
  return (
    <div>
      <FieldLabel>Warna</FieldLabel>
      <div role="radiogroup" aria-label="Warna" className="grid grid-cols-6 gap-2">
        {choices.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={value === c}
            aria-label={c}
            onClick={() => onChange(c)}
            className={cx("grid h-11 place-items-center rounded-xl text-white transition-shadow", value === c && "shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--ink)]")}
            style={{ background: colorVar(c) }}
          >
            {value === c && <Ico icon={Check} size={18} strokeWidth={2.4} />}
          </button>
        ))}
      </div>
    </div>
  );
}

export function IconPicker({ value, onChange, color, choices }: { value: IconKey; onChange: (i: IconKey) => void; color: ColorKey; choices: IconKey[] }) {
  return (
    <div>
      <FieldLabel>Ikon</FieldLabel>
      <div role="radiogroup" aria-label="Ikon" className="grid grid-cols-8 gap-1.5">
        {choices.map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i}
            aria-label={i}
            onClick={() => onChange(i)}
            className={cx("tile aspect-square h-auto w-full transition-shadow", value === i ? "shadow-[0_0_0_2px_var(--ink)]" : "bg-surface-2 text-ink-2")}
            style={{ "--c": colorVar(color) } as CSSProperties}
          >
            <CategoryIcon name={i} size={18} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Two-step destructive action: first tap asks, second tap does it. */
export function ConfirmButton({ label, confirmLabel, icon, onConfirm }: { label: string; confirmLabel: string; icon?: LucideIcon; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  return (
    <Button variant={asking ? "accent" : "line"} icon={icon} onClick={() => (asking ? onConfirm() : setAsking(true))} onBlur={() => setAsking(false)}>
      {asking ? confirmLabel : label}
    </Button>
  );
}

/** Horizontal list of options, one selected. */
export function OptionRow<T extends string | number>({
  label,
  value,
  onChange,
  options,
}: {
  label?: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div>
      {label && <FieldLabel>{label}</FieldLabel>}
      <div role="radiogroup" aria-label={label} className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-0.5">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={cx(
              "h-9 flex-none rounded-md border px-3.5 text-[13.5px] font-semibold transition-colors",
              value === o.value ? "border-ink bg-ink text-bg" : "border-line bg-surface text-ink hover:border-ink-3",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** On/off switch with a label and optional description. */
export function Switch({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description?: ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="leading-[1.35]">
        <label htmlFor={id} className="block text-[14.5px] font-semibold">
          {label}
        </label>
        {description && <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx("relative h-[30px] w-[50px] flex-none rounded-full transition-colors disabled:opacity-40", checked ? "bg-hijau" : "bg-line")}
      >
        <span className={cx("absolute top-[3px] size-6 rounded-full bg-white shadow-soft transition-transform duration-200", checked ? "translate-x-[23px]" : "translate-x-[3px]")} />
      </button>
    </div>
  );
}
