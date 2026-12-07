"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { SpotCard } from "@/lib/types";
import { DISTRICTS, districtBySlug, districtSlug } from "@/lib/districts";
import { cn, spotName } from "@/lib/utils";
import { SpotCard as SpotCardView } from "./spot-card";
import { FilterIcon, ListIcon, LocateIcon, MapIcon, SearchIcon } from "./icons";

const NearbyMap = dynamic(() => import("./nearby-map"), {
  ssr: false,
  loading: () => (
    <div className="grid h-[340px] place-items-center rounded-2xl border border-stone-200 bg-stone-100 text-sm text-stone-500">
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

const STORAGE_KEY = "free-food-finder:last-nearby";

export function HomeNearby({ cards }: { cards: SpotCard[] }) {
  const locale = useLocale() as "ml" | "en";
  const t = useTranslations();
  const [district, setDistrict] = useState("Kannur");
  const [nearby, setNearby] = useState<SpotCard[] | null>(null);
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [radius, setRadius] = useState(25_000);
  const [mode, setMode] = useState<"list" | "map">("list");
  const [loading, setLoading] = useState(false);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState(false);
  const [offline, setOffline] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const [meal, setMeal] = useState("all");
  const [spotType, setSpotType] = useState("all");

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
    () =>
      visible.filter((spot) => {
        if (openNow && spot.status !== "open_now") return false;
        if (meal !== "all" && spot.meal !== meal) return false;
        if (spotType !== "all" && spot.type !== spotType) return false;
        return true;
      }),
    [visible, openNow, meal, spotType],
  );

  const hasFilters = openNow || meal !== "all" || spotType !== "all";
  const districtLabel = t(`districts.names.${districtSlug(district) ?? "kannur"}`);

  return (
    <>
      <section className="relative overflow-hidden border-b border-amber-100 bg-gradient-to-b from-amber-50 via-orange-50 to-[#fffaf3]">
        <div className="container-page py-10 sm:py-14">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-stone-950 sm:text-5xl">
              {t("hero.title")}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-stone-700 sm:text-base">
              {t("hero.subtitle")}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={findNearMe}
              disabled={loading}
              className="btn-primary min-h-12 justify-center px-5 text-base shadow-sm"
            >
              <LocateIcon className="h-5 w-5" />
              {loading ? t("hero.locating") : t("hero.find")}
            </button>
            <label className="flex min-h-12 items-center gap-2 rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-700 shadow-sm">
              <span className="sr-only">{t("hero.districtLabel")}</span>
              <select
                value={districtSlug(district) ?? "kannur"}
                onChange={(event) => chooseDistrict(event.target.value)}
                className="min-h-11 flex-1 bg-transparent pr-6 text-sm font-medium text-stone-900 focus:outline-none"
              >
                {DISTRICTS.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {t(`districts.names.${item.slug}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {denied && (
            <p className="mt-3 max-w-md rounded-xl bg-white/80 px-3 py-2 text-xs leading-5 text-stone-700">
              {t("hero.permissionDenied")}
            </p>
          )}
          {error && (
            <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              {t("nearby.loadError")}
            </p>
          )}
        </div>
      </section>

      <section id="nearby" className="container-page py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="section-title">{t("nearby.title")}</h2>
            <p className="section-subtitle">
              {nearby
                ? t("nearby.resultsCount", { count: filtered.length })
                : t("nearby.districtIntro", { district: districtLabel })}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-stone-300 bg-white p-1">
            <button
              type="button"
              onClick={() => setMode("list")}
              aria-pressed={mode === "list"}
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold",
                mode === "list" ? "bg-stone-900 text-white" : "text-stone-600",
              )}
            >
              <ListIcon className="h-4 w-4" />
              {t("nearby.list")}
            </button>
            <button
              type="button"
              onClick={() => setMode("map")}
              aria-pressed={mode === "map"}
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold",
                mode === "map" ? "bg-stone-900 text-white" : "text-stone-600",
              )}
            >
              <MapIcon className="h-4 w-4" />
              {t("nearby.map")}
            </button>
          </div>
        </div>

        {offline && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
            {t("nearby.offline")}
          </p>
        )}

        <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-stone-200 bg-white/80 p-3 sm:flex-row sm:items-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-stone-500">
            <FilterIcon className="h-4 w-4" />
            {t("nearby.filters")}
          </span>
          <button
            type="button"
            onClick={() => setOpenNow((value) => !value)}
            aria-pressed={openNow}
            className={cn(
              "chip min-h-11",
              openNow
                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                : "border-stone-300 bg-white text-stone-700",
            )}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            {t("nearby.openNow")}
          </button>
          <label className="sr-only" htmlFor="meal-filter">
            {t("nearby.mealType")}
          </label>
          <select
            id="meal-filter"
            value={meal}
            onChange={(event) => setMeal(event.target.value)}
            className="input min-h-11 flex-1 py-1.5 text-xs sm:max-w-44"
          >
            <option value="all">
              {t("nearby.mealType")}: {t("nearby.all")}
            </option>
            {(["breakfast", "lunch", "dinner", "snack", "kanji", "other"] as const).map((value) => (
              <option key={value} value={value}>
                {t(`meal.${value}`)}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="type-filter">
            {t("nearby.spotType")}
          </label>
          <select
            id="type-filter"
            value={spotType}
            onChange={(event) => setSpotType(event.target.value)}
            className="input min-h-11 flex-1 py-1.5 text-xs sm:max-w-44"
          >
            <option value="all">
              {t("nearby.spotType")}: {t("nearby.all")}
            </option>
            {(
              ["temple", "church", "mosque", "gurudwara", "ashram", "ngo", "community_kitchen", "other"] as const
            ).map((value) => (
              <option key={value} value={value}>
                {t(`spotType.${value}`)}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setOpenNow(false);
                setMeal("all");
                setSpotType("all");
              }}
              className="btn-ghost min-h-11 px-2 text-xs"
            >
              {t("nearby.clearFilters")}
            </button>
          )}
        </div>

        {mode === "map" ? (
          <div className="mt-4">
            {filtered.some((spot) => spot.lat !== null) ? (
              <NearbyMap
                spots={filtered}
                label={t("nearby.mapLabel")}
                focus={position}
              />
            ) : (
              <div className="card grid h-48 place-items-center p-6 text-center text-sm text-stone-600">
                {t("nearby.noMapPins")}
              </div>
            )}
          </div>
        ) : filtered.length > 0 ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {filtered.map((spot) => (
              <SpotCardView key={spot.id} spot={spot} />
            ))}
          </div>
        ) : (
          <div className="card mt-4 p-6 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber-100 text-brand-800">
              <SearchIcon className="h-6 w-6" />
            </span>
            <h3 className="mt-3 text-base font-bold">{t("nearby.emptyTitle")}</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-stone-600">
              {t("nearby.emptyBody")}
            </p>
            <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row">
              <label className="text-sm text-stone-700" htmlFor="radius">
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
              <p className="mt-4 text-xs text-stone-500">{t("nearby.shareLocation")}</p>
            )}
          </div>
        )}
      </section>
    </>
  );
}
