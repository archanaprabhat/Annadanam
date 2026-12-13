import type { MetadataRoute } from "next";
import { DISTRICTS } from "@/lib/districts";
import { fallbackSpots } from "@/lib/fallback";
import { createPublicSupabase } from "@/lib/supabase/server";
import { absoluteUrl } from "@/lib/seo";

const LOCALES = ["ml", "en"] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createPublicSupabase();
  let spots = fallbackSpots();

  if (supabase) {
    const { data } = await supabase.rpc("public_spots", { p_district: null });
    if (data && data.length > 0) spots = data;
  }

  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of LOCALES) {
    entries.push({
      url: absoluteUrl(`/${locale}`),
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    });
    entries.push({
      url: absoluteUrl(`/${locale}/calendar`),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    });
    entries.push({
      url: absoluteUrl(`/${locale}/places`),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    });
  }

  const districts = new Set(spots.map((spot) => spot.district));
  for (const district of DISTRICTS) {
    if (!districts.has(district.name)) continue;
    for (const locale of LOCALES) {
      entries.push({
        url: absoluteUrl(`/${locale}/district/${district.slug}`),
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
  }

  for (const spot of spots) {
    for (const locale of LOCALES) {
      entries.push({
        url: absoluteUrl(`/${locale}/spot/${spot.slug}`),
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  }

  return entries;
}
