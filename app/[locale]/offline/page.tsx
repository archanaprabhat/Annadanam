import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LeafIcon } from "@/components/icons";

export default async function OfflinePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("offline");

  return (
    <>
      <SiteHeader />
      <main className="container-page py-16">
        <div className="card mx-auto max-w-lg p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-100 text-brand-800">
            <LeafIcon className="h-7 w-7" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-ink">{t("title")}</h1>
          <p className="mt-2 text-sm leading-6 text-mute">{t("body")}</p>
          <Link href="/" className="btn-primary mt-5">
            {t("home")}
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
