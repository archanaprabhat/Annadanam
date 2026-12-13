import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Link } from "@/i18n/navigation";
import { LeafIcon } from "@/components/icons";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "notAuthorized" });
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function NotAuthorizedPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("notAuthorized");

  return (
    <>
      <SiteHeader />
      <main className="container-page flex min-h-[60vh] items-center py-20">
        <div className="card mx-auto max-w-lg p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-100 text-brand-800">
            <LeafIcon className="h-7 w-7" />
          </span>
          <h1 className="mt-4 font-display text-3xl font-normal text-ink">{t("title")}</h1>
          <p className="mt-3 text-sm leading-6 text-mute">{t("body")}</p>
          <Link href="/" className="btn-primary mt-6">
            {t("home")}
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
