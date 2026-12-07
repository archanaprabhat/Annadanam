"use client";

import { useTranslations } from "next-intl";
import { NAKSHATHRAS, RULE_KINDS, SEASONS, type ScheduleRuleInput } from "@/lib/validation";
import { PlusIcon, UtensilsIcon } from "./icons";

export function emptyRule(): ScheduleRuleInput {
  return {
    kind: "daily",
    days_of_week: [],
    start_time: "12:00",
    end_time: "14:30",
    time_is_approx: true,
    meal: "lunch",
    note_ml: "",
    note_en: "",
  };
}

function numberValue(value: number | undefined): string {
  return value === undefined ? "" : String(value);
}

export function ScheduleBuilder({
  rules,
  onChange,
}: {
  rules: ScheduleRuleInput[];
  onChange: (rules: ScheduleRuleInput[]) => void;
}) {
  const t = useTranslations();
  const update = (index: number, patch: Partial<ScheduleRuleInput>) => {
    onChange(rules.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)));
  };

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{t("submit.schedule.title")}</h2>
          <p className="mt-1 text-sm text-stone-600">{t("submit.schedule.help")}</p>
        </div>
        <button type="button" onClick={() => onChange([...rules, emptyRule()])} className="btn-secondary shrink-0 text-xs">
          <PlusIcon className="h-4 w-4" />
          {t("submit.schedule.add")}
        </button>
      </div>

      {rules.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-stone-300 bg-stone-50 px-3 py-3 text-sm text-stone-600">
          {t("submit.schedule.empty")}
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          {rules.map((rule, index) => (
            <fieldset key={index} className="rounded-2xl border border-stone-200 bg-stone-50/60 p-3">
              <legend className="sr-only">{`${t("submit.schedule.title")} ${index + 1}`}</legend>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stone-500">
                  <UtensilsIcon className="h-4 w-4" />
                  {`#${index + 1}`}
                </span>
                <button
                  type="button"
                  onClick={() => onChange(rules.filter((_, i) => i !== index))}
                  className="btn-ghost min-h-11 px-2 text-xs text-red-700"
                >
                  {t("submit.schedule.remove")}
                </button>
              </div>

              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="label">{t("submit.schedule.kind")}</span>
                  <select
                    value={rule.kind}
                    onChange={(event) =>
                      update(index, { kind: event.target.value as ScheduleRuleInput["kind"] })
                    }
                    className="input"
                  >
                    {RULE_KINDS.map((kind) => (
                      <option key={kind} value={kind}>
                        {t(`submit.schedule.kinds.${kind}`)}
                      </option>
                    ))}
                  </select>
                </label>

                {rule.kind === "weekly" && (
                  <div className="sm:col-span-2">
                    <span className="label">{t("submit.schedule.days")}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {([0, 1, 2, 3, 4, 5, 6] as const).map((day) => {
                        const checked = rule.days_of_week?.includes(day) ?? false;
                        return (
                          <label
                            key={day}
                            className={
                              checked
                                ? "chip min-h-11 cursor-pointer border-brand-600 bg-brand-50 text-brand-900"
                                : "chip min-h-11 cursor-pointer border-stone-300 bg-white text-stone-700"
                            }
                          >
                            <input
                              type="checkbox"
                              className="sr-only"
                              checked={checked}
                              onChange={(event) => {
                                const days = new Set(rule.days_of_week ?? []);
                                if (event.target.checked) days.add(day);
                                else days.delete(day);
                                update(index, { days_of_week: [...days].sort() });
                              }}
                            />
                            {t(`rule.days.${day}`)}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {rule.kind === "monthly_nth_weekday" && (
                  <>
                    <label className="block">
                      <span className="label">{t("submit.schedule.nth")}</span>
                      <select
                        value={numberValue(rule.nth)}
                        onChange={(event) =>
                          update(index, {
                            nth: event.target.value === "" ? undefined : Number(event.target.value),
                          })
                        }
                        className="input"
                      >
                        <option value="">—</option>
                        {[1, 2, 3, 4, 5, -1].map((nth) => (
                          <option key={nth} value={nth}>
                            {t(`rule.nth.${nth}`)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="label">{t("submit.schedule.days")}</span>
                      <select
                        value={String(rule.days_of_week?.[0] ?? "")}
                        onChange={(event) =>
                          update(index, {
                            days_of_week:
                              event.target.value === "" ? [] : [Number(event.target.value)],
                          })
                        }
                        className="input"
                      >
                        <option value="">—</option>
                        {[0, 1, 2, 3, 4, 5, 6].map((day) => (
                          <option key={day} value={day}>
                            {t(`rule.days.${day}`)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}

                {rule.kind === "monthly_date" && (
                  <label className="block">
                    <span className="label">{t("submit.schedule.dayOfMonth")}</span>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={numberValue(rule.day_of_month)}
                      onChange={(event) =>
                        update(index, {
                          day_of_month:
                            event.target.value === "" ? undefined : Number(event.target.value),
                        })
                      }
                      className="input"
                    />
                  </label>
                )}

                {rule.kind === "malayalam_date" && (
                  <label className="block">
                    <span className="label">{t("submit.schedule.mlDay")}</span>
                    <input
                      type="number"
                      min={1}
                      max={32}
                      value={numberValue(rule.ml_day)}
                      onChange={(event) =>
                        update(index, {
                          ml_day: event.target.value === "" ? undefined : Number(event.target.value),
                        })
                      }
                      className="input"
                    />
                    <span className="mt-1 block text-xs text-stone-500">
                      {t("submit.schedule.mlDayHint")}
                    </span>
                  </label>
                )}

                {rule.kind === "nakshathra" && (
                  <label className="block">
                    <span className="label">{t("submit.schedule.star")}</span>
                    <select
                      value={rule.nakshathra ?? ""}
                      onChange={(event) =>
                        update(index, {
                          nakshathra:
                            event.target.value === ""
                              ? undefined
                              : (event.target.value as ScheduleRuleInput["nakshathra"]),
                        })
                      }
                      className="input"
                    >
                      <option value="">—</option>
                      {NAKSHATHRAS.map((star) => (
                        <option key={star} value={star}>
                          {t(`rule.stars.${star}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {rule.kind === "tithi" && (
                  <>
                    <label className="block">
                      <span className="label">{t("submit.schedule.tithi")}</span>
                      <input
                        type="number"
                        min={1}
                        max={15}
                        value={numberValue(rule.tithi)}
                        onChange={(event) =>
                          update(index, {
                            tithi: event.target.value === "" ? undefined : Number(event.target.value),
                          })
                        }
                        className="input"
                      />
                    </label>
                    <label className="block">
                      <span className="label">{t("submit.schedule.paksha")}</span>
                      <select
                        value={rule.paksha ?? "shukla"}
                        onChange={(event) =>
                          update(index, { paksha: event.target.value as "shukla" | "krishna" })
                        }
                        className="input"
                      >
                        <option value="shukla">{t("rule.paksha.shukla")}</option>
                        <option value="krishna">{t("rule.paksha.krishna")}</option>
                      </select>
                    </label>
                  </>
                )}

                <label className="block">
                  <span className="label">{t("submit.schedule.start")}</span>
                  <input
                    type="time"
                    value={rule.start_time}
                    onChange={(event) => update(index, { start_time: event.target.value })}
                    className="input"
                    required
                  />
                </label>
                <label className="block">
                  <span className="label">{t("submit.schedule.end")}</span>
                  <input
                    type="time"
                    value={rule.end_time}
                    onChange={(event) => update(index, { end_time: event.target.value })}
                    className="input"
                    required
                  />
                </label>

                <label className="block">
                  <span className="label">{t("submit.schedule.meal")}</span>
                  <select
                    value={rule.meal}
                    onChange={(event) =>
                      update(index, { meal: event.target.value as ScheduleRuleInput["meal"] })
                    }
                    className="input"
                  >
                    {(["breakfast", "lunch", "dinner", "snack", "kanji", "other"] as const).map((meal) => (
                      <option key={meal} value={meal}>
                        {t(`meal.${meal}`)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="label">{t("submit.schedule.season")}</span>
                  <select
                    value={rule.season ?? ""}
                    onChange={(event) =>
                      update(index, {
                        season:
                          event.target.value === ""
                            ? undefined
                            : (event.target.value as ScheduleRuleInput["season"]),
                      })
                    }
                    className="input"
                  >
                    <option value="">{t("submit.schedule.noSeason")}</option>
                    {SEASONS.map((season) => (
                      <option key={season} value={season}>
                        {t(`rule.season.${season}`)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex min-h-11 items-center gap-2 text-sm text-stone-800 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={rule.time_is_approx}
                    onChange={(event) => update(index, { time_is_approx: event.target.checked })}
                    className="h-5 w-5 rounded border-stone-300 text-brand-700 focus:ring-brand-500"
                  />
                  {t("submit.schedule.approximate")}
                </label>

                <label className="block">
                  <span className="label">{t("submit.schedule.validFrom")}</span>
                  <input
                    type="date"
                    value={rule.valid_from ?? ""}
                    onChange={(event) =>
                      update(index, { valid_from: event.target.value || undefined })
                    }
                    className="input"
                  />
                </label>
                <label className="block">
                  <span className="label">{t("submit.schedule.validUntil")}</span>
                  <input
                    type="date"
                    value={rule.valid_until ?? ""}
                    onChange={(event) =>
                      update(index, { valid_until: event.target.value || undefined })
                    }
                    className="input"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="label">{t("submit.schedule.note")}</span>
                  <input
                    type="text"
                    value={rule.note_ml ?? ""}
                    onChange={(event) => update(index, { note_ml: event.target.value })}
                    className="input"
                    maxLength={500}
                  />
                </label>
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </div>
  );
}
