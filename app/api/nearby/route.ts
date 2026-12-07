import { NextResponse } from "next/server";
import { nearbyQuerySchema } from "@/lib/validation";
import { createServerSupabase } from "@/lib/supabase/server";
import { nearbyToCard } from "@/lib/types";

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
    // The app can render before Supabase is configured; return an empty list
    // instead of crashing the homepage.
    return NextResponse.json({ spots: [] });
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
