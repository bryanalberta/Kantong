"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/primitives";
import { actions, useHasPersonal } from "@/lib/store";

/** Landing calls to action. Demo and personal data live in separate slots, so neither overwrites the other. */
export function LandingCta({ compact }: { compact?: boolean }) {
  const router = useRouter();
  const hasPersonal = useHasPersonal();

  const demo = () => {
    actions.switchMode("demo");
    router.push("/beranda");
  };
  const personal = () => {
    if (hasPersonal && actions.switchMode("pribadi")) router.push("/beranda");
    else router.push("/mulai");
  };

  if (compact) {
    return (
      <button type="button" onClick={demo} className="h-10 rounded-xl bg-ink px-4 text-sm font-bold text-bg transition-transform active:scale-[0.98]">
        Coba demo
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row">
      <Button onClick={demo} className="sm:w-auto sm:px-7">
        Coba demo
      </Button>
      <Button variant="line" onClick={personal} className="sm:w-auto sm:px-7">
        {hasPersonal ? "Lanjutkan data pribadi" : "Mulai pakai sendiri"}
      </Button>
    </div>
  );
}
