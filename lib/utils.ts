import type { AppLocale } from "@/i18n/routing";
import { getSupabaseEnv } from "./supabase/config";
import type { SpotCard, SpotDetail } from "./types";

export function localized(
  locale: AppLocale,
  ml: string | null | undefined,
  en: string | null | undefined,
): string {
  if (locale === "ml") return ml || en || "";
  return en || ml || "";
}

export function spotName(
  locale: AppLocale,
  spot: { name_ml: string; name_en: string | null },
): string {
  return localized(locale, spot.name_ml, spot.name_en);
}

export function localeTag(locale: AppLocale): string {
  return locale === "ml" ? "ml-IN" : "en-IN";
}

export function formatDistance(distanceMetres: number): string {
  const km = distanceMetres / 1000;
  if (km < 1) return km.toFixed(1);
  return km.toFixed(km < 10 ? 1 : 0);
}

export function formatDate(value: string, locale: AppLocale): string {
  return new Intl.DateTimeFormat(localeTag(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export function formatDateRange(
  startsAt: string,
  endsAt: string,
  locale: AppLocale,
): string {
  const formatter = new Intl.DateTimeFormat(localeTag(locale), {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
  return `${formatter.format(new Date(startsAt))} – ${formatter.format(new Date(endsAt))}`;
}

export function formatTime(time: string, locale: AppLocale): string {
  const normalised = time.length === 5 ? `${time}:00` : time;
  return new Intl.DateTimeFormat(localeTag(locale), {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(`2000-01-01T${normalised}+05:30`));
}

export function formatIsoTime(value: string, locale: AppLocale): string {
  return new Intl.DateTimeFormat(localeTag(locale), {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export function formatDateTime(value: string, locale: AppLocale): string {
  return new Intl.DateTimeFormat(localeTag(locale), {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

/**
 * Directions use the pin only when it is a useful pin. Town-centroid pins are
 * deliberately searched by name instead of sending someone to the town centre.
 */
export function directionsUrl(
  spot: Pick<SpotCard, "name_ml" | "name_en" | "town" | "district" | "lat" | "lng" | "location_source">,
  locale: AppLocale,
): string {
  const name = spotName(locale, spot);
  if (
    spot.lat !== null &&
    spot.lng !== null &&
    spot.location_source !== "town_centroid"
  ) {
    return `https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}`;
  }
  const query = [name, spot.town, spot.district, "Kerala", "India"].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function mapsSearchUrl(spot: Pick<SpotDetail, "name_ml" | "name_en" | "town" | "district">, locale: AppLocale): string {
  const query = [spotName(locale, spot), spot.town, spot.district, "Kerala", "India"]
    .filter(Boolean)
    .join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/**
 * A deliberately simple travel-time estimate. It is not Google's traffic model:
 * short trips average ~24 km/h on Kerala roads, longer trips pick up speed.
 * Always present it as an estimate, never as a promise.
 */
export function estimateTravelMinutes(distanceMetres: number): number {
  const km = distanceMetres / 1000;
  if (!Number.isFinite(km) || km <= 0) return 0;
  const speed = km <= 5 ? 22 : km <= 15 ? 32 : 42;
  return Math.max(2, Math.round((km / speed) * 60));
}

export function photoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const env = getSupabaseEnv();
  if (!env) return null;
  return `${env.url}/storage/v1/object/public/spot-photos/${path}`;
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export function timeAgo(date: string, locale: AppLocale): string {
  const rtf = new Intl.RelativeTimeFormat(localeTag(locale), { numeric: "auto" });
  const days = Math.round((Date.parse(date) - Date.now()) / 86_400_000);
  if (Math.abs(days) < 1) {
    const hours = Math.round((Date.parse(date) - Date.now()) / 3_600_000);
    return rtf.format(hours, "hour");
  }
  return rtf.format(days, "day");
}
