"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { DISTRICTS } from "@/lib/districts";
import { submissionSchema, type ScheduleRuleInput } from "@/lib/validation";
import { compressPhoto, type CompressedPhoto } from "@/lib/image";
import { scheduleRowToRule } from "@/lib/schedule";
import { cn, spotName } from "@/lib/utils";
import { extractLatLng } from "@/lib/maps";
import type { SpotDetail } from "@/lib/types";
import { submitFormAction, type SubmitState } from "@/app/[locale]/submit/actions";
import { MapPicker } from "./map-picker";
import { ScheduleBuilder, emptyRule } from "./schedule-builder";
import { BowlIcon, CheckIcon, PlusIcon } from "./icons";

type LatLng = { lat: number; lng: number };

export function SubmitForm({
  mode,
  spot,
}: {
  mode: "new" | "edit";
  spot: SpotDetail | null;
}) {
  const locale = useLocale() as "ml" | "en";
  const t = useTranslations();
  const router = useRouter();

  const [nameMl, setNameMl] = useState(spot?.name_ml ?? "");
  const [nameEn, setNameEn] = useState(spot?.name_en ?? "");
  const [district, setDistrict] = useState(spot?.district ?? "Kannur");
  const [town, setTown] = useState(spot?.town ?? "");
  const [addressMl, setAddressMl] = useState(spot?.address_ml ?? "");
  const [addressEn, setAddressEn] = useState(spot?.address_en ?? "");
  const [phone, setPhone] = useState(spot?.phone ?? "");
  const [mapsUrl, setMapsUrl] = useState(spot?.maps_url ?? "");
  const [descriptionMl, setDescriptionMl] = useState(spot?.description_ml ?? "");
  const [descriptionEn, setDescriptionEn] = useState(spot?.description_en ?? "");
  const [reviewNote, setReviewNote] = useState("");
  const [location, setLocation] = useState<LatLng | null>(
    spot?.lat != null && spot?.lng != null ? { lat: spot.lat, lng: spot.lng } : null,
  );
  const [rules, setRules] = useState<ScheduleRuleInput[]>(
    spot && spot.schedules.length > 0
      ? spot.schedules.map(scheduleRowToRule)
      : mode === "new"
        ? [emptyRule()]
        : [],
  );
  const [photo, setPhoto] = useState<CompressedPhoto | null>(null);
  const [photoError, setPhotoError] = useState<"too-large" | "invalid" | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [state, setState] = useState<SubmitState>({ status: "idle" });
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const onPhoto = async (file: File | undefined) => {
    setPhotoError(null);
    if (!file) {
      setPhoto(null);
      return;
    }
    setCompressing(true);
    try {
      const prepared = await compressPhoto(file);
      if (photo) URL.revokeObjectURL(photo.previewUrl);
      setPhoto(prepared);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      setPhotoError(message === "too-large" ? "too-large" : "invalid");
    } finally {
      setCompressing(false);
    }
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldError(null);

    const base = {
      name_ml: nameMl,
      name_en: nameEn || undefined,
      district,
      town: town || undefined,
      location,
      address_ml: addressMl || undefined,
      address_en: addressEn || undefined,
      phone: phone || undefined,
      maps_url: mapsUrl.trim() || undefined,
      description_ml: descriptionMl || undefined,
      description_en: descriptionEn || undefined,
    };

    const candidate =
      mode === "edit" && spot
        ? {
            kind: "edit_spot" as const,
            spot_id: spot.id,
            changes: base,
            ...(rules.length > 0 ? { schedules: rules } : {}),
            review_note: reviewNote || undefined,
          }
        : {
            kind: "new_spot" as const,
            payload: {
              ...base,
              name_en_is_auto: false,
              location_source: location ? "submitted" : "town_centroid",
              schedules: rules,
            },
            review_note: reviewNote || undefined,
          };

    const parsed = submissionSchema.safeParse(candidate);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const path = issue?.path.join(".") ?? "";
      if (path.includes("name_ml")) setFieldError(t("submit.validation.nameMl"));
      else if (path.includes("district")) setFieldError(t("submit.validation.district"));
      else if (path.includes("schedules")) setFieldError(t("submit.validation.ruleDetail"));
      else setFieldError(t("submit.validation.ruleDetail"));
      return;
    }

    const formData = new FormData();
    formData.set("submission", JSON.stringify(parsed.data));
    if (photo) {
      formData.set(
        "photo",
        new File([photo.blob], photo.fileName, { type: "image/jpeg" }),
      );
    }

    startTransition(async () => {
      const result = await submitFormAction(formData);
      setState(result);
      if (result.status === "success") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        router.refresh();
      }
    });
  };

  if (state.status === "success") {
    return (
      <div className="card mx-auto max-w-lg p-6 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-100 text-brand-800">
          <CheckIcon className="h-7 w-7" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-ink">{t("submit.successTitle")}</h1>
        <p className="mt-2 text-sm leading-6 text-mute">{t("submit.success")}</p>
        <a href={`/${locale}`} className="btn-primary mt-5">
          {t("nav.home")}
        </a>
      </div>
    );
  }

  const title = mode === "edit" ? t("submit.editTitle") : t("submit.title");
  const intro = mode === "edit" ? t("submit.editIntro") : t("submit.intro");

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-2xl space-y-6" noValidate>
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-mute">{intro}</p>
        {spot && (
          <>
            <p className="mt-2 rounded-xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-900">
              {t("submit.editFor", { name: spotName(locale, spot) })}
            </p>
            <p className="mt-1 text-xs text-mute">{t("submit.changeHint")}</p>
          </>
        )}
      </div>

      <section className="card p-4">
        <h2 className="font-display text-lg font-semibold text-ink">{t("submit.sections.place")}</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t("submit.fields.nameMl")}</span>
            <input
              value={nameMl}
              onChange={(event) => setNameMl(event.target.value)}
              className="input"
              required
              maxLength={200}
            />
          </label>
          <label className="block">
            <span className="label">{t("submit.fields.nameEn")}</span>
            <input
              value={nameEn}
              onChange={(event) => setNameEn(event.target.value)}
              className="input"
              maxLength={200}
            />
            <span className="mt-1 block text-xs text-mute">
              {t("submit.fields.nameEnHint")}
            </span>
          </label>
          <label className="block">
            <span className="label">{t("submit.fields.district")}</span>
            <select
              value={district}
              onChange={(event) => setDistrict(event.target.value)}
              className="input"
            >
              {DISTRICTS.map((item) => (
                <option key={item.slug} value={item.name}>
                  {t(`districts.names.${item.slug}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="label">{t("submit.fields.town")}</span>
            <input
              value={town}
              onChange={(event) => setTown(event.target.value)}
              className="input"
              maxLength={120}
            />
          </label>
        </div>
      </section>

      <section className="card p-4">
        <h2 className="font-display text-lg font-semibold text-ink">{t("submit.sections.location")}</h2>
        <div className="mt-3">
          <label className="mb-3 block">
            <span className="label">{t("submit.fields.mapsUrl")}</span>
            <input
              value={mapsUrl}
              onChange={(event) => {
                const value = event.target.value;
                setMapsUrl(value);
                const found = extractLatLng(value);
                if (found) setLocation(found);
              }}
              className="input"
              inputMode="url"
              placeholder="https://maps.app.goo.gl/…"
              maxLength={1000}
            />
            <span className="mt-1 block text-xs text-mute">
              {t("submit.fields.mapsUrlHint")}
            </span>
          </label>
          <MapPicker value={location} onChange={setLocation} />
          <label className="mt-3 block">
            <span className="label">{t("submit.fields.addressMl")}</span>
            <input
              value={addressMl}
              onChange={(event) => setAddressMl(event.target.value)}
              className="input"
              maxLength={500}
            />
          </label>
          <label className="mt-3 block">
            <span className="label">{t("submit.fields.addressEn")}</span>
            <input
              value={addressEn}
              onChange={(event) => setAddressEn(event.target.value)}
              className="input"
              maxLength={500}
            />
          </label>
        </div>
      </section>

      <section className="card p-4">
        <h2 className="font-display text-lg font-semibold text-ink">{t("submit.sections.contact")}</h2>
        <div className="mt-3 grid gap-4">
          <label className="block">
            <span className="label">{t("submit.fields.phone")}</span>
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="input"
              inputMode="tel"
              maxLength={30}
            />
            <span className="mt-1 block text-xs text-mute">
              {t("submit.fields.phoneHint")}
            </span>
          </label>
          <label className="block">
            <span className="label">{t("submit.fields.descriptionMl")}</span>
            <textarea
              value={descriptionMl}
              onChange={(event) => setDescriptionMl(event.target.value)}
              className="input min-h-24 py-2"
              maxLength={2000}
            />
          </label>
          <label className="block">
            <span className="label">{t("submit.fields.descriptionEn")}</span>
            <textarea
              value={descriptionEn}
              onChange={(event) => setDescriptionEn(event.target.value)}
              className="input min-h-24 py-2"
              maxLength={2000}
            />
          </label>
        </div>
      </section>

      <section className="card p-4">
        <ScheduleBuilder rules={rules} onChange={setRules} />
        {rules.length === 0 && (
          <button
            type="button"
            onClick={() => setRules([emptyRule()])}
            className="btn-secondary mt-3 text-xs"
          >
            <PlusIcon className="h-4 w-4" />
            {t("submit.schedule.add")}
          </button>
        )}
      </section>

      <section className="card p-4">
        <h2 className="font-display text-lg font-semibold text-ink">{t("submit.sections.photo")}</h2>
        <p className="mt-1 text-sm text-mute">{t("submit.photo.help")}</p>
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => void onPhoto(event.target.files?.[0])}
        />
        {photo ? (
          <div className="mt-3">
            {/* Local blob preview, so no optimisation loader is needed here. */}
            <Image
              src={photo.previewUrl}
              alt=""
              width={640}
              height={360}
              unoptimized
              className="h-44 w-full rounded-xl object-cover"
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="btn-secondary mt-2 text-xs"
            >
              {t("submit.photo.change")}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="btn-secondary mt-3"
            disabled={compressing}
          >
            <BowlIcon className="h-4 w-4" />
            {compressing ? t("submit.photo.compressing") : t("submit.photo.choose")}
          </button>
        )}
        {photoError && (
          <p className="mt-2 text-xs font-medium text-red-700">
            {photoError === "too-large" ? t("submit.photo.tooLarge") : t("submit.photo.invalid")}
          </p>
        )}
      </section>

      <section className="card p-4">
        <h2 className="font-display text-lg font-semibold text-ink">{t("submit.sections.review")}</h2>
        <label className="mt-2 block">
          <span className="label">{t("submit.fields.reviewNote")}</span>
          <textarea
            value={reviewNote}
            onChange={(event) => setReviewNote(event.target.value)}
            className="input min-h-20 py-2"
            maxLength={1000}
          />
          <span className="mt-1 block text-xs text-mute">
            {t("submit.fields.reviewNoteHint")}
          </span>
        </label>
      </section>

      {(fieldError || state.status === "error") && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
          {fieldError ??
            (state.status === "error"
              ? state.code === "rate_limit"
                ? t("submit.rateLimit")
                : state.code === "photo"
                  ? t("submit.validation.photo")
                  : t("submit.error")
              : null)}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <a href={`/${locale}`} className="btn-secondary">
          {t("common.cancel")}
        </a>
        <button type="submit" disabled={pending} className={cn("btn-primary min-w-40")}>
          {pending ? t("submit.submitting") : t("submit.submit")}
        </button>
      </div>
    </form>
  );
}
