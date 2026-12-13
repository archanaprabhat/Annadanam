"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { SpotCard as SpotCardType } from "@/lib/types";
import { estimateTravelMinutes, formatDistance, photoUrl, spotName } from "@/lib/utils";
import { cn } from "@/lib/utils";

const statusStyle = {
  open_now: { dot: "bg-brand-600", text: "text-brand-900" },
  later_today: { dot: "bg-brand-500", text: "text-ink" },
  upcoming: { dot: "bg-mute", text: "text-ink" },
  none: { dot: "bg-line", text: "text-mute" },
};

/**
 * Two calm placeholders for temples that do not have a photo yet. Most of the
 * seed list has no photo, so a card without an image is the normal case, not an
 * error. Real photos come from the submit form or the admin.
 */
const PLACEHOLDER_PHOTOS = [
  "/img/hero-dawn-1200.webp",
  "/img/temple-lamp-1200.webp",
  "/img/banana-leaf-1200.webp",
];

function placeholderPhoto(slug: string): string {
  let hash = 0;
  for (let index = 0; index < slug.length; index += 1) {
    hash = (hash * 31 + slug.charCodeAt(index)) % 997;
  }
  return PLACEHOLDER_PHOTOS[hash % PLACEHOLDER_PHOTOS.length] as string;
}

/**
 * Airbnb-style listing card: photo first, then name and distance, then place,
 * then meal and travel time. Hover only zooms the photo slightly, exactly like
 * a listing card. Nothing moves, no text changes weight, no arrow appears.
 */
export function SpotCard({ spot, priority = false }: { spot: SpotCardType; priority?: boolean }) {
  const locale = useLocale() as "ml" | "en";
  const t = useTranslations();
  const name = spotName(locale, spot);
  const style = statusStyle[spot.status ?? "none"];
  const statusText = spot.status ? t(`status.${spot.status}`) : t("status.no_meal");
  const photo = photoUrl(spot.photo_path) ?? placeholderPhoto(spot.slug);
  const travel =
    spot.distance_m !== undefined ? estimateTravelMinutes(spot.distance_m) : undefined;
  const meal = spot.meal ? t(`meal.${spot.meal}`) : null;

  return (
    <Link
      href={`/spot/${spot.slug}`}
      className="group block min-w-0"
    >
      <div className="relative aspect-square overflow-hidden rounded-[14px] bg-cream-100">
        <Image
          src={photo}
          alt=""
          fill
          priority={priority}
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
          className="object-cover transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.035]"
        />
        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-2.5 py-1 text-[10.5px] font-semibold text-ink shadow-sm backdrop-blur">
          <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
          {statusText}
        </span>
      </div>

      <div className="mt-2.5 min-w-0">
        <div className="flex min-w-0 items-baseline justify-between gap-3">
          <h3 className="min-w-0 truncate text-[15px] font-semibold leading-snug text-ink">
            {name}
          </h3>
          {spot.distance_m !== undefined && (
            <span className="shrink-0 text-[13px] font-semibold text-ink">
              {t("nearby.distance", { distance: formatDistance(spot.distance_m) })}
            </span>
          )}
        </div>

        <p className="mt-0.5 truncate text-[13px] leading-snug text-mute">
          {[spot.town, spot.district].filter(Boolean).join(", ")}
        </p>

        <p className="mt-1 flex min-w-0 items-center justify-between gap-2 text-[12.5px] leading-snug text-mute">
          <span className="truncate">{meal ?? t("status.no_meal")}</span>
          {travel !== undefined && travel > 0 && (
            <span className="shrink-0">{t("nearby.travelTime", { minutes: travel })}</span>
          )}
        </p>
      </div>
    </Link>
  );
}
