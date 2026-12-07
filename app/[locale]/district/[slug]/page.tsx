import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { districtBySlug } from "@/lib/districts";
import { getDistrictData } from "@/lib/data";
import { SpotCard } from "@/components/spot-card";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MapPinIcon } from "@/components/icons";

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
  return { title: t(`names.${district.slug}`) };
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
      <main className="container-page py-8">
        <div className="flex items-center gap-2 text-sm text-stone-500">
          <MapPinIcon className="h-4 w-4 text-brand-700" />
          <span>{t("districts.title")}</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{districtName}</h1>
        <p className="mt-1 text-sm text-stone-600">
          {t("nearby.resultsCount", { count: data.cards.length })}
        </p>

        {data.cards.length === 0 ? (
          <div className="card mt-6 p-6 text-center text-sm text-stone-600">
            {t("nearby.emptyTitle")}
          </div>
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {data.cards.map((spot) => (
              <SpotCard key={spot.id} spot={spot} />
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
