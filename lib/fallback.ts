import "server-only";

import type {
  EventRow,
  MealType,
  ScheduleRow,
  Verification,
} from "./supabase/database.types";
import type { PublicSpotRow, SpecialEvent, SpotCard, SpotDetail } from "./types";
import { LOCAL_CALENDAR } from "./calendar-data";
import { LOCAL_SPOTS, type LocalSchedule, type LocalSpot } from "./kannur-data";

/**
 * Local V0 dataset used when Supabase is not configured yet.
 *
 * The list is generated from the owner's Kannur CSV. Most pins are town
 * centroids, not claimed temple pins, so cards say "Location approximate".
 * The production dataset uses the geocoder and the owner fixes exact pins in
 * the admin.
 */
const spots: LocalSpot[] = LOCAL_SPOTS;

export type LocalStatus = {
  status: "open_now" | "later_today" | "upcoming";
  next_start: string;
  next_end: string;
  meal: MealType;
  time_is_approx: boolean;
};

const IST_OFFSET_MINUTES = 330;

function parts(date = new Date()) {
  const ist = new Date(date.getTime() + IST_OFFSET_MINUTES * 60_000);
  return {
    year: ist.getUTCFullYear(),
    month: ist.getUTCMonth(),
    date: ist.getUTCDate(),
    weekday: ist.getUTCDay(),
    minutes: ist.getUTCHours() * 60 + ist.getUTCMinutes(),
  };
}

function minutes(value: string): number {
  const [hours = 0, mins = 0] = value.split(":").map(Number);
  return hours * 60 + mins;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function dateKeyFromOffset(offset: number): string {
  const base = parts();
  const day = new Date(Date.UTC(base.year, base.month, base.date + offset));
  return `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}`;
}

function isoAt(offset: number, minutesOfDay: number): string {
  const base = parts();
  const day = new Date(Date.UTC(base.year, base.month, base.date + offset));
  return `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}T${pad(
    Math.floor(minutesOfDay / 60),
  )}:${pad(minutesOfDay % 60)}:00+05:30`;
}

function nthOfMonth(day: number): number {
  return Math.ceil(day / 7);
}

function matchesNth(schedule: LocalSchedule, offset: number): boolean {
  const base = parts();
  const day = new Date(Date.UTC(base.year, base.month, base.date + offset));
  if (!(schedule.days_of_week ?? []).includes(day.getUTCDay())) return false;
  if (schedule.nth === -1) {
    const next = new Date(day.getTime() + 7 * 86_400_000);
    return next.getUTCMonth() !== day.getUTCMonth();
  }
  return nthOfMonth(day.getUTCDate()) === schedule.nth;
}

/** Match a recurring rule against one civil day key (YYYY-MM-DD, IST). */
export function scheduleMatchesDay(schedule: LocalSchedule, dayKey: string): boolean {
  const day = new Date(`${dayKey}T12:00:00+05:30`);
  if (Number.isNaN(day.getTime())) return false;
  const weekday = day.getUTCDay();
  const dayOfMonth = day.getUTCDate();
  const cal = LOCAL_CALENDAR[dayKey];

  switch (schedule.kind) {
    case "daily":
      break;
    case "weekly":
      if (!(schedule.days_of_week ?? []).includes(weekday)) return false;
      break;
    case "monthly_date":
      if (dayOfMonth !== schedule.day_of_month) return false;
      break;
    case "monthly_nth_weekday": {
      if (!(schedule.days_of_week ?? []).includes(weekday)) return false;
      if (schedule.nth === -1) {
        const next = new Date(day.getTime() + 7 * 86_400_000);
        if (next.getUTCMonth() === day.getUTCMonth()) return false;
      } else if (nthOfMonth(dayOfMonth) !== schedule.nth) {
        return false;
      }
      break;
    }
    case "malayalam_date":
      if (!cal || cal.ml_day !== schedule.ml_day) return false;
      break;
    case "nakshathra":
      if (!cal || cal.nakshathra !== schedule.nakshathra) return false;
      break;
  }

  if (schedule.season) {
    if (!cal) return false;
    if ( schedule.season === "karkidakam" && !cal.is_karkidakam) return false;
    if (schedule.season === "mandalakalam" && !cal.is_mandalakalam) return false;
    if (schedule.season === "navaratri" && !cal.is_navaratri) return false;
  }
  return true;
}

function matches(schedule: LocalSchedule, offset: number): boolean {
  return scheduleMatchesDay(schedule, dateKeyFromOffset(offset));
}

export function statusForSchedules(schedules: LocalSchedule[]): LocalStatus | null {
  const now = parts();
  let best: { offset: number; schedule: LocalSchedule; start: number; end: number } | null = null;

  for (const schedule of schedules) {
    const start = minutes(schedule.start_time);
    const end = minutes(schedule.end_time);
    for (let offset = 0; offset <= 45; offset += 1) {
      if (!matches(schedule, offset)) continue;
      // A window that already ended today is not "upcoming today"; move on.
      if (offset === 0 && now.minutes > end) continue;
      const candidate = { offset, schedule, start, end };
      if (!best || offset < best.offset || (offset === best.offset && start < best.start)) {
        best = candidate;
      }
      break;
    }
  }

  if (!best) return null;
  const { offset, schedule, start, end } = best;
  const openNow = offset === 0 && now.minutes >= start && now.minutes <= end;
  const laterToday = offset === 0 && now.minutes < start;

  return {
    status: openNow ? "open_now" : laterToday ? "later_today" : "upcoming",
    next_start: isoAt(offset, start),
    next_end: isoAt(offset, end),
    meal: schedule.meal,
    time_is_approx: schedule.time_is_approx,
  };
}

function verificationOf(spot: LocalSpot): Verification {
  return spot.verification;
}

export function fallbackSpots(district?: string): PublicSpotRow[] {
  return spots
    .filter((spot) => !district || spot.district === district)
    .map((spot) => ({
      id: `fallback-${spot.slug}`,
      slug: spot.slug,
      name_ml: spot.name_ml,
      name_en: spot.name_en,
      district: spot.district,
      town: spot.town,
      lat: spot.lat,
      lng: spot.lng,
      verification: verificationOf(spot),
      photo_path: null,
      location_source: spot.location_source,
    }));
}

export function fallbackStatuses(ids: string[]): Map<string, LocalStatus> {
  const wanted = new Set(ids);
  const result = new Map<string, LocalStatus>();
  for (const spot of spots) {
    const id = `fallback-${spot.slug}`;
    if (!wanted.has(id)) continue;
    const status = statusForSchedules(spot.schedules);
    if (status) result.set(id, status);
  }
  return result;
}

function haversineMetres(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const earth = 6_371_000;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(earth * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function fallbackNearby(lat: number, lng: number, radius: number): SpotCard[] {
  return spots
    .map((spot) => {
      const distance = haversineMetres(lat, lng, spot.lat, spot.lng);
      const status = statusForSchedules(spot.schedules);
      return {
        id: `fallback-${spot.slug}`,
        slug: spot.slug,
        name_ml: spot.name_ml,
        name_en: spot.name_en,
        district: spot.district,
        town: spot.town,
        lat: spot.lat,
        lng: spot.lng,
        photo_path: null,
        distance_m: distance,
        verification: verificationOf(spot),
        location_source: spot.location_source,
        ...(status ?? {}),
      } satisfies SpotCard;
    })
    .filter((spot) => (spot.distance_m ?? Infinity) <= radius)
    .sort((a, b) => {
      const rank = (value?: string) =>
        value === "open_now" ? 0 : value === "later_today" ? 1 : value === "upcoming" ? 2 : 3;
      return rank(a.status) - rank(b.status) || (a.distance_m ?? 0) - (b.distance_m ?? 0);
    })
    .slice(0, 100);
}

function scheduleRows(spot: LocalSpot): ScheduleRow[] {
  return spot.schedules.map((schedule, index) => ({
    id: `fallback-${spot.slug}-rule-${index + 1}`,
    spot_id: `fallback-${spot.slug}`,
    kind: schedule.kind,
    days_of_week: schedule.days_of_week ?? null,
    nth: schedule.nth ?? null,
    day_of_month: schedule.day_of_month ?? null,
    ml_day: schedule.ml_day ?? null,
    nakshathra: schedule.nakshathra ?? null,
    season: schedule.season ?? null,
    start_time: schedule.start_time,
    end_time: schedule.end_time,
    time_is_approx: schedule.time_is_approx,
    meal: schedule.meal,
    note_ml: schedule.note_ml ?? null,
    note_en: schedule.note_en ?? null,
    valid_from: null,
    valid_until: null,
  }));
}

function eventRows(spot: LocalSpot): EventRow[] {
  if (spot.slug === "kunnathoorpadi-sree-muthappan-madapura") {
    return [
      {
        id: "fallback-kunnathoorpadi-event-lunch",
        spot_id: `fallback-${spot.slug}`,
        title_ml: "ഉത്സവ വിരുന്ന്",
        title_en: "Festival meal",
        starts_at: "2026-12-18T00:00:00+05:30",
        ends_at: "2027-01-16T00:00:00+05:30",
        daily_start: "12:00",
        daily_end: "14:30",
        meal: "lunch",
        is_closure: false,
        note_ml: null,
        note_en: null,
      },
    ];
  }
  if (spot.slug === "puravoor-sree-lakshminarasimha-swami-temple") {
    return [
      {
        id: "fallback-puravoor-event",
        spot_id: `fallback-${spot.slug}`,
        title_ml: "ഉത്സവം",
        title_en: "Festival",
        starts_at: "2026-12-08T00:00:00+05:30",
        ends_at: "2026-12-14T00:00:00+05:30",
        daily_start: "12:00",
        daily_end: "14:30",
        meal: "lunch",
        is_closure: false,
        note_ml: null,
        note_en: null,
      },
    ];
  }
  return [];
}

export function fallbackSpotDetail(slug: string): SpotDetail | null {
  const spot = spots.find((item) => item.slug === slug);
  if (!spot) return null;
  return {
    id: `fallback-${spot.slug}`,
    slug: spot.slug,
    name_ml: spot.name_ml,
    name_en: spot.name_en,
    district: spot.district,
    town: spot.town,
    lat: spot.lat,
    lng: spot.lng,
    verification: verificationOf(spot),
    photo_path: null,
    location_source: spot.location_source,
    maps_url: null,
    address_ml: null,
    address_en: null,
    phone: null,
    description_ml: spot.description_ml ?? null,
    description_en: spot.description_en ?? null,
    source_note: "Local V0 dataset; town-centroid pin until the owner places it.",
    verified_at: null,
    schedules: scheduleRows(spot),
    events: eventRows(spot),
  };
}

export function fallbackSpecialEvents(): SpecialEvent[] {
  const now = Date.now();
  const end = now + 7 * 86_400_000;
  return spots
    .flatMap((spot) => eventRows(spot))
    .filter((event) => {
      const starts = Date.parse(event.starts_at);
      const ends = Date.parse(event.ends_at);
      return ends >= now && starts <= end;
    })
    .map((event) => {
      const spot = spots.find((item) => `fallback-${item.slug}` === event.spot_id);
      return {
        id: event.id,
        spot_id: event.spot_id,
        spot_slug: spot?.slug ?? "",
        spot_name_ml: spot?.name_ml ?? "",
        spot_name_en: spot?.name_en ?? null,
        district: spot?.district ?? "Kannur",
        town: spot?.town ?? null,
        title_ml: event.title_ml,
        title_en: event.title_en,
        starts_at: event.starts_at,
        ends_at: event.ends_at,
        daily_start: event.daily_start,
        daily_end: event.daily_end,
        meal: event.meal,
        note_ml: event.note_ml,
        note_en: event.note_en,
      } satisfies SpecialEvent;
    });
}

export type LocalCalendarEntry = {
  day: string;
  ml_month: number;
  ml_day: number;
  nakshathra: string;
  spots: SpotCard[];
};

/**
 * One row per day in the range, with the local spots that serve food that day.
 * Only used when Supabase is not configured. The page hides the Gregorian
 * month boundary, so pass a focused range.
 */
export function fallbackCalendar(from: string, to: string): LocalCalendarEntry[] {
  const days: LocalCalendarEntry[] = [];
  const start = new Date(`${from}T12:00:00+05:30`);
  const end = new Date(`${to}T12:00:00+05:30`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return days;

  for (let cursor = start; cursor <= end; cursor = new Date(cursor.getTime() + 86_400_000)) {
    const key = cursor.toISOString().slice(0, 10);
    const cal = LOCAL_CALENDAR[key];
    if (!cal) continue;
    const serving = spots
      .filter((spot) => spot.schedules.some((schedule) => scheduleMatchesDay(schedule, key)))
      .map((spot) => ({
        id: `fallback-${spot.slug}`,
        slug: spot.slug,
        name_ml: spot.name_ml,
        name_en: spot.name_en,
        district: spot.district,
        town: spot.town,
        lat: spot.lat,
        lng: spot.lng,
        photo_path: null,
        verification: verificationOf(spot),
        location_source: spot.location_source,
      })) satisfies SpotCard[];
    days.push({
      day: key,
      ml_month: cal.ml_month,
      ml_day: cal.ml_day,
      nakshathra: cal.nakshathra,
      spots: serving,
    });
  }
  return days;
}
