"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type { AdminSubmission } from "@/lib/admin";
import type { ScheduleRuleInput } from "@/lib/validation";
import type { MealType } from "@/lib/supabase/database.types";
import { DISTRICTS } from "@/lib/districts";
import { extractLatLng } from "@/lib/maps";
import { photoUrl } from "@/lib/utils";
import {
  approveSubmissionAction,
  rejectSubmissionAction,
  saveSubmissionPayloadAction,
} from "@/app/[locale]/admin/actions";
import { ScheduleBuilder } from "./schedule-builder";
import { CheckIcon } from "./icons";

const NearbyMap = dynamic(() => import("./nearby-map"), {
  ssr: false,
  loading: () => <div className="mt-2 h-48 rounded-xl bg-brand-50" />,
});

type RecordValue = Record<string, unknown>;

function asRecord(value: unknown): RecordValue {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as RecordValue)
    : {};
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function pinFrom(value: unknown): { lat: number; lng: number } | null {
  const record = asRecord(value);
  const lat = Number(record.lat);
  const lng = Number(record.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

// Asia/Kolkata is UTC+5:30 all year.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function isoToLocalInput(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 16);
}

function localInputToIso(value: string): string {
  if (!value) return "";
  return new Date(`${value}:00+05:30`).toISOString();
}

export function AdminReview({ submission }: { submission: AdminSubmission }) {
  const locale = useLocale() as "ml" | "en";
  const t = useTranslations("admin");
  const allT = useTranslations();
  const router = useRouter();

  const isEdit = submission.kind === "edit_spot";
  const isEvent = submission.kind === "new_event";
  const base = isEdit ? asRecord(submission.payload.changes) : submission.payload;
  const canEditSpot = !isEvent;

  const [nameMl, setNameMl] = useState(str(base.name_ml));
  const [nameEn, setNameEn] = useState(str(base.name_en));
  const [district, setDistrict] = useState(str(base.district) || "Kannur");
  const [town, setTown] = useState(str(base.town));
  const [phone, setPhone] = useState(str(base.phone));
  const [addressMl, setAddressMl] = useState(str(base.address_ml));
  const [addressEn, setAddressEn] = useState(str(base.address_en));
  const [descriptionMl, setDescriptionMl] = useState(str(base.description_ml));
  const [descriptionEn, setDescriptionEn] = useState(str(base.description_en));
  const [mapsUrl, setMapsUrl] = useState(str(base.maps_url));
  const [pin, setPin] = useState(pinFrom(base.location));

  const [eventTitleMl, setEventTitleMl] = useState(str(base.title_ml));
  const [eventTitleEn, setEventTitleEn] = useState(str(base.title_en));
  const [eventStarts, setEventStarts] = useState(isoToLocalInput(str(base.starts_at)));
  const [eventEnds, setEventEnds] = useState(isoToLocalInput(str(base.ends_at)));
  const [eventDailyStart, setEventDailyStart] = useState(str(base.daily_start).slice(0, 5));
  const [eventDailyEnd, setEventDailyEnd] = useState(str(base.daily_end).slice(0, 5));
  const [eventMeal, setEventMeal] = useState<MealType>((str(base.meal) || "lunch") as MealType);
  const [eventClosure, setEventClosure] = useState(base.is_closure === true);
  const [eventNoteMl, setEventNoteMl] = useState(str(base.note_ml));
  const [eventNoteEn, setEventNoteEn] = useState(str(base.note_en));
  const [rules, setRules] = useState<ScheduleRuleInput[]>(() => {
    const raw = Array.isArray(submission.payload.schedules)
      ? submission.payload.schedules
      : [];
    return raw
      .filter((rule): rule is RecordValue => Boolean(rule) && typeof rule === "object")
      .map((rule) => ({
        kind: (str(rule.kind) || "daily") as ScheduleRuleInput["kind"],
        days_of_week: Array.isArray(rule.days_of_week)
          ? rule.days_of_week.map(Number)
          : [],
        nth: rule.nth === null || rule.nth === undefined ? undefined : Number(rule.nth),
        day_of_month:
          rule.day_of_month === null || rule.day_of_month === undefined
            ? undefined
            : Number(rule.day_of_month),
        ml_day:
          rule.ml_day === null || rule.ml_day === undefined ? undefined : Number(rule.ml_day),
        nakshathra: (str(rule.nakshathra) || undefined) as ScheduleRuleInput["nakshathra"],
        season: (str(rule.season) || undefined) as ScheduleRuleInput["season"],
        start_time: str(rule.start_time).slice(0, 5) || "12:00",
        end_time: str(rule.end_time).slice(0, 5) || "14:30",
        time_is_approx: rule.time_is_approx !== false,
        meal: (str(rule.meal) || "lunch") as MealType,
        note_ml: str(rule.note_ml),
        note_en: str(rule.note_en),
        valid_from: str(rule.valid_from) || undefined,
        valid_until: str(rule.valid_until) || undefined,
      }));
  });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const photo = photoUrl(
    submission.photo_path ??
      (typeof submission.payload.photo_path === "string"
        ? submission.payload.photo_path
        : typeof base.photo_path === "string"
          ? base.photo_path
          : null),
  );

  const pinSpot = pin
    ? {
        id: submission.id,
        slug: "",
        name_ml: nameMl || submission.target_name || "—",
        name_en: null,
        district,
        town: null,
        lat: pin.lat,
        lng: pin.lng,
        verification: "community_list" as const,
        location_source: "submitted",
      }
    : null;

  const buildPayload = (): RecordValue => {
    const fields = {
      name_ml: nameMl,
      name_en: nameEn || null,
      district,
      town: town || null,
      phone: phone || null,
      address_ml: addressMl || null,
      address_en: addressEn || null,
      description_ml: descriptionMl || null,
      description_en: descriptionEn || null,
      maps_url: mapsUrl || null,
      location: pin,
      ...(pin ? { location_source: "submitted" } : {}),
    };
    if (isEvent) {
      return {
        ...submission.payload,
        title_ml: eventTitleMl,
        title_en: eventTitleEn || null,
        starts_at: localInputToIso(eventStarts),
        ends_at: localInputToIso(eventEnds),
        daily_start: eventDailyStart || null,
        daily_end: eventDailyEnd || null,
        meal: eventMeal,
        is_closure: eventClosure,
        note_ml: eventNoteMl || null,
        note_en: eventNoteEn || null,
      };
    }
    if (isEdit) {
      return {
        ...submission.payload,
        changes: { ...asRecord(submission.payload.changes), ...fields },
        schedules: rules,
      };
    }
    return { ...submission.payload, ...fields, schedules: rules };
  };

  const savePayload = async (): Promise<boolean> => {
    const result = await saveSubmissionPayloadAction(submission.id, buildPayload());
    if (!result.ok) {
      setError(t("actionFailed"));
      return false;
    }
    setSaved(true);
    return true;
  };

  const approve = () => {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      if (!(await savePayload())) return;
      const result = await approveSubmissionAction(submission.id);
      if (!result.ok) {
        setError(t("actionFailed"));
        return;
      }
      router.push(`/${locale}/admin`);
      router.refresh();
    });
  };

  const reject = () => {
    setError(null);
    startTransition(async () => {
      const result = await rejectSubmissionAction(submission.id);
      if (!result.ok) {
        setError(t("actionFailed"));
        return;
      }
      router.push(`/${locale}/admin`);
      router.refresh();
    });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="card p-4">
        <h2 className="font-display text-lg font-semibold text-ink">{t("submittedData")}</h2>

        {isEvent ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="label">{t("eventTitleMl")}</span>
              <input
                value={eventTitleMl}
                onChange={(e) => setEventTitleMl(e.target.value)}
                className="input"
              />
            </label>
            <label className="block">
              <span className="label">{t("eventTitleEn")}</span>
              <input
                value={eventTitleEn}
                onChange={(e) => setEventTitleEn(e.target.value)}
                className="input"
              />
            </label>
            <label className="block">
              <span className="label">{t("eventStarts")}</span>
              <input
                type="datetime-local"
                value={eventStarts}
                onChange={(e) => setEventStarts(e.target.value)}
                className="input"
              />
            </label>
            <label className="block">
              <span className="label">{t("eventEnds")}</span>
              <input
                type="datetime-local"
                value={eventEnds}
                onChange={(e) => setEventEnds(e.target.value)}
                className="input"
              />
            </label>
            <label className="block">
              <span className="label">{t("dailyStart")}</span>
              <input
                type="time"
                value={eventDailyStart}
                onChange={(e) => setEventDailyStart(e.target.value)}
                className="input"
              />
            </label>
            <label className="block">
              <span className="label">{t("dailyEnd")}</span>
              <input
                type="time"
                value={eventDailyEnd}
                onChange={(e) => setEventDailyEnd(e.target.value)}
                className="input"
              />
            </label>
            <label className="block">
              <span className="label">{t("mealLabel")}</span>
              <select
                value={eventMeal}
                onChange={(e) => setEventMeal(e.target.value as MealType)}
                className="input"
              >
                {(["breakfast", "lunch", "dinner", "snack", "kanji", "other"] as MealType[]).map(
                  (meal) => (
                    <option key={meal} value={meal}>
                      {allT(`meal.${meal}`)}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label className="flex items-center gap-2 px-1 pt-6 text-sm text-ink">
              <input
                type="checkbox"
                checked={eventClosure}
                onChange={(e) => setEventClosure(e.target.checked)}
              />
              {t("eventClosure")}
            </label>
            <label className="block sm:col-span-2">
              <span className="label">{t("descriptionMl")}</span>
              <textarea
                value={eventNoteMl}
                onChange={(e) => setEventNoteMl(e.target.value)}
                className="input min-h-20 py-2"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="label">{t("descriptionEn")}</span>
              <textarea
                value={eventNoteEn}
                onChange={(e) => setEventNoteEn(e.target.value)}
                className="input min-h-20 py-2"
              />
            </label>
          </div>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="label">{t("nameMl")}</span>
              <input value={nameMl} onChange={(e) => setNameMl(e.target.value)} className="input" />
            </label>
            <label className="block">
              <span className="label">{t("nameEn")}</span>
              <input value={nameEn} onChange={(e) => setNameEn(e.target.value)} className="input" />
            </label>
            <label className="block">
              <span className="label">{t("filterDistrict")}</span>
              <select value={district} onChange={(e) => setDistrict(e.target.value)} className="input">
                {DISTRICTS.map((item) => (
                  <option key={item.slug} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">{t("town")}</span>
              <input value={town} onChange={(e) => setTown(e.target.value)} className="input" />
            </label>
            <label className="block">
              <span className="label">{t("phoneLabel")}</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input" />
            </label>
            <label className="block">
              <span className="label">{t("mapsUrl")}</span>
              <input
                value={mapsUrl}
                onChange={(e) => {
                  setMapsUrl(e.target.value);
                  const found = extractLatLng(e.target.value);
                  if (found) setPin(found);
                }}
                className="input"
                inputMode="url"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="label">{t("addressMl")}</span>
              <input value={addressMl} onChange={(e) => setAddressMl(e.target.value)} className="input" />
            </label>
            <label className="block sm:col-span-2">
              <span className="label">{t("addressEn")}</span>
              <input value={addressEn} onChange={(e) => setAddressEn(e.target.value)} className="input" />
            </label>
            <label className="block sm:col-span-2">
              <span className="label">{t("descriptionMl")}</span>
              <textarea
                value={descriptionMl}
                onChange={(e) => setDescriptionMl(e.target.value)}
                className="input min-h-20 py-2"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="label">{t("descriptionEn")}</span>
              <textarea
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                className="input min-h-20 py-2"
              />
            </label>
          </div>
        )}

        {canEditSpot && (
          <div className="mt-4 border-t border-line pt-4">
            <ScheduleBuilder rules={rules} onChange={setRules} />
          </div>
        )}

        {pinSpot && (
          <div className="mt-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-mute">{t("pin")}</h3>
            <div className="mt-1">
              <NearbyMap spots={[pinSpot]} label={t("pin")} height={200} focus={pin} />
            </div>
          </div>
        )}
        {photo && (
          <div className="mt-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-mute">{t("photo")}</h3>
            <Image
              src={photo}
              alt={t("photo")}
              width={640}
              height={360}
              className="mt-1 h-48 w-full rounded-xl object-cover"
            />
          </div>
        )}
        {canEditSpot && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                startTransition(async () => {
                  await savePayload();
                });
              }}
              disabled={pending}
              className="btn-secondary text-xs"
            >
              {t("savePayload")}
            </button>
            {saved && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-700">
                <CheckIcon className="h-4 w-4" />
                {t("payloadSaved")}
              </span>
            )}
          </div>
        )}
      </section>

      <aside className="space-y-4">
        <section className="card p-4">
          <h2 className="font-display text-lg font-semibold text-ink">{t("approve")}</h2>
          <p className="mt-1 text-sm leading-6 text-mute">{t("approveConfirm")}</p>
          <button
            type="button"
            onClick={approve}
            disabled={pending}
            className="btn-primary mt-3 w-full"
          >
            <CheckIcon className="h-5 w-5" />
            {pending ? t("working") : t("approveAndClose")}
          </button>
        </section>

        <section className="card p-4">
          <h2 className="font-display text-lg font-semibold text-ink">{t("rejectTitle")}</h2>
          <p className="mt-1 text-sm leading-6 text-mute">{t("rejectNoReason")}</p>
          <button
            type="button"
            onClick={reject}
            disabled={pending}
            className="btn-secondary mt-3 w-full border-red-200 text-red-800 hover:bg-red-50"
          >
            {t("reject")}
          </button>
        </section>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
            {error}
          </p>
        )}
      </aside>
    </div>
  );
}
