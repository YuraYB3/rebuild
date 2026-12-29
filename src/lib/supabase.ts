import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./env";

let client: SupabaseClient | null = null;

/** Browser client. Pages are static and hold no personal data, so there is no server client. */
export function supabase(): SupabaseClient | null {
  if (!supabaseConfig || typeof window === "undefined") return null;
  client ??= createClient(supabaseConfig.url, supabaseConfig.key, {
    auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "rebuild-auth" },
  });
  return client;
}
