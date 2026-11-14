"use client";

import { Suspense, type ReactNode } from "react";
import { Sheets } from "@/components/sheets/host";
import { FloatingNav } from "./floating-nav";
import { ReminderNotifier } from "./reminder-notifier";
import { SyncProvider } from "./sync-provider";
import { Toast } from "./toast";
import { UrlActions } from "./url-actions";
import { UIProvider } from "./ui-provider";

/** Mobile-first column, centred on larger screens. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <UIProvider>
      <div className="relative mx-auto min-h-dvh max-w-[440px] bg-bg sm:border-x sm:border-line">
        {children}
        {/* Both read the URL (usePathname), which streams in after the static shell. */}
        <Suspense fallback={null}>
          <FloatingNav />
          <Toast />
          <UrlActions />
          <SyncProvider />
        </Suspense>
        <Sheets />
        <ReminderNotifier />
      </div>
    </UIProvider>
  );
}
