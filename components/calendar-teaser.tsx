import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getServingCalendar } from "@/lib/data";
import { CalendarIcon, LeafIcon } from "./icons";

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * A small doorway into the Malayalam calendar on the home page. It always
 * shows today, so people can see at a glance how many places serve food today.
 */
export async function CalendarTeaser() {
  const t = await getTranslations("calendar");
  const now = new Date(Date.now() + 330 * 60_000);
  const today = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`;
  const [entry] = await getServingCalendar(today, today);
  if (!entry) return null;

  const count = entry.spots.length;
  const monthKey = today.slice(0, 7);
  const dateLabel = `${t(`months.${entry.ml_month}`)} ${entry.ml_day}`;

  return (
    <section className="container-page py-10 sm:py-14">
      <div className="flex flex-col gap-5 rounded-[18px] border border-brand-100 bg-cream-50/80 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="flex items-start gap-4">
          <span className="mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-800">
            <CalendarIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-2xl font-normal text-ink">{t("title")}</h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-mute">
              <span>{dateLabel}</span>
              <span aria-hidden>·</span>
              <span className="inline-flex items-center gap-1 font-medium text-brand-800">
                <LeafIcon className="h-3.5 w-3.5" />
                {t("serving", { count })}
              </span>
            </p>
          </div>
        </div>
        <Link
          href={`/calendar?month=${monthKey}&day=${today}`}
          className="btn-secondary shrink-0"
        >
          {t("open")}
        </Link>
      </div>
    </section>
  );
}
