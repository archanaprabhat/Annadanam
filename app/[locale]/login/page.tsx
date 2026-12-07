import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseEnv } from "@/lib/supabase/config";
import { GoogleSignIn } from "@/components/google-sign-in";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LeafIcon } from "@/components/icons";

function safeNext(value: string | string[] | undefined, locale: string): string {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate || !candidate.startsWith("/") || candidate.startsWith("//")) {
    return `/${locale}`;
  }
  return candidate;
}

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string | string[]; error?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const next = safeNext(query.next, locale);
  const { user } = await getCurrentUser();
  if (user) redirect(next);

  const t = await getTranslations("login");
  const configured = getSupabaseEnv() !== null;

  return (
    <>
      <SiteHeader />
      <main className="bg-paper py-14 sm:py-20">
        <div className="container-page">
          <div className="card mx-auto max-w-md p-7 sm:p-8">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-700 text-white">
              <LeafIcon className="h-6 w-6" />
            </span>
            <h1 className="mt-5 font-display text-3xl font-semibold tracking-[-0.02em] text-ink">
              {t("title")}
            </h1>
            <p className="mt-2 text-sm leading-6 text-mute">{t("body")}</p>
            {query.error && (
              <p className="mt-4 rounded-[12px] bg-red-50 px-4 py-3 text-xs text-red-800">
                {t("error")}
              </p>
            )}
            <div className="mt-6">
              <GoogleSignIn next={next} configured={configured} />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
