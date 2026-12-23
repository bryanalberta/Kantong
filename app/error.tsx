"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/primitives";

export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center bg-bg px-5 sm:border-x sm:border-line">
      <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.035em]">Layar ini gagal dimuat</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Data kamu masih tersimpan di perangkat ini. Coba muat lagi layarnya.</p>
      <Button className="mt-6" onClick={() => retry()}>
        Muat lagi
      </Button>
    </main>
  );
}
