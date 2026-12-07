"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { SpotCard } from "@/lib/types";
import { districtSlug } from "@/lib/districts";
import { cn, spotName } from "@/lib/utils";
import { SpotCard as SpotCardView } from "./spot-card";
import { LocateIcon, SearchIcon } from "./icons";

type SavedResults = {
  spots: SpotCard[];
  lat: number;
  lng: number;
  radius: number;
  savedAt: string;
};

const STORAGE_KEY = "annadanam:last-nearby";

/** Only the word "annadanam" is tinted, so the headline stays one colour. */
function HighlightedTitle({ title, locale }: { title: string; locale: "ml" | "en" }) {
  const phrase = locale === "ml" ? "അന്നദാനം" : "annadanam";
  const index = title.toLowerCase().indexOf(phrase.toLowerCase());
  if (index === -1) return <>{title}</>;
  return (
    <>
      {title.slice(0, index)}
      <span className="text-brand-700">{title.slice(index, index + phrase.length)}</span>
      {title.slice(index + phrase.length)}
    </>
  );
}

export function HomeNearby({ cards }: { cards: SpotCard[] }) {
  const locale = useLocale() as "ml" | "en";
  const t = useTranslations();
  const district = "Kannur";
  const [nearby, setNearby] = useState<SpotCard[] | null>(null);
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [radius, setRadius] = useState(25_000);
  const [loading, setLoading] = useState(false);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState(false);
  const [offline, setOffline] = useState(false);
  const [openNow, setOpenNow] = useState(false);

  const loadSaved = useCallback(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SavedResults;
      if (!Array.isArray(parsed.spots)) return null;
      return parsed;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    const sync = () => {
      const isOffline = !navigator.onLine;
      setOffline(isOffline);
      if (isOffline) {
        const saved = loadSaved();
        if (saved) {
          setNearby(saved.spots);
          setPosition({ lat: saved.lat, lng: saved.lng });
          setRadius(saved.radius);
        }
      }
    };
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, [loadSaved]);

  const fetchNearby = useCallback(
    async (lat: number, lng: number, nextRadius: number) => {
      setLoading(true);
      setError(false);
      try {
        const response = await fetch(
          `/api/nearby?lat=${lat}&lng=${lng}&radius=${nextRadius}`,
          { headers: { accept: "application/json" } },
        );
        if (!response.ok) throw new Error("nearby request failed");
        const data = (await response.json()) as { spots: SpotCard[] };
        setNearby(data.spots);
        setPosition({ lat, lng });
        try {
          window.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              spots: data.spots,
              lat,
              lng,
              radius: nextRadius,
              savedAt: new Date().toISOString(),
            } satisfies SavedResults),
          );
        } catch {
          // Storage can be full or blocked; showing the results still works.
        }
        setOffline(!navigator.onLine);
      } catch {
        setError(true);
        const saved = loadSaved();
        if (!navigator.onLine && saved) {
          setNearby(saved.spots);
          setPosition({ lat: saved.lat, lng: saved.lng });
          setOffline(true);
        }
      } finally {
        setLoading(false);
      }
    },
    [loadSaved],
  );

  const findNearMe = useCallback(() => {
    setDenied(false);
    setError(false);
    if (!("geolocation" in navigator)) {
      setDenied(true);
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (result) => {
        void fetchNearby(result.coords.latitude, result.coords.longitude, radius);
      },
      () => {
        setLoading(false);
        setDenied(true);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }, [fetchNearby, radius]);

  const districtCards = useMemo(
    () =>
      cards
        .filter((spot) => spot.district === district)
        .sort((a, b) => spotName(locale, a).localeCompare(spotName(locale, b), locale)),
    [cards, district, locale],
  );

  const visible = nearby ?? districtCards;
  const filtered = useMemo(
    () => (openNow ? visible.filter((spot) => spot.status === "open_now") : visible),
    [visible, openNow],
  );

  const districtLabel = t(`districts.names.${districtSlug(district) ?? "kannur"}`);

  return (
    <>
      <section className="relative overflow-hidden pt-24 sm:pt-28">
        <div className="absolute inset-0 -z-10" aria-hidden="true">
          <Image
            src="/img/hero-dawn-2400.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[68%_55%]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-paper/92 via-paper/78 to-paper/25" />
          <div className="mist-layer mist-one" />
          <div className="mist-layer mist-two" />
          <span className="mote" style={{ left: "16%", bottom: "18%" }} />
          <span className="mote" style={{ left: "46%", bottom: "26%", animationDelay: "3s" }} />
          <span className="mote" style={{ left: "72%", bottom: "14%", animationDelay: "6s" }} />
        </div>

        <div className="relative container-page pb-32 pt-10 sm:pb-48 sm:pt-20">
          <div className="mx-auto flex max-w-3xl animate-rise-in flex-col items-center text-center">
            <h1 className="max-w-[18ch] font-display text-[clamp(2.9rem,7.4vw,5.2rem)] font-normal leading-[0.98] tracking-[-0.03em] text-ink">
              <HighlightedTitle title={t("hero.title")} locale={locale} />
            </h1>

            <p className="mt-6 max-w-[46ch] text-[15.5px] leading-[1.8] text-mute">
              {t("hero.subtitle")}
            </p>

            <button
              type="button"
              onClick={findNearMe}
              disabled={loading}
              className="btn-primary mt-8 min-h-12 justify-center px-6 text-sm"
            >
              <LocateIcon className="h-4 w-4" />
              {loading ? t("hero.locating") : t("hero.find")}
            </button>

            {denied && (
              <p className="mt-5 max-w-md rounded-[10px] border border-line bg-surface px-4 py-3 text-xs leading-5 text-mute">
                {t("hero.permissionDenied")}
              </p>
            )}
            {error && (
              <p className="mt-5 rounded-[10px] border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                {t("nearby.loadError")}
              </p>
            )}
          </div>
        </div>

        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-paper"
          aria-hidden="true"
        />
      </section>

      <section id="nearby" className="container-page scroll-mt-24 pb-14 pt-20 sm:pb-20 sm:pt-28">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-end sm:justify-between sm:text-left">
          <div>
            <h2 className="section-title">{t("nearby.title")}</h2>
            <p className="section-subtitle mx-auto sm:mx-0" aria-live="polite">
              {nearby
                ? t("nearby.resultsCount", { count: filtered.length })
                : t("nearby.districtIntro", { district: districtLabel })}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setOpenNow((value) => !value)}
            aria-pressed={openNow}
            className={cn(
              "chip",
              openNow
                ? "border-brand-800 bg-brand-800 text-white"
                : "border-line bg-surface text-mute hover:border-brand-300 hover:text-ink",
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", openNow ? "bg-white" : "bg-brand-600")} />
            {t("nearby.openNow")}
          </button>
        </div>

        {offline && (
          <p className="mt-6 flex items-center gap-2 rounded-[10px] border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-900">
            <span className="h-2 w-2 rounded-full bg-brand-600" />
            {t("nearby.offline")}
          </p>
        )}

        {filtered.length > 0 ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {filtered.map((spot) => (
              <SpotCardView key={spot.id} spot={spot} />
            ))}
          </div>
        ) : (
          <div className="card mt-8 p-8 text-center sm:p-12">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-100 text-brand-800">
              <SearchIcon className="h-7 w-7" />
            </span>
            <h3 className="mt-4 font-display text-2xl font-normal text-ink">
              {t("nearby.emptyTitle")}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-mute">
              {t("nearby.emptyBody")}
            </p>
            <div className="mt-5 flex flex-col items-center justify-center gap-2 sm:flex-row">
              <label className="text-sm text-mute" htmlFor="radius">
                {t("nearby.radius")}
              </label>
              <select
                id="radius"
                value={radius}
                onChange={(event) => setRadius(Number(event.target.value))}
                className="input min-h-11 w-auto py-1.5"
              >
                <option value={10_000}>{t("nearby.radius10")}</option>
                <option value={25_000}>{t("nearby.radius25")}</option>
                <option value={50_000}>{t("nearby.radius50")}</option>
              </select>
              {position && (
                <button
                  type="button"
                  onClick={() => void fetchNearby(position.lat, position.lng, radius)}
                  className="btn-secondary"
                >
                  {t("nearby.searchAgain")}
                </button>
              )}
              {nearby && (
                <button
                  type="button"
                  onClick={() => {
                    setNearby(null);
                    setPosition(null);
                  }}
                  className="btn-secondary"
                >
                  {t("nearby.useDistrict", { district: districtLabel })}
                </button>
              )}
            </div>
            {!nearby && (
              <p className="mt-5 text-xs text-mute">{t("nearby.shareLocation")}</p>
            )}
          </div>
        )}
      </section>
    </>
  );
}
