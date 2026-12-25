import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Solo mode, the player directory and the guide all work without a database. */
export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;
export function getSupabase(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  return (client ??= createClient(url, anonKey, {
    auth: { persistSession: false },
    // Fail within seconds when the project is paused or offline, so the screen can say so.
    global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(8000) }) },
  }));
}
