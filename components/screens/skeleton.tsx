import { Screen } from "@/components/ui/primitives";

/** Rendered on the server and on first client paint, before local data is read. */
export function ScreenSkeleton({ title }: { title?: string }) {
  const bar = "rounded-md bg-surface-2 animate-pulse";
  return (
    <Screen>
      <div aria-busy="true" aria-label="Memuat">
        {title ? (
          <h1 className="mb-5 min-h-11 text-[28px] font-extrabold tracking-[-0.035em]">{title}</h1>
        ) : (
          <div className="mb-7 flex items-center gap-3">
            <div className="size-[42px] rounded-full bg-surface-2" />
            <div className={`${bar} h-9 w-40`} />
          </div>
        )}
        <div className={`${bar} h-4 w-36`} />
        <div className={`${bar} mt-3 h-14 w-56`} />
        <div className={`${bar} mt-8 h-[124px] w-full rounded-lg`} />
        <div className={`${bar} mt-3 h-[124px] w-full rounded-lg`} />
        <div className={`${bar} mt-3 h-40 w-full rounded-lg`} />
      </div>
    </Screen>
  );
}
