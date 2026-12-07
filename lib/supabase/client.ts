"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./config";
import type { Database } from "./database.types";

let browserClient: SupabaseClient<Database> | null = null;

export function getBrowserSupabase(): SupabaseClient<Database> | null {
  if (browserClient) return browserClient;
  const env = getSupabaseEnv();
  if (!env) return null;
  browserClient = createBrowserClient<Database>(env.url, env.anonKey);
  return browserClient;
}
