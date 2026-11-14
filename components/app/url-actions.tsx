"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useUI } from "./ui-provider";

/** Opens the quick-add sheet for `?catat=1` (the installed app's "Catat pengeluaran" shortcut). */
export function UrlActions() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { openSheet } = useUI();
  const catat = params.get("catat") === "1";

  useEffect(() => {
    if (!catat) return;
    openSheet({ type: "catat" });
    router.replace(pathname, { scroll: false });
  }, [catat, openSheet, router, pathname]);

  return null;
}
