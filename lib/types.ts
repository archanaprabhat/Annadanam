import type {
  EventRow,
  MealType,
  NearbySpotRow,
  ScheduleRow,
  Verification,
} from "./supabase/database.types";

export type PublicSpotRow = {
  id: string;
  slug: string;
  name_ml: string;
  name_en: string | null;
  district: string;
  town: string | null;
  lat: number | null;
  lng: number | null;
  verification: Verification;
  photo_path: string | null;
  location_source: string | null;
  maps_url?: string | null;
};

export type SpotCard = {
  id: string;
  slug: string;
  name_ml: string;
  name_en: string | null;
  district: string;
  town: string | null;
  lat: number | null;
  lng: number | null;
  photo_path?: string | null;
  distance_m?: number;
  verification: Verification;
  location_source: string | null;
  maps_url?: string | null;
  status?: "open_now" | "later_today" | "upcoming";
  next_start?: string;
  next_end?: string;
  meal?: MealType;
  time_is_approx?: boolean;
};

export type SpecialEvent = {
  id: string;
  spot_id: string;
  spot_slug: string;
  spot_name_ml: string;
  spot_name_en: string | null;
  district: string;
  town: string | null;
  title_ml: string | null;
  title_en: string | null;
  starts_at: string;
  ends_at: string;
  daily_start: string | null;
  daily_end: string | null;
  meal: MealType;
  note_ml: string | null;
  note_en: string | null;
};

export type SpotDetail = PublicSpotRow & {
  address_ml: string | null;
  address_en: string | null;
  phone: string | null;
  description_ml: string | null;
  description_en: string | null;
  source_note: string | null;
  verified_at: string | null;
  schedules: ScheduleRow[];
  events: EventRow[];
};

export type StatusInfo = {
  status: "open_now" | "later_today" | "upcoming";
  next_start: string;
  next_end: string;
  meal: MealType;
  time_is_approx: boolean;
};

export function nearbyToCard(row: NearbySpotRow): SpotCard {
  return {
    id: row.id,
    slug: row.slug,
    name_ml: row.name_ml,
    name_en: row.name_en,
    district: row.district,
    town: row.town,
    lat: row.lat,
    lng: row.lng,
    distance_m: row.distance_m,
    verification: row.verification,
    location_source: row.location_source,
    maps_url: row.maps_url ?? null,
    status: row.status,
    next_start: row.next_start,
    next_end: row.next_end,
    meal: row.meal,
    time_is_approx: row.time_is_approx,
  };
}
