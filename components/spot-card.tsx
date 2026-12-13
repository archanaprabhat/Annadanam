"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { SpotCard as SpotCardType } from "@/lib/types";
import { cn, estimateTravelMinutes, formatDistance, spotName } from "@/lib/utils";
import { ArrowRightIcon } from "./icons";

const statusStyle = {
  open_now: { dot: "bg-brand-600", text: "text-brand-800" },
  later_today: { dot: "bg-brand-500", text: "text-ink" },
  upcoming: { dot: "bg-mute", text: "text-mute" },
  none: { dot: "bg-line", text: "text-mute" },
};

/**
 * Quiet row: the list is for choosing a place, not reading its whole record.
 * Time, meal, verification and the approximate-pin note live on the detail page.
 */
export function SpotCard({
  spot,
  active = false,
  onSelect,
}: {
  spot: SpotCardType;
  active?: boolean;
  onSelect?: (id: string) => void;
}) {
  const locale = useLocale() as "ml" | "en";
  const t = useTranslations();
  const name = spotName(locale, spot);
  const style = statusStyle[spot.status ?? "none"];
  const statusText = spot.status ? t(`status.${spot.status}`) : t("status.no_meal");
  const travel =
    spot.distance_m !== undefined ? estimateTravelMinutes(spot.distance_m) : undefined;

  const body = (
    <>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
          <span
            className={cn(
              "text-[10.5px] font-semibold uppercase tracking-[0.08em]",
              style.text,
            )}
          >
            {statusText}
          </span>
        </div>

        <div className="mt-1.5 flex min-w-0 items-center gap-1">
          <h3 className="spot-name min-w-0 truncate font-display text-[19px] leading-snug text-ink transition-colors duration-200 group-hover:text-brand-900">
            {name}
          </h3>
          <ArrowRightIcon className="spot-arrow h-3.5 w-3.5 shrink-0 -translate-x-1 text-brand-700 opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
        </div>

        <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-mute">
          <span className="min-w-0 flex-1 truncate">
            {[spot.town, spot.district].filter(Boolean).join(", ")}
          </span>
          {spot.distance_m !== undefined && (
            <>
              <span aria-hidden>·</span>
              <span className="shrink-0">
                {t("nearby.distance", { distance: formatDistance(spot.distance_m) })}
              </span>
            </>
          )}
          {travel !== undefined && travel > 0 && (
            <>
              <span aria-hidden>·</span>
              <span className="shrink-0">{t("nearby.travelTime", { minutes: travel })}</span>
            </>
          )}
        </p>
      </div>
      <span className="sr-only">{t("spot.details")}</span>
    </>
  );

  if (onSelect) {
    return (
      <button
        type="button"
        onClick={() => onSelect(spot.id)}
        className={cn(
          "spot-card group flex w-full min-w-0 items-center overflow-hidden rounded-[14px] border bg-surface px-4 py-4 text-left transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft",
          active ? "border-brand-600 ring-1 ring-brand-600" : "border-line",
        )}
      >
        {body}
      </button>
    );
  }

  return (
    <Link
      href={`/spot/${spot.slug}`}
      className={cn(
        "spot-card group flex w-full min-w-0 items-center overflow-hidden rounded-[14px] border bg-surface px-4 py-4 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft",
        active ? "border-brand-600 ring-1 ring-brand-600" : "border-line",
      )}
    >
      {body}
    </Link>
  );
}
