import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./config";
import type { Database } from "./database.types";

/**
 * Service-role client. MUST stay server-only: importing this from a Client
 * Component would bundle the secret key. Used by the seed importer and trusted
 * scripts, not by normal request handlers.
 */
export function createServiceSupabase(): SupabaseClient<Database> | null {
  const env = getSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env || !serviceKey) return null;
  return createClient<Database>(env.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
