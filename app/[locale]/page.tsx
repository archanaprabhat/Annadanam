import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { getHomeData } from "@/lib/data";
import { absoluteUrl, alternatesForLocale, SITE_URL } from "@/lib/seo";
import { SiteHeader } from "@/components/site-header";
import { HomeNearby } from "@/components/home-nearby";
import { SpecialThisWeek } from "@/components/special-week";
import { CalendarTeaser } from "@/components/calendar-teaser";
import { DistrictGrid } from "@/components/district-grid";
import { ContributeCallout, HowItWorks } from "@/components/how-contribute";
import { SiteFooter } from "@/components/site-footer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: alternatesForLocale(locale, "/"),
    openGraph: {
      url: absoluteUrl(`/${locale}`),
      title: t("title"),
      description: t("description"),
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { cards, districtCounts, specialEvents } = await getHomeData();
  const t = await getTranslations();
  const appName = t("app.name");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: appName,
    alternateName: "Annadanam",
    url: absoluteUrl(`/${locale}`),
    inLanguage: locale === "ml" ? "ml-IN" : "en-IN",
    description: t("meta.description"),
    publisher: {
      "@type": "Organization",
      name: appName,
      url: SITE_URL,
      logo: absoluteUrl("/icons/icon-512.png"),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader overlay />
      <main>
        <HomeNearby cards={cards} />
        <ContributeCallout />
        <SpecialThisWeek events={specialEvents} />
        <CalendarTeaser />
        <DistrictGrid counts={districtCounts} />
        <HowItWorks />
      </main>
      <SiteFooter />
    </>
  );
}
