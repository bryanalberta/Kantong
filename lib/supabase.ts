"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/*
 * Browser-only Supabase client. The URL and key are public by design; row level security in
 * supabase/migrations keeps each user's rows private. Without them Kantong stays fully local.
 * Values must be read with literal `process.env.NEXT_PUBLIC_*` so Next.js inlines them at build time.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Accounts are opt-in: the keys alone are not enough, so a half-finished setup never shows a broken sign-in. */
export const supabaseConfigured = Boolean(url && key) && process.env.NEXT_PUBLIC_ACCOUNTS === "on";

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured || typeof window === "undefined") return null;
  client ??= createClient(url!, key!, {
    auth: {
      flowType: "pkce",
      persistSession: true,
      autoRefreshToken: true,
      // /masuk exchanges the code itself so it can show errors (see components/auth/sign-in.tsx).
      detectSessionInUrl: false,
      storageKey: "kantong:auth",
    },
  });
  return client;
}

/** Where magic links and OAuth return to. */
export const authRedirect = () => `${window.location.origin}/masuk`;
