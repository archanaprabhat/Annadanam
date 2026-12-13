"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { SpotCard } from "@/lib/types";
import { Link } from "@/i18n/navigation";
import { districtSlug } from "@/lib/districts";
import { cn, spotName } from "@/lib/utils";
import { SpotCard as SpotCardView } from "./spot-card";
import { ArrowRightIcon, LocateIcon, MapIcon, SearchIcon } from "./icons";

const NearbyMap = dynamic(() => import("./nearby-map"), {
  ssr: false,
  loading: () => <div className="map-skeleton h-[420px] rounded-[12px] lg:h-full" />,
});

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

function Spinner() {
  return (
    <span
      aria-hidden
      className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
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
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Phones get one pane at a time, like a map app. Desktop shows both.
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  const scrollToResults = useCallback(() => {
    // The section already exists, so this works before React paints the rows.
    const target = document.getElementById("nearby");
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, []);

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
        setSelectedId(null);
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
        requestAnimationFrame(scrollToResults);
      }
    },
    [loadSaved, scrollToResults],
  );

  const findNearMe = useCallback(() => {
    setDenied(false);
    setError(false);
    if (!("geolocation" in navigator)) {
      setDenied(true);
      scrollToResults();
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
        requestAnimationFrame(scrollToResults);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }, [fetchNearby, radius, scrollToResults]);

  const resetToDistrict = useCallback(() => {
    setNearby(null);
    setPosition(null);
    setOpenNow(false);
    setQuery("");
    setSelectedId(null);
  }, []);

  const districtCards = useMemo(
    () =>
      cards
        .filter((spot) => spot.district === district)
        .sort((a, b) => spotName(locale, a).localeCompare(spotName(locale, b), locale)),
    [cards, district, locale],
  );

  const visible = nearby ?? districtCards;
  const normalizedQuery = query.trim().toLowerCase();

  const searched = useMemo(() => {
    if (!normalizedQuery) return visible;
    return visible.filter((spot) =>
      [spot.name_ml, spot.name_en, spot.town, spot.district]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [visible, normalizedQuery]);

  const filtered = useMemo(() => {
    const byStatus = openNow ? searched.filter((spot) => spot.status === "open_now") : searched;
    if (!selectedId) return byStatus;
    return byStatus.filter((spot) => spot.id === selectedId);
  }, [searched, openNow, selectedId]);

  const mapSpots = useMemo(
    () => (openNow ? searched.filter((spot) => spot.status === "open_now") : searched),
    [searched, openNow],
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

        <div className="relative container-page pb-16 pt-10 sm:pb-24 sm:pt-20">
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <h1 className="min-h-[3.06em] whitespace-pre-line font-display text-[clamp(2.9rem,7.4vw,5.2rem)] font-normal leading-[1.02] tracking-[-0.03em] text-ink">
              <HighlightedTitle title={t("hero.title")} locale={locale} />
            </h1>

            <p className="mt-6 min-h-[3.6em] max-w-[40ch] text-[15.5px] leading-[1.8] text-mute">
              {t("hero.subtitle")}
            </p>

            <form
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                scrollToResults();
              }}
              className="search-field mt-8 flex w-full max-w-xl items-center gap-1.5 rounded-full border border-line bg-surface/95 p-1.5 shadow-soft backdrop-blur"
            >
              <SearchIcon className="ml-2.5 h-4 w-4 shrink-0 text-mute" />
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelectedId(null);
                }}
                placeholder={t("hero.searchPlaceholder")}
                aria-label={t("hero.searchPlaceholder")}
                className="min-h-10 min-w-0 flex-1 appearance-none bg-transparent px-1.5 text-sm text-ink outline-none focus:outline-none focus-visible:outline-none placeholder:text-mute [&::-webkit-search-cancel-button]:hidden"
              />
              <button
                type="submit"
                className="hidden min-h-10 shrink-0 items-center rounded-full px-3 text-[13px] font-medium text-ink transition-colors hover:bg-cream-100 sm:inline-flex"
              >
                {t("hero.search")}
              </button>
              <button
                type="button"
                onClick={findNearMe}
                disabled={loading}
                aria-label={loading ? t("hero.locating") : t("hero.useLocation")}
                className="btn-primary min-h-10 w-[8.5rem] shrink-0 gap-1.5 px-3 text-[13px]"
              >
                {loading ? <Spinner /> : <LocateIcon className="h-4 w-4" />}
                <span>{loading ? t("hero.locatingShort") : t("hero.useLocation")}</span>
              </button>
            </form>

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

      <section id="nearby" className="section-wide scroll-mt-24 pb-14 pt-10 sm:pb-20 sm:pt-14">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-end sm:justify-between sm:text-left">
          <div>
            <h2 className="section-title min-h-[2.1em] lg:min-h-0">{t("nearby.title")}</h2>
            <p className="mt-1 text-sm text-mute" aria-live="polite">
              {t("nearby.resultsCount", { count: filtered.length })}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-end">
            <div className="flex rounded-full border border-line bg-surface p-1 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileView("list")}
                aria-pressed={mobileView === "list"}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  mobileView === "list" ? "bg-ink text-paper" : "text-mute",
                )}
              >
                {t("nearby.list")}
              </button>
              <button
                type="button"
                onClick={() => setMobileView("map")}
                aria-pressed={mobileView === "map"}
                disabled={mapSpots.length === 0}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40",
                  mobileView === "map" ? "bg-ink text-paper" : "text-mute",
                )}
              >
                {t("nearby.map")}
              </button>
            </div>

            {selectedId && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="btn-secondary min-h-9 px-3 text-xs"
              >
                <MapIcon className="h-4 w-4" />
                {t("nearby.resetMap")}
              </button>
            )}
            {normalizedQuery && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-[13px] font-medium text-brand-800 underline decoration-brand-300 underline-offset-4 transition-colors hover:decoration-brand-700"
              >
                {t("nearby.clearSearch")}
              </button>
            )}
            {nearby && (
              <button
                type="button"
                onClick={resetToDistrict}
                className="text-[13px] font-medium text-brand-800 underline decoration-brand-300 underline-offset-4 transition-colors hover:decoration-brand-700"
              >
                {t("nearby.useDistrict", { district: districtLabel })}
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpenNow((value) => !value)}
              aria-pressed={openNow}
              className={cn(
                "chip min-h-9",
                openNow
                  ? "border-brand-800 bg-brand-800 text-white"
                  : "border-line bg-surface text-mute hover:border-brand-300 hover:text-ink",
              )}
            >
              <span
                className={cn("h-1.5 w-1.5 rounded-full", openNow ? "bg-white" : "bg-brand-600")}
              />
              {t("nearby.openNow")}
            </button>
          </div>
        </div>

        {offline && (
          <p className="mt-6 flex items-center gap-2 rounded-[10px] border border-brand-200 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-900">
            <span className="h-2 w-2 rounded-full bg-brand-600" />
            {t("nearby.offline")}
          </p>
        )}

        <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
          <div
            className={cn(
              "order-1 min-w-0",
              mobileView === "map" && "hidden lg:block",
            )}
          >
            {filtered.length > 0 ? (
              <>
                <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
                  {filtered.slice(0, 6).map((spot, index) => (
                    <SpotCardView key={spot.id} spot={spot} priority={index < 4} />
                  ))}
                </div>

                {filtered.length > 6 && (
                  <div className="mt-7 flex justify-center">
                    <Link href="/places" className="btn-secondary">
                      {t("nearby.showAll", { count: districtCards.length })}
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </div>
                )}
              </>
            ) : (
              <div className="card p-8 text-center sm:p-12">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-100 text-brand-800">
                  <SearchIcon className="h-7 w-7" />
                </span>

                {normalizedQuery ? (
                  <>
                    <h3 className="mt-4 font-display text-2xl font-normal text-ink">
                      {t("nearby.noSearchTitle", { query: query.trim() })}
                    </h3>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-mute">
                      {t("nearby.noSearchBody")}
                    </p>
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="btn-primary mt-5"
                    >
                      {t("nearby.clearSearch")}
                    </button>
                  </>
                ) : (
                  <>
                    <h3 className="mt-4 font-display text-2xl font-normal text-ink">
                      {t("nearby.emptyTitle")}
                    </h3>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-mute">
                      {nearby ? t("nearby.outsideRadius") : t("nearby.emptyBody")}
                    </p>
                    <div className="mt-5 flex flex-col items-center justify-center gap-2 sm:flex-row">
                      {nearby && (
                        <button type="button" onClick={resetToDistrict} className="btn-primary">
                          {t("nearby.useDistrict", { district: districtLabel })}
                        </button>
                      )}
                      {openNow && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenNow(false);
                            setSelectedId(null);
                          }}
                          className="btn-secondary"
                        >
                          {t("nearby.clearFilters")}
                        </button>
                      )}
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
                  </>
                )}
              </div>
            )}
          </div>

          {mapSpots.length > 0 && (
            <aside
              className={cn(
                "order-2 min-w-0 lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)] lg:self-start",
                mobileView === "list" && "hidden lg:block",
              )}
            >
              <NearbyMap
                fill
                spots={mapSpots}
                label={t("nearby.mapLabel")}
                focus={position}
                selectedId={selectedId}
                onSelect={(id) => setSelectedId((current) => (current === id ? null : id))}
              />
            </aside>
          )}
        </div>
      </section>
    </>
  );
}
