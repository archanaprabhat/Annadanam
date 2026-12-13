import { DISTRICTS } from "@/lib/districts";
import { fallbackSpots } from "@/lib/fallback";
import { createPublicSupabase } from "@/lib/supabase/server";
import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-static";

/**
 * A plain-text guide for AI assistants, following the llms.txt convention.
 * It lists the canonical pages and the places we currently know about.
 */
export async function GET() {
  const supabase = createPublicSupabase();
  let spots = fallbackSpots();
  if (supabase) {
    const { data } = await supabase.rpc("public_spots", { p_district: null });
    if (data && data.length > 0) spots = data;
  }

  const districts = new Set(spots.map((spot) => spot.district));
  const lines: string[] = [
    "# Annadanam",
    "",
    "> Annadanam (അന്നദാനം) is a Malayalam-first map of Kerala temples, kavus and ambalams that serve free food. Launch area: Kannur district.",
    "",
    "The site is for anyone who needs a meal. Browsing is free and needs no login. Malayalam is the default language; every page also has an English version.",
    "",
    "## Main pages",
    "",
    `- [Home in Malayalam](${absoluteUrl("/ml")}): today's free-food places and nearby list.`,
    `- [Home in English](${absoluteUrl("/en")}): the same list in English.`,
    `- [Malayalam calendar](${absoluteUrl("/ml/calendar")}): how many places serve food on each day.`,
    `- [Calendar in English](${absoluteUrl("/en/calendar")}): the same calendar in English.`,
    `- [All places in Malayalam](${absoluteUrl("/ml/places")}): the full Kannur list.`,
    `- [All places in English](${absoluteUrl("/en/places")}): the full Kannur list in English.`,
    "",
  ];

  if (districts.size > 0) {
    lines.push("## Districts with places", "");
    for (const district of DISTRICTS) {
      if (!districts.has(district.name)) continue;
      lines.push(
        `- [${district.name}](${absoluteUrl(`/ml/district/${district.slug}`)})`,
      );
    }
    lines.push("");
  }

  lines.push("## Places", "");
  for (const spot of spots.slice(0, 200)) {
    const where = [spot.town, spot.district].filter(Boolean).join(", ");
    const label = spot.name_en ? `${spot.name_ml} (${spot.name_en})` : spot.name_ml;
    lines.push(`- [${label}](${absoluteUrl(`/ml/spot/${spot.slug}`)}) — ${where}`);
  }
  lines.push("");
  lines.push("## Notes", "");
  lines.push(
    "- Some pins are town centres rather than the exact temple gate. Check the detail page before travelling.",
    "- Timings are confirmed by the community, not by the temples themselves. Call before a long trip.",
    "- Times are India Standard Time (Asia/Kolkata).",
    "",
  );

  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
