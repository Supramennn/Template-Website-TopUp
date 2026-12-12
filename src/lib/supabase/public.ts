import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { getSupabaseEnv } from "./env";

let publicClient: SupabaseClient | null = null;

/**
 * Klien anon untuk membaca katalog publik. RLS tetap berlaku.
 */
export function getPublicClient() {
  if (publicClient) return publicClient;

  const { url, anonKey } = getSupabaseEnv();

  publicClient = createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return publicClient;
}
