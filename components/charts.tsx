import { formatShort } from "@/lib/money";
import { shortDate } from "@/lib/format";
import type { Envelope } from "@/lib/types";
import { colorVar } from "@/components/ui/icon";
import { cx } from "@/components/ui/primitives";

/** Daily spending for the whole period: past days, today (merah), future stubs, dashed average. */
export function DailyBars({
  totals,
  todayIndex,
  start,
  end,
  highlightToday = true,
}: {
  totals: number[];
  todayIndex: number;
  start: Date;
  end: Date;
  highlightToday?: boolean;
}) {
  const past = totals.slice(0, todayIndex + 1);
  const max = Math.max(1, ...past);
  const avg = past.reduce((s, v) => s + v, 0) / Math.max(1, past.length);
  return (
    <div>
      <div className="relative mt-[18px] flex h-[72px] items-end gap-[3px]" role="img" aria-label={`Pengeluaran harian, rata-rata ${formatShort(avg)} per hari`}>
        {totals.map((v, i) => (
          <i
            key={i}
            className={cx(
              "min-h-[3px] flex-1 rounded-t-[3px] rounded-b-[1px]",
              i === todayIndex && highlightToday ? "bg-merah" : i > todayIndex ? "bg-surface-2" : "bg-ink/18",
            )}
            style={{ height: i > todayIndex ? "6%" : `${Math.max(4, (v / max) * 100)}%` }}
          />
        ))}
        <span className="absolute inset-x-0 border-t-[1.5px] border-dashed border-ink-3 opacity-60" style={{ bottom: `${(avg / max) * 100}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-[11.5px] font-medium text-ink-3">
        <span>{shortDate(start)}</span>
        <span>Rata-rata {formatShort(avg)} per hari</span>
        <span>{shortDate(end)}</span>
      </div>
    </div>
  );
}

/** Horizontal composition bar by envelope. */
export function SplitBar({ items }: { items: { env: Envelope; value: number }[] }) {
  return (
    <div className="mb-1.5 mt-[18px] flex h-3 gap-0.5 overflow-hidden rounded-md" aria-hidden>
      {items.filter((i) => i.value > 0).map((i) => (
        <i key={i.env.id} className="block h-full" style={{ flex: i.value, background: colorVar(i.env.color) }} />
      ))}
    </div>
  );
}
