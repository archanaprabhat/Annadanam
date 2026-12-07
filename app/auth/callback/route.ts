import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/config";

function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/ml";
  return value;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));
  const supabase = await createServerSupabase();

  if (!supabase || !code) {
    return NextResponse.redirect(new URL("/ml/login?error=1", getSiteUrl()));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/ml/login?error=1", getSiteUrl()));
  }

  return NextResponse.redirect(new URL(next, getSiteUrl()));
}
