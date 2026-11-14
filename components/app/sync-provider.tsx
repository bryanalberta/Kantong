"use client";

import type { Session } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { actions, storeInternals } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";
import { sync } from "@/lib/sync/engine";
import { useUI } from "./ui-provider";

/** Runs account sync in the background. Renders nothing; does nothing without Supabase keys. */
export function SyncProvider() {
  const router = useRouter();
  const { openSheet } = useUI();
  const handled = useRef<string | null>(null);

  // Session lifecycle
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) {
      sync.disabled();
      return;
    }
    let alive = true;

    const handle = async (session: Session | null, fromLogin: boolean) => {
      if (!session) {
        handled.current = null;
        sync.signedOut();
        return;
      }
      if (handled.current === session.user.id) return;
      handled.current = session.user.id;
      const result = await sync.signedIn(session.user);
      if (!alive) return;
      if (result === "needs-onboarding") router.push("/mulai");
      else if (result === "conflict") openSheet({ type: "sinkron" });
      else if (fromLogin && storeInternals.readSlot("pribadi")) actions.switchMode("pribadi");
    };

    sb.auth.getSession().then(({ data }) => handle(data.session, false));
    const { data } = sb.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN") handle(session, true);
      if (event === "SIGNED_OUT") handle(null, false);
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [router, openSheet]);

  // Push personal edits shortly after they happen
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = storeInternals.subscribe(() => {
      if (!sync.user || storeInternals.current().mode !== "pribadi") return;
      clearTimeout(timer);
      timer = setTimeout(() => void sync.pushLocal(), 1200);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, []);

  // Pull changes from other devices when the app comes back into view or back online
  useEffect(() => {
    const refresh = () => {
      if (sync.user && document.visibilityState === "visible") void sync.syncNow();
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, []);

  return null;
}
