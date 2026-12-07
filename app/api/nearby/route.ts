import { NextResponse } from "next/server";
import { nearbyQuerySchema } from "@/lib/validation";
import { createServerSupabase } from "@/lib/supabase/server";
import { nearbyToCard } from "@/lib/types";
import { fallbackNearby } from "@/lib/fallback";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = nearbyQuerySchema.safeParse({
    lat: url.searchParams.get("lat"),
    lng: url.searchParams.get("lng"),
    radius: url.searchParams.get("radius") ?? "25000",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_request", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const supabase = await createServerSupabase();
  if (!supabase) {
    // Local V0 demo mode: the seed spots are bundled so "Find food near me"
    // works before Supabase credentials exist. The coordinates are town
    // centroids and the cards say "Location approximate".
    return NextResponse.json({
      spots: fallbackNearby(parsed.data.lat, parsed.data.lng, parsed.data.radius),
    });
  }

  const { data, error } = await supabase.rpc("nearby_spots", {
    lat: parsed.data.lat,
    lng: parsed.data.lng,
    radius_m: parsed.data.radius,
    at_time: new Date().toISOString(),
    max_results: 30,
  });

  if (error) {
    console.error("nearby_spots failed", error.message);
    return NextResponse.json({ error: "nearby_failed" }, { status: 500 });
  }

  return NextResponse.json(
    { spots: (data ?? []).map(nearbyToCard) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
