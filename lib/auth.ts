import "server-only";

import { redirect } from "next/navigation";
import { createServerSupabase } from "./supabase/server";

export async function getCurrentUser() {
  const supabase = await createServerSupabase();
  if (!supabase) return { user: null, supabase: null };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { user, supabase };
}

export async function requireUser(locale: string, returnTo: string) {
  const { user, supabase } = await getCurrentUser();
  if (!user || !supabase) {
    redirect(`/${locale}/login?next=${encodeURIComponent(returnTo)}`);
  }
  return { user, supabase };
}

export async function requireAdmin() {
  const { user, supabase } = await getCurrentUser();
  if (!user || !supabase) redirect("/not-authorized");
  const { data, error } = await supabase.rpc("is_admin");
  if (error || data !== true) redirect("/not-authorized");
  return { user, supabase };
}
