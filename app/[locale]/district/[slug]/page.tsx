import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { districtBySlug } from "@/lib/districts";
import { getDistrictData } from "@/lib/data";
import { alternatesForLocale } from "@/lib/seo";
import { SpotCard } from "@/components/spot-card";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ArrowRightIcon, LeafIcon, MapIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const district = districtBySlug(slug);
  if (!district) return {};
  const t = await getTranslations({ locale, namespace: "districts" });
  return {
    title: t(`names.${district.slug}`),
    description: t("subtitle"),
    alternates: alternatesForLocale(locale, `/district/${district.slug}`),
  };
}

export default async function DistrictPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const district = districtBySlug(slug);
  if (!district) notFound();
  const data = await getDistrictData(slug);
  if (!data) notFound();

  const t = await getTranslations();
  const districtName = t(`districts.names.${district.slug}`);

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
              <span>{t("districts.title")}</span>
            </div>
            <p className="section-kicker">
              <LeafIcon className="h-3.5 w-3.5" />
              {t("districts.title")}
            </p>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
              <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
                {districtName}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold text-brand-900">
                <MapIcon className="h-3.5 w-3.5" />
                {t("nearby.resultsCount", { count: data.cards.length })}
              </span>
            </div>
            <p className="mt-3 max-w-xl text-sm leading-6 text-mute">
              {t("nearby.districtIntro", { district: districtName })}
            </p>
          </div>
        </div>

        <div className="container-page py-8 sm:py-12">
          {data.cards.length === 0 ? (
            <div className="card p-8 text-center sm:p-12">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-100 text-brand-800">
                <LeafIcon className="h-7 w-7" />
              </span>
              <h2 className="mt-4 font-display text-xl font-semibold text-ink">
                {t("nearby.emptyTitle")}
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-mute">
                {t("nearby.emptyBody")}
              </p>
              <Link href="/" className="btn-secondary mt-5">
                {t("nav.home")}
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.cards.map((spot) => (
                <SpotCard key={spot.id} spot={spot} />
              ))}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
