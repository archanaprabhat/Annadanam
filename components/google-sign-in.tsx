"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { getSiteUrl } from "@/lib/supabase/config";

export function GoogleSignIn({ next, configured }: { next: string; configured: boolean }) {
  const t = useTranslations("login");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const signIn = async () => {
    setError(false);
    const supabase = getBrowserSupabase();
    if (!supabase || !configured) {
      setError(true);
      return;
    }
    setLoading(true);
    const redirectTo = `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    if (authError) {
      setError(true);
      setLoading(false);
    }
  };

  return (
    <div>
      <button type="button" onClick={signIn} disabled={loading} className="btn-primary w-full">
        <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-xs font-bold text-stone-900">
          G
        </span>
        {t("google")}
      </button>
      {!configured && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
          {t("unavailable")}
        </p>
      )}
      {error && (
        <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">{t("error")}</p>
      )}
    </div>
  );
}
