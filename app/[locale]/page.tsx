import { setRequestLocale } from "next-intl/server";
import { getHomeData } from "@/lib/data";
import { SiteHeader } from "@/components/site-header";
import { HomeNearby } from "@/components/home-nearby";
import { SpecialThisWeek } from "@/components/special-week";
import { DistrictGrid } from "@/components/district-grid";
import { ContributeCallout, HowItWorks } from "@/components/how-contribute";
import { SiteFooter } from "@/components/site-footer";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { cards, districtCounts, specialEvents } = await getHomeData();

  return (
    <>
      <SiteHeader />
      <main>
        <HomeNearby cards={cards} />
        <SpecialThisWeek events={specialEvents} />
        <DistrictGrid counts={districtCounts} />
        <HowItWorks />
        <ContributeCallout />
      </main>
      <SiteFooter />
    </>
  );
}
