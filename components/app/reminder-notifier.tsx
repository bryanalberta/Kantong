"use client";

import { useEffect } from "react";
import { reminderUrl } from "@/components/sheets/reminders-sheet";
import { deliverReminders } from "@/lib/notify";
import { computeReminders } from "@/lib/reminders";
import { useKantong } from "@/lib/store";

/** Sends today's urgent reminders as device notifications when enabled. Renders nothing. */
export function ReminderNotifier() {
  const view = useKantong();
  const key = view ? computeReminders(view.state, view.now).filter((r) => r.tone === "urgent").map((r) => r.id).join("|") : "";

  useEffect(() => {
    if (!view || !key) return;
    deliverReminders(computeReminders(view.state, view.now), reminderUrl).catch(() => {});
    // Only re-run when the set of urgent reminders changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return null;
}
