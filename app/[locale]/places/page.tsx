import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getDistrictData } from "@/lib/data";
import { absoluteUrl, alternatesForLocale } from "@/lib/seo";
import { SpotCard } from "@/components/spot-card";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ArrowRightIcon, LeafIcon, MapIcon } from "@/components/icons";

// The list is the long version of the home section, so it is generated on each
// request rather than pinned to a build-time snapshot of the database.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "places" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: alternatesForLocale(locale, "/places"),
    openGraph: {
      url: absoluteUrl(`/${locale}/places`),
      title: t("metaTitle"),
      description: t("metaDescription"),
    },
  };
}

export default async function PlacesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const data = await getDistrictData("kannur");
  if (!data) notFound();

  const t = await getTranslations();
  const districtName = t("districts.names.kannur");

  return (
    <>
      <SiteHeader />
      <main>
        <div className="border-b border-brand-100 bg-paper">
          <div className="container-page py-10 sm:py-14">
            <div className="flex flex-wrap items-center gap-2 text-xs text-mute">
              <Link href="/" className="inline-flex min-h-11 items-center hover:text-brand-800">
                {t("nav.home")}
              </Link>
              <span aria-hidden>/</span>
              <span>{t("places.title")}</span>
            </div>

            <p className="section-kicker">
              <LeafIcon className="h-3.5 w-3.5" />
              {districtName}
            </p>

            <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
              <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
                {t("places.title")}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold text-brand-900">
                <MapIcon className="h-3.5 w-3.5" />
                {t("nearby.resultsCount", { count: data.cards.length })}
              </span>
            </div>

            <p className="mt-3 max-w-xl text-sm leading-6 text-mute">
              {t("places.subtitle")}
            </p>
          </div>
        </div>

        <div className="container-page py-8 sm:py-12">
          <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {data.cards.map((spot) => (
              <SpotCard key={spot.id} spot={spot} />
            ))}
          </div>

          <div className="mt-12 flex justify-center">
            <Link href="/" className="btn-secondary">
              <ArrowRightIcon className="h-4 w-4 rotate-180" />
              {t("places.back")}
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
