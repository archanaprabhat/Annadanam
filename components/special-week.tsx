import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { SpecialEvent } from "@/lib/types";
import { describeEventWindow } from "@/lib/schedule";
import { formatDateRange, localized, spotName } from "@/lib/utils";
import { ClockIcon, MapPinIcon } from "./icons";

export async function SpecialThisWeek({ events }: { events: SpecialEvent[] }) {
  if (events.length === 0) return null;
  const locale = (await getLocale()) as "ml" | "en";
  const t = await getTranslations();
  const now = Date.now();

  return (
    <section className="container-page py-8">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="section-title">{t("week.title")}</h2>
          <p className="section-subtitle">{t("week.subtitle")}</p>
        </div>
      </div>
      <div className="scroll-row mt-4">
        {events.map((event) => {
          const title = localized(locale, event.title_ml, event.title_en) || t("week.eventBadge");
          const spot = {
            name_ml: event.spot_name_ml,
            name_en: event.spot_name_en,
          };
          const running = Date.parse(event.starts_at) <= now && Date.parse(event.ends_at) >= now;
          return (
            <article
              key={event.id}
              className="card w-[280px] shrink-0 snap-start overflow-hidden"
            >
              <div className="h-1.5 bg-gradient-to-r from-brand-600 via-orange-400 to-amber-300" />
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="badge bg-brand-50 text-brand-900">{t("week.eventBadge")}</span>
                  {running && (
                    <span className="badge bg-emerald-100 text-emerald-800">
                      {t("week.runningNow")}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 line-clamp-2 text-base font-bold leading-snug">{title}</h3>
                <Link
                  href={`/spot/${event.spot_slug}`}
                  className="mt-1 block text-sm font-medium text-brand-800 hover:underline"
                >
                  {spotName(locale, spot)}
                </Link>
                <p className="mt-2 flex items-center gap-1 text-xs text-stone-600">
                  <MapPinIcon className="h-4 w-4 shrink-0" />
                  {[event.town, event.district].filter(Boolean).join(", ")}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-stone-600">
                  <ClockIcon className="h-4 w-4 shrink-0" />
                  {formatDateRange(event.starts_at, event.ends_at, locale)}
                  {event.daily_start && event.daily_end
                    ? ` · ${describeEventWindow(event, locale, t)}`
                    : ""}
                </p>
                <p className="mt-1 text-xs font-medium text-stone-700">{t(`meal.${event.meal}`)}</p>
                <Link href={`/spot/${event.spot_slug}`} className="btn-secondary mt-3 w-full text-xs">
                  {t("week.viewSpot")}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
