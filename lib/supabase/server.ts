import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "./config";
import type { Database } from "./database.types";

/**
 * Cookie-free read client for build-time files such as the sitemap. It can only
 * read what the public RPCs expose, so it is safe to use without a session.
 */
export function createPublicSupabase(): SupabaseClient<Database> | null {
  const env = getSupabaseEnv();
  if (!env) return null;
  return createClient<Database>(env.url, env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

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
