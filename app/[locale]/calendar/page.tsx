import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getServingCalendar, type CalendarDay } from "@/lib/data";
import { cn } from "@/lib/utils";
import { alternatesForLocale } from "@/lib/seo";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SpotCard } from "@/components/spot-card";
import { ArrowRightIcon, CalendarIcon, LeafIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "calendar" });
  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: alternatesForLocale(locale, "/calendar"),
  };
}

const pad = (value: number) => String(value).padStart(2, "0");

/** Read ?month=YYYY-MM, defaulting to the current month in IST. */
function monthFrom(value: string | undefined): { year: number; month: number } {
  const match = value?.match(/^(\d{4})-(\d{2})$/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (month >= 1 && month <= 12) return { year, month };
  }
  const now = new Date(Date.now() + 330 * 60_000);
  return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
}

function shiftMonth(year: number, month: number, by: number): string {
  const date = new Date(Date.UTC(year, month - 1 + by, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

function todayKey(): string {
  const now = new Date(Date.now() + 330 * 60_000);
  return `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`;
}

export default async function CalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ month?: string; day?: string }>;
}) {
  const { locale } = await params;
  const { month: monthParam, day: dayParam } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations();

  const { year, month } = monthFrom(monthParam);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const from = `${year}-${pad(month)}-01`;
  const to = `${year}-${pad(month)}-${pad(daysInMonth)}`;
  const calendar = await getServingCalendar(from, to);

  const byDay = new Map<string, CalendarDay>(calendar.map((entry) => [entry.day, entry]));
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const monthKey = `${year}-${pad(month)}`;
  const today = todayKey();
  const selectedDay = dayParam && dayParam >= from && dayParam <= to ? dayParam : null;
  const selected = selectedDay ? byDay.get(selectedDay) : undefined;

  const monthLabel = new Intl.DateTimeFormat(locale === "ml" ? "ml-IN" : "en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(`${from}T12:00:00+05:30`));

  const dateLabel = (key: string) =>
    new Intl.DateTimeFormat(locale === "ml" ? "ml-IN" : "en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "Asia/Kolkata",
    }).format(new Date(`${key}T12:00:00+05:30`));

  const cells: Array<{ key: string; dayNumber: number } | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => ({
      key: `${year}-${pad(month)}-${pad(index + 1)}`,
      dayNumber: index + 1,
    })),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <>
      <SiteHeader />
      <main className="container-page pb-16 pt-10 sm:pt-12">
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-mute transition-colors hover:text-brand-800"
        >
          <ArrowRightIcon className="h-4 w-4 rotate-180" />
          {t("calendar.backHome")}
        </Link>

        <div className="mt-5 flex flex-col gap-6 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="section-kicker">
              <CalendarIcon className="h-3.5 w-3.5" />
              {t("calendar.kicker")}
            </span>
            <h1 className="section-title mt-4">{t("calendar.title")}</h1>
            <p className="section-subtitle">{t("calendar.subtitle")}</p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/calendar?month=${shiftMonth(year, month, -1)}`}
              aria-label={t("calendar.prev")}
              className="btn-secondary h-10 w-10 shrink-0 rounded-full p-0"
            >
              ‹
            </Link>
            <span className="min-w-[9.5rem] text-center font-display text-xl text-ink">
              {monthLabel}
            </span>
            <Link
              href={`/calendar?month=${shiftMonth(year, month, 1)}`}
              aria-label={t("calendar.next")}
              className="btn-secondary h-10 w-10 shrink-0 rounded-full p-0"
            >
              ›
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-7 gap-1.5 sm:gap-2">
          {[0, 1, 2, 3, 4, 5, 6].map((weekday) => (
            <div
              key={weekday}
              className="pb-1 text-center text-[10.5px] font-semibold uppercase tracking-[0.08em] text-mute"
            >
              {t(`calendar.weekdays.${weekday}`)}
            </div>
          ))}

          {cells.map((cell, index) => {
            if (!cell) return <div key={`blank-${index}`} className="min-h-[84px]" />;
            const entry = byDay.get(cell.key);
            const count = entry?.spots.length ?? 0;
            const isToday = cell.key === today;
            const isSelected = cell.key === selectedDay;
            const showCount = count > 0;

            return (
              <Link
                key={cell.key}
                href={`/calendar?month=${monthKey}&day=${cell.key}`}
                aria-label={`${dateLabel(cell.key)} — ${t("calendar.serving", { count })}`}
                className={cn(
                  "flex min-h-[84px] flex-col rounded-[10px] border bg-surface px-1.5 py-2 text-left transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft sm:min-h-[100px] sm:px-2.5",
                  isSelected
                    ? "border-brand-700 ring-1 ring-brand-700"
                    : isToday
                      ? "border-brand-400"
                      : "border-line",
                )}
              >
                <span className="flex items-baseline justify-between gap-1">
                  <span
                    className={cn(
                      "font-display text-lg leading-none sm:text-xl",
                      isToday ? "text-brand-800" : "text-ink",
                    )}
                  >
                    {cell.dayNumber}
                  </span>
                  {showCount && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-800 sm:px-2">
                      <LeafIcon className="hidden h-2.5 w-2.5 sm:block" />
                      {count}
                    </span>
                  )}
                </span>

                {entry && (
                  <span className="mt-1 block truncate text-[10px] leading-tight text-mute sm:text-[11px]">
                    {t(`calendar.months.${entry.ml_month}`)} {entry.ml_day}
                  </span>
                )}

                {showCount ? (
                  <span className="mt-auto hidden pt-1 text-[10.5px] leading-tight text-brand-800 sm:block">
                    {t("calendar.serving", { count })}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>

        <p className="mt-4 text-xs leading-5 text-mute">{t("calendar.note")}</p>

        <section id="day" className="mt-10 scroll-mt-24">
          {selectedDay ? (
            <>
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-2xl font-normal text-ink">
                    {t("calendar.selected", { date: dateLabel(selectedDay) })}
                  </h2>
                  {selected && (
                    <p className="mt-1 text-sm text-mute">
                      {t(`calendar.months.${selected.ml_month}`)} {selected.ml_day}
                      {" · "}
                      {t("calendar.nakshathra", {
                        star: t(`rule.stars.${selected.nakshathra}`),
                      })}
                    </p>
                  )}
                </div>
                <Link
                  href={`/calendar?month=${monthKey}`}
                  className="text-[13px] font-medium text-brand-800 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-700"
                >
                  {t("nearby.clearFilters")}
                </Link>
              </div>

              {selected && selected.spots.length > 0 ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {selected.spots.map((spot) => (
                    <SpotCard key={spot.id} spot={spot} />
                  ))}
                </div>
              ) : (
                <p className="mt-4 rounded-[14px] border border-line bg-surface px-5 py-6 text-sm text-mute">
                  {t("calendar.noPlaces")}
                </p>
              )}
            </>
          ) : (
            <p className="rounded-[14px] border border-line bg-surface px-5 py-6 text-sm text-mute">
              {t("calendar.pickDay")}
            </p>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
