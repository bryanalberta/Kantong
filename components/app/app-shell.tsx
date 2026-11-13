"use client";

import { Suspense, type ReactNode } from "react";
import { Sheets } from "@/components/catat/sheets";
import { ORNAMENT_VARS } from "@/lib/ornament";
import { FloatingNav } from "./floating-nav";
import { Toast } from "./toast";
import { UIProvider } from "./ui-provider";

/** Mobile-first column, centred on larger screens. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <UIProvider>
      <div style={ORNAMENT_VARS} className="relative mx-auto min-h-dvh max-w-[440px] bg-bg sm:border-x sm:border-line">
        {children}
        {/* Both read the URL (usePathname), which streams in after the static shell. */}
        <Suspense fallback={null}>
          <FloatingNav />
          <Toast />
        </Suspense>
        <Sheets />
      </div>
    </UIProvider>
  );
}
