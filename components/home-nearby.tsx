"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { SpotCard } from "@/lib/types";
import { DISTRICTS, districtBySlug, districtSlug } from "@/lib/districts";
import { cn, spotName } from "@/lib/utils";
import { SpotCard as SpotCardView } from "./spot-card";
import {
  LocateIcon,
  MapPinIcon,
  SearchIcon,
} from "./icons";

const NearbyMap = dynamic(() => import("./nearby-map"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full min-h-[300px] place-items-center rounded-[12px] bg-brand-50 text-sm text-brand-800">
      <MapLoading />
    </div>
  ),
});

function MapLoading() {
  const t = useTranslations("nearby");
  return <span>{t("loading")}</span>;
}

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
  const [district, setDistrict] = useState("Kannur");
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

  const chooseDistrict = (slug: string) => {
    const selected = districtBySlug(slug);
    if (!selected) return;
    setDistrict(selected.name);
    setNearby(null);
    setPosition(null);
    setDenied(false);
  };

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

  const mapSpots = useMemo(
    () => filtered.filter((spot) => spot.lat !== null && spot.lng !== null),
    [filtered],
  );
  const openCount = mapSpots.filter((spot) => spot.status === "open_now").length;

  const districtLabel = t(`districts.names.${districtSlug(district) ?? "kannur"}`);
  const selectedDistrict = districtBySlug(districtSlug(district) ?? "kannur");
  const focus = position ?? (selectedDistrict ? { lat: selectedDistrict.lat, lng: selectedDistrict.lng } : null);

  return (
    <>
      <section className="pt-10 sm:pt-14">
        <div className="container-page">
          <div className="flex animate-rise-in flex-col items-center text-center">
            <p className="section-kicker">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
              {t("hero.eyebrow")}
            </p>

            <h1 className="mt-6 max-w-[15ch] font-display text-[clamp(2.9rem,7.4vw,5.2rem)] font-normal leading-[0.98] tracking-[-0.03em] text-ink">
              <HighlightedTitle title={t("hero.title")} locale={locale} />
            </h1>

            <p className="mt-6 max-w-[44ch] text-[15.5px] leading-[1.8] text-mute">
              {t("hero.subtitle")}
            </p>

            <div className="mt-8 flex w-full max-w-xl flex-col gap-2.5 sm:flex-row sm:items-stretch sm:justify-center">
              <button
                type="button"
                onClick={findNearMe}
                disabled={loading}
                className="btn-primary min-h-12 justify-center px-6 text-sm"
              >
                <LocateIcon className="h-4 w-4" />
                {loading ? t("hero.locating") : t("hero.find")}
              </button>

              <label className="inline-flex min-h-12 items-center justify-between gap-2 rounded-full border border-line bg-white px-4 text-left transition-colors focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-100 sm:min-w-56">
                <MapPinIcon className="h-4 w-4 shrink-0 text-brand-700" />
                <span className="sr-only">{t("hero.districtLabel")}</span>
                <select
                  value={districtSlug(district) ?? "kannur"}
                  onChange={(event) => chooseDistrict(event.target.value)}
                  className="min-h-11 w-full min-w-0 bg-transparent text-[13.5px] font-medium text-ink focus:outline-none"
                  aria-label={t("hero.districtLabel")}
                >
                  {DISTRICTS.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {t(`districts.names.${item.slug}`)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-mute">
              <span>{t("hero.badgeDistricts")}</span>
              <span className="hidden h-1 w-1 rounded-full bg-line sm:block" aria-hidden />
              <span>{t("hero.badgeWelcome")}</span>
            </div>

            {denied && (
              <p className="mt-5 max-w-md rounded-[10px] border border-line bg-white px-4 py-3 text-xs leading-5 text-mute">
                {t("hero.permissionDenied")}
              </p>
            )}
            {error && (
              <p className="mt-5 rounded-[10px] border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                {t("nearby.loadError")}
              </p>
            )}
          </div>

          <div className="relative mt-10 sm:mt-14" style={{ animationDelay: "140ms" }}>
            <div className="relative overflow-hidden rounded-[14px] border border-line bg-white p-1.5 shadow-soft">
              <NearbyMap
                spots={mapSpots}
                label={t("hero.mapLabel")}
                focus={focus}
                height="clamp(300px, 50vw, 460px)"
              />
              <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-line bg-white/95 px-3 py-1.5 text-[11px] font-medium text-ink shadow-soft backdrop-blur">
                  {districtLabel} · {mapSpots.length}
                </span>
                {openCount > 0 && (
                  <span className="rounded-full bg-brand-800 px-3 py-1.5 text-[11px] font-medium text-white shadow-soft">
                    {t("status.open_now")} · {openCount}
                  </span>
                )}
              </div>
              <a
                href="#nearby"
                className="absolute bottom-4 left-4 inline-flex min-h-11 items-center rounded-full bg-brand-800 px-4 text-[12px] font-medium text-white shadow-lift transition-colors hover:bg-brand-900"
              >
                {t("nearby.list")}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="nearby" className="container-page scroll-mt-24 py-14 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="section-kicker">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
              {districtLabel}
            </p>
            <h2 className="section-title mt-4">{t("nearby.title")}</h2>
            <p className="section-subtitle" aria-live="polite">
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
                : "border-line bg-white text-mute hover:border-brand-300 hover:text-ink",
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
