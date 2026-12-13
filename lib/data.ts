import "server-only";

import { DISTRICTS } from "./districts";
import type { AppLocale } from "@/i18n/routing";
import { createServerSupabase } from "./supabase/server";
import {
  fallbackCalendar,
  fallbackNearby,
  fallbackSpecialEvents,
  fallbackSpotDetail,
  fallbackSpots,
  fallbackStatuses,
  type LocalCalendarEntry,
} from "./fallback";
import type { Database, EventRow, ScheduleRow } from "./supabase/database.types";
import type { PublicSpotRow, SpecialEvent, SpotCard, SpotDetail, StatusInfo } from "./types";

type Client = NonNullable<Awaited<ReturnType<typeof createServerSupabase>>>;

async function getClient(): Promise<Client | null> {
  return createServerSupabase();
}

export async function getPublicSpots(district?: string): Promise<PublicSpotRow[]> {
  const supabase = await getClient();
  if (!supabase) return fallbackSpots(district);
  const { data, error } = await supabase.rpc("public_spots", {
    p_district: district ?? null,
  });
  if (error) {
    console.error("public_spots failed", error.message);
    return [];
  }
  return data ?? [];
}

export async function getStatuses(spotIds: string[]): Promise<Map<string, StatusInfo>> {
  if (spotIds.length === 0) return new Map();
  const supabase = await getClient();
  if (!supabase) return fallbackStatuses(spotIds) as Map<string, StatusInfo>;
  const { data, error } = await supabase.rpc("spot_statuses", {
    p_spot_ids: spotIds,
  });
  if (error) {
    console.error("spot_statuses failed", error.message);
    return new Map();
  }
  return new Map(
    (data ?? []).map((row) => [
      row.spot_id,
      {
        status: row.status,
        next_start: row.next_start,
        next_end: row.next_end,
        meal: row.meal,
        time_is_approx: row.time_is_approx,
      },
    ]),
  );
}

export function mergeCards(
  spots: PublicSpotRow[],
  statuses: Map<string, StatusInfo>,
): SpotCard[] {
  return spots.map((spot) => {
    const status = statuses.get(spot.id);
    return {
      ...spot,
      status: status?.status,
      next_start: status?.next_start,
      next_end: status?.next_end,
      meal: status?.meal,
      time_is_approx: status?.time_is_approx,
    };
  });
}

export async function getSpecialEvents(days = 7): Promise<SpecialEvent[]> {
  const supabase = await getClient();
  if (!supabase) return fallbackSpecialEvents();
  const now = new Date();
  const end = new Date(now.getTime() + days * 86_400_000);

  const { data: events, error } = await supabase
    .from("events")
    .select("*")
    .eq("is_closure", false)
    .gte("ends_at", now.toISOString())
    .lte("starts_at", end.toISOString())
    .order("starts_at", { ascending: true });
  if (error) {
    console.error("events failed", error.message);
    return [];
  }
  if (!events || events.length === 0) return [];

  const spotIds = [...new Set(events.map((event) => event.spot_id))];
  const { data: spots } = await supabase
    .from("spots")
    .select("id,slug,name_ml,name_en,district,town,is_active")
    .in("id", spotIds)
    .eq("is_active", true);
  const spotMap = new Map((spots ?? []).map((spot) => [spot.id, spot]));

  return events.flatMap((event) => {
    const spot = spotMap.get(event.spot_id);
    if (!spot) return [];
    return [
      {
        id: event.id,
        spot_id: event.spot_id,
        spot_slug: spot.slug,
        spot_name_ml: spot.name_ml,
        spot_name_en: spot.name_en,
        district: spot.district,
        town: spot.town,
        title_ml: event.title_ml,
        title_en: event.title_en,
        starts_at: event.starts_at,
        ends_at: event.ends_at,
        daily_start: event.daily_start,
        daily_end: event.daily_end,
        meal: event.meal,
        note_ml: event.note_ml,
        note_en: event.note_en,
      },
    ];
  });
}

export async function getHomeData(): Promise<{
  cards: SpotCard[];
  districtCounts: Record<string, number>;
  specialEvents: SpecialEvent[];
}> {
  const spots = await getPublicSpots();
  const statuses = await getStatuses(spots.map((spot) => spot.id));
  const cards = mergeCards(spots, statuses);
  const districtCounts: Record<string, number> = {};
  for (const district of DISTRICTS) districtCounts[district.name] = 0;
  for (const spot of spots) {
    const count = districtCounts[spot.district];
    if (count !== undefined) districtCounts[spot.district] = count + 1;
  }
  const specialEvents = await getSpecialEvents();
  return { cards, districtCounts, specialEvents };
}

export async function getSpotDetail(
  idOrSlug: string,
  locale: AppLocale,
): Promise<SpotDetail | null> {
  const supabase = await getClient();
  if (!supabase) return fallbackSpotDetail(idOrSlug);

  const publicSpots = await getPublicSpots();
  const card = publicSpots.find((spot) => spot.slug === idOrSlug || spot.id === idOrSlug);
  if (!card) return null;

  const { data: spot, error } = await supabase
    .from("spots")
    .select(
      "id,slug,name_ml,name_en,district,town,address_ml,address_en,phone,maps_url,description_ml,description_en,photo_path,verification,verified_at,source_note,is_active",
    )
    .eq("id", card.id)
    .eq("is_active", true)
    .maybeSingle();
  if (error || !spot) return null;

  const now = new Date();
  const inThirtyDays = new Date(now.getTime() + 30 * 86_400_000);
  const [scheduleResult, eventResult] = await Promise.all([
    supabase.from("schedules").select("*").eq("spot_id", card.id).order("start_time"),
    supabase
      .from("events")
      .select("*")
      .eq("spot_id", card.id)
      .gte("ends_at", now.toISOString())
      .lte("starts_at", inThirtyDays.toISOString())
      .order("starts_at"),
  ]);

  return {
    ...card,
    address_ml: spot.address_ml,
    address_en: spot.address_en,
    phone: spot.phone,
    maps_url: spot.maps_url,
    description_ml: spot.description_ml,
    description_en: spot.description_en,
    source_note: spot.source_note,
    verified_at: spot.verified_at,
    schedules: (scheduleResult.data ?? []) as ScheduleRow[],
    events: (eventResult.data ?? []) as EventRow[],
  };
}

export async function getDistrictData(slug: string): Promise<{
  district: string;
  cards: SpotCard[];
} | null> {
  const district = DISTRICTS.find((item) => item.slug === slug);
  if (!district) return null;
  const spots = await getPublicSpots(district.name);
  const statuses = await getStatuses(spots.map((spot) => spot.id));
  return {
    district: district.name,
    cards: mergeCards(spots, statuses),
  };
}

export type { Database };

export type CalendarDay = {
  day: string;
  ml_month: number;
  ml_day: number;
  nakshathra: string;
  spots: SpotCard[];
};

/**
 * Days in a range with the places that serve food on each day.
 * Falls back to the bundled Kannur dataset when Supabase is not configured.
 */
export async function getServingCalendar(from: string, to: string): Promise<CalendarDay[]> {
  const supabase = await getClient();
  if (!supabase) return fallbackCalendar(from, to);

  const { data, error } = await supabase.rpc("serving_calendar", {
    p_from: from,
    p_to: to,
  });
  if (error) {
    console.error("serving_calendar failed", error.message);
    return [];
  }

  const byDay = new Map<string, CalendarDay>();
  for (const row of data ?? []) {
    const entry = byDay.get(row.day) ?? {
      day: row.day,
      ml_month: row.ml_month,
      ml_day: row.ml_day,
      nakshathra: row.nakshathra,
      spots: [],
    };
    // Days with no serving place still come back, with an empty spot id.
    if (row.spot_id && row.slug && row.name_ml && row.district) {
      entry.spots.push({
        id: row.spot_id,
        slug: row.slug,
        name_ml: row.name_ml,
        name_en: row.name_en,
        district: row.district,
        town: row.town,
        lat: row.lat,
        lng: row.lng,
        photo_path: null,
        verification: row.verification ?? "community_list",
        location_source: row.location_source,
        maps_url: row.maps_url,
      });
    }
    byDay.set(row.day, entry);
  }
  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
}
