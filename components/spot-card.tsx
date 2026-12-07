"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { SpotCard as SpotCardType } from "@/lib/types";
import { directionsUrl, formatDistance, formatIsoTime, spotName } from "@/lib/utils";
import { StatusBadge, VerificationBadge } from "./badges";
import { ArrowUpRightIcon, MapIcon, NavigationIcon } from "./icons";

export function SpotCard({ spot }: { spot: SpotCardType }) {
  const locale = useLocale() as "ml" | "en";
  const t = useTranslations();
  const name = spotName(locale, spot);
  const timeText =
    spot.next_start && spot.next_end
      ? spot.time_is_approx
        ? t("rule.approximate", {
            time: t("rule.timeRange", {
              start: formatIsoTime(spot.next_start, locale),
              end: formatIsoTime(spot.next_end, locale),
            }),
          })
        : t("rule.timeRange", {
            start: formatIsoTime(spot.next_start, locale),
            end: formatIsoTime(spot.next_end, locale),
          })
      : null;

  return (
    <article className="card lift group relative flex flex-col p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-700">
          {t(`spotType.${spot.type}`)}
        </span>
        <VerificationBadge verification={spot.verification} />
      </div>

      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-[19px] font-semibold leading-snug tracking-[-0.01em] text-ink">
            <Link
              href={`/spot/${spot.slug}`}
              className="rounded-sm transition-colors duration-150 hover:text-brand-700"
            >
              {/* Stretched link makes the whole card clickable. */}
              <span className="absolute inset-0 z-0" aria-hidden />
              {name}
            </Link>
          </h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-mute">
            <MapIcon className="h-3.5 w-3.5 text-brand-600" />
            {[spot.town, spot.district].filter(Boolean).join(", ")}
          </p>
        </div>
        <ArrowUpRightIcon className="mt-1 h-4 w-4 shrink-0 text-brand-700 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </div>

      {spot.status && (
        <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-2 rounded-[12px] bg-brand-50/80 px-3.5 py-2.5">
          <StatusBadge status={spot.status} />
          {spot.meal && (
            <span className="text-xs font-semibold text-ink">
              {t(`meal.${spot.meal}`)}
            </span>
          )}
          {timeText && <span className="text-xs text-mute">{timeText}</span>}
        </div>
      )}

      <div className="mt-auto flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-mute">
          <span>
            {spot.distance_m !== undefined
              ? t("nearby.distance", { distance: formatDistance(spot.distance_m) })
              : t("nearby.distanceAfterLocation")}
          </span>
          {spot.location_source === "town_centroid" && (
            <span className="badge bg-cream-100 text-mute">
              {t("nearby.locationApproximate")}
            </span>
          )}
        </div>
        <a
          href={directionsUrl(spot, locale)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary relative z-10 min-h-11 w-full justify-center px-4 text-xs sm:w-auto sm:shrink-0"
        >
          <NavigationIcon className="h-3.5 w-3.5" />
          {t("nearby.directions")}
        </a>
      </div>
    </article>
  );
}
