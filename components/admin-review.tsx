"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type { AdminSubmission } from "@/lib/admin";
import { photoUrl } from "@/lib/utils";
import {
  approveSubmissionAction,
  rejectSubmissionAction,
  saveSubmissionPayloadAction,
} from "@/app/[locale]/admin/actions";
import { CheckIcon } from "./icons";

const NearbyMap = dynamic(() => import("./nearby-map"), {
  ssr: false,
  loading: () => <div className="mt-2 h-48 rounded-xl bg-brand-50" />,
});

export function AdminReview({ submission }: { submission: AdminSubmission }) {
  const locale = useLocale() as "ml" | "en";
  const t = useTranslations("admin");
  const router = useRouter();
  const [payloadText, setPayloadText] = useState(
    JSON.stringify(submission.payload, null, 2),
  );
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const changes =
    submission.payload.changes && typeof submission.payload.changes === "object"
      ? (submission.payload.changes as Record<string, unknown>)
      : {};
  const photo = photoUrl(
    submission.photo_path ??
      (typeof submission.payload.photo_path === "string"
        ? submission.payload.photo_path
        : typeof changes.photo_path === "string"
          ? changes.photo_path
          : null),
  );

  // Show the submitted pin, if any, next to the raw payload.
  const rawLocation = (changes.location ?? submission.payload.location) as
    | { lat?: unknown; lng?: unknown }
    | null
    | undefined;
  const pin =
    rawLocation && Number.isFinite(Number(rawLocation.lat)) && Number.isFinite(Number(rawLocation.lng))
      ? { lat: Number(rawLocation.lat), lng: Number(rawLocation.lng) }
      : null;
  const pinSpot = pin
    ? {
        id: submission.id,
        slug: "",
        name_ml: String(
          submission.payload.name_ml ?? changes.name_ml ?? submission.target_name ?? "—",
        ),
        name_en: null,
        type: "other" as const,
        district: String(submission.payload.district ?? changes.district ?? "Kannur"),
        town: null,
        lat: pin.lat,
        lng: pin.lng,
        verification: "community_list" as const,
        location_source: "submitted",
      }
    : null;

  const savePayload = async (): Promise<boolean> => {
    try {
      JSON.parse(payloadText);
    } catch {
      setError(t("jsonInvalid"));
      return false;
    }
    const result = await saveSubmissionPayloadAction(submission.id, payloadText);
    if (!result.ok) {
      setError(result.error === "invalid-json" ? t("jsonInvalid") : t("actionFailed"));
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
    if (!note.trim()) {
      setError(t("rejectRequired"));
      return;
    }
    startTransition(async () => {
      const result = await rejectSubmissionAction(submission.id, note);
      if (!result.ok) {
        setError(result.error === "note-required" ? t("rejectRequired") : t("actionFailed"));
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
        <p className="mt-1 text-xs leading-5 text-mute">{t("payloadHelp")}</p>
        <label className="mt-3 block">
          <span className="sr-only">{t("submittedData")}</span>
          <textarea
            value={payloadText}
            onChange={(event) => {
              setPayloadText(event.target.value);
              setSaved(false);
            }}
            spellCheck={false}
            className="input min-h-80 w-full py-3 font-mono text-xs leading-5"
          />
        </label>
        {pinSpot && (
          <div className="mt-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-mute">
              {t("pin")}
            </h3>
            <div className="mt-1">
              <NearbyMap spots={[pinSpot]} label={t("pin")} height={200} focus={pin} />
            </div>
          </div>
        )}
        {photo && (
          <div className="mt-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-mute">
              {t("photo")}
            </h3>
            <Image
              src={photo}
              alt={t("photo")}
              width={640}
              height={360}
              className="mt-1 h-48 w-full rounded-xl object-cover"
            />
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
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
          <label className="mt-2 block">
            <span className="label">{t("rejectNote")}</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="input min-h-24 py-2"
              maxLength={1000}
            />
            <span className="mt-1 block text-xs text-mute">{t("rejectNoteHint")}</span>
          </label>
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
