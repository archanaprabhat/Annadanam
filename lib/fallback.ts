import "server-only";

import type {
  EventRow,
  MealType,
  ScheduleRow,
  SpotType,
  Verification,
} from "./supabase/database.types";
import type { PublicSpotRow, SpecialEvent, SpotCard, SpotDetail } from "./types";

/**
 * Local V0 dataset used when Supabase is not configured yet.
 *
 * The coordinates are deliberately town-centroid approximations, not claimed
 * temple pins. They make distance sorting work in the demo; the production
 * dataset uses the geocoder and the owner fixes exact pins in the admin.
 */
type LocalSchedule = {
  kind: ScheduleRow["kind"];
  days_of_week?: number[];
  nth?: number;
  day_of_month?: number;
  ml_day?: number;
  nakshathra?: string;
  tithi?: number;
  paksha?: string;
  start_time: string;
  end_time: string;
  time_is_approx: boolean;
  meal: MealType;
  note_ml?: string | null;
  note_en?: string | null;
};

type LocalSpot = {
  slug: string;
  name_ml: string;
  name_en: string;
  type: SpotType;
  district: string;
  town: string;
  lat: number;
  lng: number;
  verification: Verification;
  schedules: LocalSchedule[];
  description_ml?: string;
  description_en?: string;
};

const spots: LocalSpot[] = [
  {
    slug: "cherukunnu-sree-annapoorneshwari-temple",
    name_ml: "ചെറുകുന്ന് ശ്രീ അന്നപൂർണേശ്വരി ക്ഷേത്രം",
    name_en: "Cherukunnu Sree Annapoorneshwari Temple",
    type: "temple",
    district: "Kannur",
    town: "Cherukunnu",
    lat: 11.9973,
    lng: 75.2954,
    verification: "community_list",
    description_ml: "ചെറുകുന്ന് അന്നപൂർണേശ്വരി ക്ഷേത്രത്തിൽ ദിവസേന ഉച്ചയ്ക്കും രാത്രിയിലും അന്നദാനം നടക്കുന്നു.",
    description_en: "Daily annadanam at Cherukunnu Annapoorneshwari Temple, at lunch and dinner.",
    schedules: [
      {
        kind: "daily",
        start_time: "12:45",
        end_time: "14:00",
        time_is_approx: true,
        meal: "lunch",
      },
      {
        kind: "daily",
        start_time: "19:45",
        end_time: "21:00",
        time_is_approx: true,
        meal: "dinner",
      },
    ],
  },
  {
    slug: "kanjirangad-sree-vaidyanatha-temple",
    name_ml: "കാഞ്ഞിരങ്ങാട് ശ്രീ വൈദ്യനാഥ ക്ഷേത്രം",
    name_en: "Kanjirangad Sree Vaidyanatha Temple",
    type: "temple",
    district: "Kannur",
    town: "Kanjirangad",
    lat: 12.05,
    lng: 75.37,
    verification: "community_list",
    schedules: [
      {
        kind: "weekly",
        days_of_week: [0],
        start_time: "12:00",
        end_time: "14:30",
        time_is_approx: true,
        meal: "kanji",
        note_ml: "ഔഷധക്കഞ്ഞി",
        note_en: "Medicinal kanji",
      },
    ],
  },
  {
    slug: "echur-mahadeva-temple",
    name_ml: "ഏച്ചൂർ മഹാദേവക്ഷേത്രം",
    name_en: "Echur Mahadeva Temple",
    type: "temple",
    district: "Kannur",
    town: "Echur",
    lat: 11.901,
    lng: 75.4458,
    verification: "community_list",
    schedules: [
      {
        kind: "monthly_nth_weekday",
        days_of_week: [0],
        nth: 1,
        start_time: "12:00",
        end_time: "14:30",
        time_is_approx: true,
        meal: "lunch",
      },
    ],
  },
  {
    slug: "thuravoor-narasimha-swami-temple",
    name_ml: "തുറവൂർ നരസിംഹ സ്വാമി ക്ഷേത്രം",
    name_en: "Thuravoor Narasimha Swami Temple",
    type: "temple",
    district: "Kannur",
    town: "Thuravoor",
    lat: 11.98,
    lng: 75.35,
    verification: "community_list",
    schedules: [
      {
        kind: "nakshathra",
        nakshathra: "thiruvonam",
        start_time: "12:00",
        end_time: "14:30",
        time_is_approx: true,
        meal: "lunch",
      },
    ],
  },
  {
    slug: "pinarayi-vairighataka-bhagavathi-temple",
    name_ml: "പിണറായി വൈരിഘാതക ഭഗവതി ക്ഷേത്രം",
    name_en: "Pinarayi Vairighataka Bhagavathi Temple",
    type: "temple",
    district: "Kannur",
    town: "Pinarayi",
    lat: 11.8103,
    lng: 75.4948,
    verification: "community_list",
    schedules: [
      {
        kind: "malayalam_date",
        ml_day: 1,
        start_time: "12:00",
        end_time: "14:30",
        time_is_approx: true,
        meal: "lunch",
      },
    ],
  },
  {
    slug: "meenkulam-sree-krishna-temple",
    name_ml: "മീൻകുളം ശ്രീ കൃഷ്ണ ക്ഷേത്രം",
    name_en: "Meenkulam Sree Krishna Temple",
    type: "temple",
    district: "Kannur",
    town: "Kadalayi",
    lat: 11.8439,
    lng: 75.402,
    verification: "community_list",
    schedules: [],
  },
  {
    slug: "cherukunnu-kundile-valappil",
    name_ml: "ചെറുകുന്ന് കുണ്ടിലെ വലപ്പിൽ",
    name_en: "Cherukunnu Kundile Valappil",
    type: "temple",
    district: "Kannur",
    town: "Cherukunnu",
    lat: 11.9973,
    lng: 75.2954,
    verification: "community_list",
    schedules: [],
  },
  {
    slug: "parassinikkadavu-muthappan-temple",
    name_ml: "പരശിനിക്കടവ് മുത്തപ്പൻ ക്ഷേത്രം",
    name_en: "Parassinikkadavu Muthappan Temple",
    type: "temple",
    district: "Kannur",
    town: "Parassinikkadavu",
    lat: 11.9827,
    lng: 75.4015,
    verification: "community_list",
    description_ml: "പരശിനിക്കടവ് മുത്തപ്പൻ ക്ഷേത്രത്തിൽ ദിവസേന ഉച്ചയ്ക്കും രാത്രിയിലും അന്നദാനം നടക്കുന്നു.",
    description_en: "Daily annadanam at Parassinikkadavu Muthappan Temple.",
    schedules: [
      {
        kind: "daily",
        start_time: "12:00",
        end_time: "14:30",
        time_is_approx: true,
        meal: "lunch",
      },
      {
        kind: "daily",
        start_time: "19:00",
        end_time: "21:00",
        time_is_approx: true,
        meal: "dinner",
      },
    ],
  },
  {
    slug: "kunnathoorpadi-muthappan",
    name_ml: "കുന്നത്തൂർപ്പാടി മുത്തപ്പൻ",
    name_en: "Kunnathoorpadi Muthappan",
    type: "temple",
    district: "Kannur",
    town: "Kunnathoorpadi",
    lat: 12.05,
    lng: 75.45,
    verification: "community_list",
    schedules: [],
  },
  {
    slug: "puravoor-lakshmi-narasimha-temple",
    name_ml: "പുരവൂർ ലക്ഷ്മി നരസിംഹ ക്ഷേത്രം",
    name_en: "Puravoor Lakshmi Narasimha Temple",
    type: "temple",
    district: "Kannur",
    town: "Puravoor",
    lat: 11.9264,
    lng: 75.4607,
    verification: "community_list",
    schedules: [],
  },
  {
    slug: "vadeswaram",
    name_ml: "വടേശ്വരം",
    name_en: "Vadeswaram",
    type: "temple",
    district: "Kannur",
    town: "Vadeswaram",
    lat: 12.03,
    lng: 75.36,
    verification: "community_list",
    schedules: [],
  },
  {
    slug: "payyannur-aradhana-mahotsavam",
    name_ml: "പയ്യന്നൂർ ആരാധന മഹോത്സവം",
    name_en: "Payyannur Aradhana Mahotsavam",
    type: "temple",
    district: "Kannur",
    town: "Payyannur",
    lat: 12.1486,
    lng: 75.2939,
    verification: "community_list",
    schedules: [],
  },
];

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

function matches(schedule: LocalSchedule, offset: number): boolean {
  const base = parts();
  const day = new Date(Date.UTC(base.year, base.month, base.date + offset));
  switch (schedule.kind) {
    case "daily":
      return true;
    case "weekly":
      return (schedule.days_of_week ?? []).includes(day.getUTCDay());
    case "monthly_date":
      return day.getUTCDate() === schedule.day_of_month;
    case "monthly_nth_weekday":
      return matchesNth(schedule, offset);
    default:
      // nakshathra / malayalam_date / tithi need the calendar table. Keep the
      // spot in the list but leave its status to the real database.
      return false;
  }
}

export type LocalStatus = {
  status: "open_now" | "later_today" | "upcoming";
  next_start: string;
  next_end: string;
  meal: MealType;
  time_is_approx: boolean;
};

export function statusForSchedules(schedules: LocalSchedule[]): LocalStatus | null {
  const now = parts();
  let best: { offset: number; schedule: LocalSchedule; start: number; end: number } | null = null;

  for (const schedule of schedules) {
    const start = minutes(schedule.start_time);
    const end = minutes(schedule.end_time);
    for (let offset = 0; offset <= 31; offset += 1) {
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

export function fallbackSpots(district?: string): PublicSpotRow[] {
  return spots
    .filter((spot) => !district || spot.district === district)
    .map((spot) => ({
      id: `fallback-${spot.slug}`,
      slug: spot.slug,
      name_ml: spot.name_ml,
      name_en: spot.name_en,
      type: spot.type,
      district: spot.district,
      town: spot.town,
      lat: spot.lat,
      lng: spot.lng,
      verification: spot.verification,
      photo_path: null,
      location_source: "town_centroid",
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
        type: spot.type,
        district: spot.district,
        town: spot.town,
        lat: spot.lat,
        lng: spot.lng,
        distance_m: distance,
        verification: spot.verification,
        location_source: "town_centroid",
        ...(status ?? {}),
      } satisfies SpotCard;
    })
    .filter((spot) => (spot.distance_m ?? Infinity) <= radius)
    .sort((a, b) => {
      const rank = (value?: string) =>
        value === "open_now" ? 0 : value === "later_today" ? 1 : value === "upcoming" ? 2 : 3;
      return rank(a.status) - rank(b.status) || (a.distance_m ?? 0) - (b.distance_m ?? 0);
    })
    .slice(0, 30);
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
    tithi: schedule.tithi ?? null,
    paksha: schedule.paksha ?? null,
    season: null,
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
  if (spot.slug === "kunnathoorpadi-muthappan") {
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
  if (spot.slug === "puravoor-lakshmi-narasimha-temple") {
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
    type: spot.type,
    district: spot.district,
    town: spot.town,
    lat: spot.lat,
    lng: spot.lng,
    verification: spot.verification,
    photo_path: null,
    location_source: "town_centroid",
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
