import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "./config";
import type { Database } from "./database.types";

/**
 * Server-side Supabase client using the visitor's auth cookies. Server
 * Components cannot write cookies, so the try/catch is the pattern recommended
 * by Supabase; middleware refreshes the session for the next request.
 */
export async function createServerSupabase(): Promise<SupabaseClient<Database> | null> {
  const env = getSupabaseEnv();
  if (!env) return null;
  const cookieStore = await cookies();

  return createServerClient<Database>(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component; middleware handles the refresh.
        }
      },
    },
  });
}
