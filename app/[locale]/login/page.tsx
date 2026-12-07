import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseEnv } from "@/lib/supabase/config";
import { GoogleSignIn } from "@/components/google-sign-in";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BowlIcon } from "@/components/icons";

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
      <main className="container-page py-12">
        <div className="card mx-auto max-w-md p-6">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-700 text-white">
            <BowlIcon className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-2xl font-bold">{t("title")}</h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">{t("body")}</p>
          {query.error && (
            <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">{t("error")}</p>
          )}
          <div className="mt-5">
            <GoogleSignIn next={next} configured={configured} />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
