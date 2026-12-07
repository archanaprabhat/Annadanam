import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { SpecialEvent } from "@/lib/types";
import { describeEventWindow } from "@/lib/schedule";
import { formatDateRange, localized, spotName } from "@/lib/utils";
import { CalendarIcon, ClockIcon, MapPinIcon } from "./icons";

export async function SpecialThisWeek({ events }: { events: SpecialEvent[] }) {
  if (events.length === 0) return null;
  const locale = (await getLocale()) as "ml" | "en";
  const t = await getTranslations();
  const now = Date.now();

  return (
    <section id="week" className="container-page scroll-mt-24 py-14 sm:py-20">
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-end sm:justify-between sm:text-left">
        <div>
          <p className="section-kicker">
            <CalendarIcon className="h-3.5 w-3.5" />
            {t("week.eventBadge")}
          </p>
          <h2 className="section-title mt-3">{t("week.title")}</h2>
          <p className="section-subtitle mx-auto sm:mx-0">{t("week.subtitle")}</p>
        </div>
      </div>

      <div className="scroll-row mt-8">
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
              className="card lift group w-[300px] shrink-0 snap-start overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 border-b border-brand-100 bg-brand-50/70 px-5 py-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-800">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  {formatDateRange(event.starts_at, event.ends_at, locale)}
                </span>
                {running && (
                  <span className="badge bg-brand-700 text-white">{t("week.runningNow")}</span>
                )}
              </div>
              <div className="flex h-full flex-col p-5">
                <h3 className="line-clamp-2 font-display text-lg font-semibold leading-snug tracking-[-0.01em] text-ink">
                  {title}
                </h3>
                <Link
                  href={`/spot/${event.spot_slug}`}
                  className="mt-1.5 block text-sm font-medium text-brand-800 link-underline"
                >
                  {spotName(locale, spot)}
                </Link>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-mute">
                  <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                  {[event.town, event.district].filter(Boolean).join(", ")}
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-mute">
                  <ClockIcon className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                  {event.daily_start && event.daily_end && (
                    <>
                      {describeEventWindow(event, locale, t)}
                      <span aria-hidden>·</span>
                    </>
                  )}
                  <span className="font-medium text-brand-900">{t(`meal.${event.meal}`)}</span>
                </p>
                <Link
                  href={`/spot/${event.spot_slug}`}
                  className="btn-secondary mt-5 w-full text-xs"
                >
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
