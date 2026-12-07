"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { SpotCard as SpotCardType } from "@/lib/types";
import { directionsUrl, formatDistance, formatIsoTime, spotName } from "@/lib/utils";
import { StatusBadge, VerificationBadge } from "./badges";
import { ClockIcon, MapPinIcon, NavigationIcon } from "./icons";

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
    <article className="card animate-fade-in p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={`/spot/${spot.slug}`}
            className="block rounded-md text-base font-bold leading-snug text-stone-900 hover:text-brand-800"
          >
            {name}
          </Link>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500">
            <span>{t(`spotType.${spot.type}`)}</span>
            {spot.town && (
              <>
                <span aria-hidden>·</span>
                <span>{spot.town}</span>
              </>
            )}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {spot.status && <StatusBadge status={spot.status} />}
          <VerificationBadge verification={spot.verification} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-stone-700">
        <span className="inline-flex items-center gap-1 font-medium">
          <MapPinIcon className="h-4 w-4 text-brand-700" />
          {spot.distance_m !== undefined
            ? t("nearby.distance", { distance: formatDistance(spot.distance_m) })
            : t("nearby.distanceAfterLocation")}
        </span>
        {spot.meal && (
          <span className="inline-flex items-center gap-1">
            <span className="font-medium">{t(`meal.${spot.meal}`)}</span>
            {spot.next_start && spot.next_end && (
              <>
                <span aria-hidden>·</span>
                <ClockIcon className="h-4 w-4 text-stone-400" />
                <span>{timeText}</span>
              </>
            )}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
        <span className="text-xs text-stone-500">
          {spot.location_source === "town_centroid" ? t("nearby.locationApproximate") : null}
        </span>
        <a
          href={directionsUrl(spot, locale)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary min-h-11 px-3 text-xs"
        >
          <NavigationIcon className="h-4 w-4" />
          {t("nearby.directions")}
        </a>
      </div>
    </article>
  );
}
