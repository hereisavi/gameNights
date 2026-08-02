import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Null when env vars are missing — do not call createClient with empty strings (it throws). */
export const supabase: SupabaseClient | null =
  url && anon ? createClient(url, anon) : null;

if (!supabase) {
  console.warn(
    "[supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY — multi-device sync will fail."
  );
}
