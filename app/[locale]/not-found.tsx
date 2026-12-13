import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LeafIcon } from "@/components/icons";

export default async function NotFound() {
  const locale = await getLocale();
  const t = await getTranslations("notFound");

  return (
    <>
      <SiteHeader />
      <main className="container-page flex min-h-[60vh] items-center py-20">
        <div className="card mx-auto max-w-lg p-8 text-center sm:p-10">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-100 text-brand-800">
            <LeafIcon className="h-7 w-7" />
          </span>
          <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.15em] text-mute">
            404
          </p>
          <h1 className="mt-2 font-display text-3xl font-normal text-ink sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-3 text-sm leading-6 text-mute">{t("body")}</p>
          <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">
            <Link href="/" className="btn-primary">
              {t("home")}
            </Link>
            <Link href="/calendar" className="btn-secondary">
              {t("calendar")}
            </Link>
          </div>
          <Link
            href="/"
            locale={locale === "ml" ? "en" : "ml"}
            className="mt-4 inline-block text-xs font-medium text-mute underline decoration-line underline-offset-4 hover:text-ink"
          >
            {locale === "ml" ? "English" : "മലയാളം"}
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
