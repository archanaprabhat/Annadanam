"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import type { AdminSpotDetail } from "@/lib/admin";
import type { MealType } from "@/lib/supabase/database.types";
import type { ScheduleRuleInput } from "@/lib/validation";
import { DISTRICTS } from "@/lib/districts";
import { cn } from "@/lib/utils";
import { extractLatLng } from "@/lib/maps";
import {
  saveSpotAction,
  setSpotLocationAction,
  type ActionResult,
} from "@/app/[locale]/admin/actions";
import { scheduleRowToRule } from "@/lib/schedule";
import { ScheduleBuilder, emptyRule } from "./schedule-builder";
import { MapPicker } from "./map-picker";
import { CheckIcon, PlusIcon, UtensilsIcon } from "./icons";

type EventInput = {
  id?: string;
  title_ml: string;
  title_en: string;
  starts_at: string;
  ends_at: string;
  daily_start: string;
  daily_end: string;
  meal: MealType;
  is_closure: boolean;
  note_ml: string;
  note_en: string;
};

// Asia/Kolkata is UTC+5:30 all year, so a fixed offset is safe for the
// datetime-local inputs used in the admin forms.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function isoToLocalInput(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 16);
}

function localInputToIso(value: string): string {
  if (!value) return "";
  return new Date(`${value}:00+05:30`).toISOString();
}


function newEvent(): EventInput {
  const now = new Date();
  return {
    title_ml: "",
    title_en: "",
    starts_at: isoToLocalInput(now.toISOString()),
    ends_at: isoToLocalInput(new Date(now.getTime() + 86_400_000).toISOString()),
    daily_start: "",
    daily_end: "",
    meal: "lunch",
    is_closure: false,
    note_ml: "",
    note_en: "",
  };
}

export function AdminSpotEditor({ spot }: { spot: AdminSpotDetail }) {
  const t = useTranslations("admin");
  const mealT = useTranslations("meal");
  const [nameMl, setNameMl] = useState(spot.name_ml);
  const [nameEn, setNameEn] = useState(spot.name_en ?? "");
  const [district, setDistrict] = useState(spot.district);
  const [town, setTown] = useState(spot.town ?? "");
  const [addressMl, setAddressMl] = useState(spot.address_ml ?? "");
  const [addressEn, setAddressEn] = useState(spot.address_en ?? "");
  const [phone, setPhone] = useState(spot.phone ?? "");
  const [mapsUrl, setMapsUrl] = useState(spot.maps_url ?? "");
  const [descriptionMl, setDescriptionMl] = useState(spot.description_ml ?? "");
  const [descriptionEn, setDescriptionEn] = useState(spot.description_en ?? "");
  const [verification, setVerification] = useState(spot.verification);
  const [isActive, setIsActive] = useState(spot.is_active);
  const [rules, setRules] = useState<ScheduleRuleInput[]>(spot.schedules.map(scheduleRowToRule));
  const [events, setEvents] = useState<EventInput[]>(
    spot.events.map((event) => ({
      id: event.id,
      title_ml: event.title_ml ?? "",
      title_en: event.title_en ?? "",
      starts_at: isoToLocalInput(event.starts_at),
      ends_at: isoToLocalInput(event.ends_at),
      daily_start: event.daily_start?.slice(0, 5) ?? "",
      daily_end: event.daily_end?.slice(0, 5) ?? "",
      meal: event.meal,
      is_closure: event.is_closure,
      note_ml: event.note_ml ?? "",
      note_en: event.note_en ?? "",
    })),
  );
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(
    spot.lat !== null && spot.lng !== null ? { lat: spot.lat, lng: spot.lng } : null,
  );
  const [message, setMessage] = useState<"saved" | "pin-saved" | "error" | null>(null);
  const [pending, startTransition] = useTransition();
  const [pinPending, startPinTransition] = useTransition();

  const updateEvent = (index: number, patch: Partial<EventInput>) =>
    setEvents((current) =>
      current.map((event, i) => (i === index ? { ...event, ...patch } : event)),
    );

  const save = () => {
    setMessage(null);
    startTransition(async () => {
      const result: ActionResult = await saveSpotAction(spot.id, {
        name_ml: nameMl,
        name_en: nameEn,
        name_en_is_auto: spot.name_en_is_auto,
        district,
        town,
        address_ml: addressMl,
        address_en: addressEn,
        phone,
        maps_url: mapsUrl,
        description_ml: descriptionMl,
        description_en: descriptionEn,
        verification,
        is_active: isActive,
        schedules: rules,
        events: events.map((event) => ({
          ...(event.id ? { id: event.id } : {}),
          title_ml: event.title_ml,
          title_en: event.title_en,
          starts_at: localInputToIso(event.starts_at),
          ends_at: localInputToIso(event.ends_at),
          daily_start: event.daily_start || undefined,
          daily_end: event.daily_end || undefined,
          meal: event.meal,
          is_closure: event.is_closure,
          note_ml: event.note_ml,
          note_en: event.note_en,
        })),
      });
      setMessage(result.ok ? "saved" : "error");
    });
  };

  const savePin = () => {
    if (!pin) return;
    setMessage(null);
    startPinTransition(async () => {
      const result = await setSpotLocationAction(spot.id, pin.lat, pin.lng);
      setMessage(result.ok ? "pin-saved" : "error");
    });
  };

  return (
    <div className="space-y-4">
      <section className="card p-4">
        <h2 className="font-display text-lg font-semibold text-ink">{t("fields")}</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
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
          <label className="block sm:col-span-2">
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
              placeholder="https://maps.app.goo.gl/…"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="label">{t("filterVerification")}</span>
            <select
              value={verification}
              onChange={(e) => setVerification(e.target.value as typeof verification)}
              className="input"
            >
              <option value="community_list">{t("community")}</option>
              <option value="verified">{t("verified")}</option>
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-5 w-5 rounded border-line"
            />
            {isActive ? t("visible") : t("hiddenLabel")}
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
      </section>

      <section className="card p-4">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <UtensilsIcon className="h-5 w-5 text-brand-700" />
          {t("rules")}
        </h2>
        <div className="mt-3">
          <ScheduleBuilder rules={rules} onChange={setRules} />
          {rules.length === 0 && (
            <button type="button" onClick={() => setRules([emptyRule()])} className="btn-secondary text-xs">
              <PlusIcon className="h-4 w-4" />
              {t("addRule")}
            </button>
          )}
        </div>
      </section>

      <section className="card p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">{t("events")}</h2>
            <p className="text-xs text-mute">{t("eventHelp")}</p>
          </div>
          <button type="button" onClick={() => setEvents([...events, newEvent()])} className="btn-secondary text-xs">
            <PlusIcon className="h-4 w-4" />
            {t("addEvent")}
          </button>
        </div>
        {events.length === 0 ? (
          <p className="mt-3 rounded-xl bg-paper px-3 py-2 text-sm text-mute">—</p>
        ) : (
          <div className="mt-3 space-y-3">
            {events.map((event, index) => (
              <fieldset key={event.id ?? `new-${index}`} className="rounded-[12px] border border-line p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-mute">
                    #{index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEvents(events.filter((_, i) => i !== index))}
                    className="btn-ghost min-h-11 px-2 text-xs text-red-700"
                  >
                    {t("remove")}
                  </button>
                </div>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="label">{t("eventFields.titleMl")}</span>
                    <input
                      value={event.title_ml}
                      onChange={(e) => updateEvent(index, { title_ml: e.target.value })}
                      className="input"
                    />
                  </label>
                  <label className="block">
                    <span className="label">{t("eventFields.titleEn")}</span>
                    <input
                      value={event.title_en}
                      onChange={(e) => updateEvent(index, { title_en: e.target.value })}
                      className="input"
                    />
                  </label>
                  <label className="block">
                    <span className="label">{t("eventFields.starts")}</span>
                    <input
                      type="datetime-local"
                      value={event.starts_at}
                      onChange={(e) => updateEvent(index, { starts_at: e.target.value })}
                      className="input"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="label">{t("eventFields.ends")}</span>
                    <input
                      type="datetime-local"
                      value={event.ends_at}
                      onChange={(e) => updateEvent(index, { ends_at: e.target.value })}
                      className="input"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="label">{t("eventFields.dailyStart")}</span>
                    <input
                      type="time"
                      value={event.daily_start}
                      onChange={(e) => updateEvent(index, { daily_start: e.target.value })}
                      className="input"
                    />
                  </label>
                  <label className="block">
                    <span className="label">{t("eventFields.dailyEnd")}</span>
                    <input
                      type="time"
                      value={event.daily_end}
                      onChange={(e) => updateEvent(index, { daily_end: e.target.value })}
                      className="input"
                    />
                  </label>
                  <label className="block">
                    <span className="label">{t("eventFields.meal")}</span>
                    <select
                      value={event.meal}
                      onChange={(e) => updateEvent(index, { meal: e.target.value as MealType })}
                      className="input"
                    >
                      {(["breakfast", "lunch", "dinner", "snack", "kanji", "other"] as const).map((meal) => (
                        <option key={meal} value={meal}>
                          {mealT(meal)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex min-h-11 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={event.is_closure}
                      onChange={(e) => updateEvent(index, { is_closure: e.target.checked })}
                      className="h-5 w-5 rounded border-line"
                    />
                    {t("eventFields.closure")}
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="label">{t("eventFields.note")}</span>
                    <input
                      value={event.note_ml}
                      onChange={(e) => updateEvent(index, { note_ml: e.target.value })}
                      className="input"
                    />
                  </label>
                </div>
              </fieldset>
            ))}
          </div>
        )}
      </section>

      <section className="card p-4">
        <h2 className="font-display text-lg font-semibold text-ink">{t("placePin")}</h2>
        <p className="text-xs text-mute">{t("pinHelp")}</p>
        <div className="mt-3">
          <MapPicker value={pin} onChange={setPin} />
        </div>
        <button
          type="button"
          onClick={savePin}
          disabled={!pin || pinPending}
          className="btn-secondary mt-2 text-xs"
        >
          {t("savePin")}
        </button>
      </section>

      <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t border-line bg-paper/95 py-3 backdrop-blur">
        <button type="button" onClick={save} disabled={pending} className="btn-primary">
          {pending ? t("working") : t("save")}
        </button>
        {message === "saved" && (
          <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-700">
            <CheckIcon className="h-4 w-4" />
            {t("saved")}
          </span>
        )}
        {message === "pin-saved" && (
          <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-700">
            <CheckIcon className="h-4 w-4" />
            {t("pinSaved")}
          </span>
        )}
        {message === "error" && (
          <span className={cn("text-sm font-medium text-red-700")}>{t("actionFailed")}</span>
        )}
      </div>
    </div>
  );
}
