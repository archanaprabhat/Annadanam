import type { AppLocale } from "@/i18n/routing";
import type { EventRow, MealType, ScheduleRow } from "./supabase/database.types";
import type { ScheduleRuleInput } from "./validation";
import { formatDate, formatDateTime, formatTime } from "./utils";

type Translator = (key: string, values?: Record<string, string | number | Date>) => string;

export type RuleDescription = {
  when: string;
  time: string;
  line: string;
};

function weekdayLabel(day: number | undefined, t: Translator): string {
  if (day === undefined) return "";
  return t(`rule.days.${day}`);
}

function tithiLabel(
  rule: Pick<ScheduleRow, "tithi" | "paksha">,
  t: Translator,
): string {
  if (!rule.tithi) return "";
  if (rule.paksha === "krishna" && rule.tithi === 15) {
    return t("rule.krishnaTithiNames.15");
  }
  return t(`rule.tithiNames.${rule.tithi}`);
}

/** Turn a stored rule into plain language, e.g. "Every Sunday, around 12:00 PM". */
export function describeRule(
  rule: ScheduleRow,
  locale: AppLocale,
  t: Translator,
): RuleDescription {
  let when = t("rule.unknown");

  switch (rule.kind) {
    case "daily":
      when = t("rule.daily");
      break;
    case "weekly": {
      const days = (rule.days_of_week ?? []).map((day) => weekdayLabel(day, t)).filter(Boolean);
      if (days.length > 0) when = t("rule.weekly", { days: days.join(", ") });
      break;
    }
    case "monthly_date":
      if (rule.day_of_month) when = t("rule.monthly_date", { day: rule.day_of_month });
      break;
    case "monthly_nth_weekday": {
      const weekday = weekdayLabel(rule.days_of_week?.[0], t);
      if (rule.nth && weekday) {
        when = t("rule.monthly_nth_weekday", {
          nth: t(`rule.nth.${rule.nth}`),
          weekday,
        });
      }
      break;
    }
    case "malayalam_date":
      if (rule.ml_day) when = t("rule.malayalam_date", { day: rule.ml_day });
      break;
    case "nakshathra":
      if (rule.nakshathra) {
        when = t("rule.nakshathra", { star: t(`rule.stars.${rule.nakshathra}`) });
      }
      break;
    case "tithi":
      if (rule.tithi) {
        when = t("rule.tithi", {
          paksha: t(`rule.paksha.${rule.paksha ?? "shukla"}`),
          tithi: tithiLabel(rule, t),
        });
      }
      break;
  }

  if (rule.season) {
    when += t("rule.seasonSuffix", { season: t(`rule.season.${rule.season}`) });
  }

  const start = formatTime(rule.start_time, locale);
  const end = formatTime(rule.end_time, locale);
  const range = t("rule.timeRange", { start, end });
  const time = rule.time_is_approx ? t("rule.approximate", { time: range }) : range;
  const meal = t(`meal.${rule.meal}`);

  let line = t("rule.line", {
    when: t("rule.when", { rule: when, time }),
    meal,
  });
  if (rule.valid_from) line += ` · ${t("rule.from", { date: formatDate(rule.valid_from, locale) })}`;
  if (rule.valid_until) line += ` · ${t("rule.until", { date: formatDate(rule.valid_until, locale) })}`;

  return { when, time, line };
}

export function describeEventWindow(
  event: Pick<EventRow, "daily_start" | "daily_end" | "starts_at" | "ends_at">,
  locale: AppLocale,
  t: Translator,
): string {
  if (event.daily_start && event.daily_end) {
    return t("rule.timeRange", {
      start: formatTime(event.daily_start, locale),
      end: formatTime(event.daily_end, locale),
    });
  }
  return `${formatDateTime(event.starts_at, locale)} – ${formatDateTime(event.ends_at, locale)}`;
}

export function mealLabel(meal: MealType, t: Translator): string {
  return t(`meal.${meal}`);
}

/** Convert a stored schedule row back into the editable form shape. */
export function scheduleRowToRule(row: ScheduleRow): ScheduleRuleInput {
  return {
    kind: row.kind,
    days_of_week: row.days_of_week ?? [],
    nth: row.nth ?? undefined,
    day_of_month: row.day_of_month ?? undefined,
    ml_day: row.ml_day ?? undefined,
    nakshathra: (row.nakshathra as ScheduleRuleInput["nakshathra"]) ?? undefined,
    tithi: row.tithi ?? undefined,
    paksha: (row.paksha as "shukla" | "krishna" | null) ?? undefined,
    season: row.season ?? undefined,
    start_time: row.start_time.slice(0, 5),
    end_time: row.end_time.slice(0, 5),
    time_is_approx: row.time_is_approx,
    meal: row.meal,
    note_ml: row.note_ml ?? "",
    note_en: row.note_en ?? "",
    valid_from: row.valid_from ?? undefined,
    valid_until: row.valid_until ?? undefined,
  };
}
