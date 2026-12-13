"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { SpotCard } from "@/lib/types";
import { formatDistance, spotName } from "@/lib/utils";

const leafSvg =
  '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4c-7 0-13 3-15.5 8.5C2.8 16.2 5.2 20 9.4 20c6.1 0 10.4-6.2 10.6-16Z"/><path d="M4 21c2.5-6 6.5-9.5 12-12"/></svg>';

const pinIcon = L.divIcon({
  className: "",
  html: `<div class="map-pin"><span>${leafSvg}</span></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 24],
  popupAnchor: [0, -22],
});

const activePinIcon = L.divIcon({
  className: "",
  html: `<div class="map-pin map-pin-active"><span>${leafSvg}</span></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -26],
});

function FocusView({ spots, focus }: { spots: SpotCard[]; focus?: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (spots.length === 0 && focus) map.setView([focus.lat, focus.lng], 9);
  }, [map, spots.length, focus]);
  return null;
}

/**
 * The map is hidden behind the List/Map switch on phones, so Leaflet measures
 * a zero-size box on mount. Watch the container and re-measure when it appears.
 */
function MapResizer() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container);
    map.invalidateSize();
    return () => observer.disconnect();
  }, [map]);
  return null;
}

function FitBounds({
  spots,
  focus,
  selectedId,
}: {
  spots: SpotCard[];
  focus?: { lat: number; lng: number } | null;
  selectedId?: string | null;
}) {
  const map = useMap();
  useEffect(() => {
    const fit = () => {
      // The phone map starts hidden, so its first measurement is 0x0. Re-fit
      // whenever the container changes size instead of trusting that first fit.
      map.invalidateSize();

      const selected = selectedId
        ? spots.find((spot) => spot.id === selectedId)
        : undefined;
      if (selected && selected.lat !== null && selected.lng !== null) {
        map.setView([selected.lat, selected.lng], 13);
        return;
      }

      // "Near me" is about the visitor, not the whole district. Stay close.
      if (focus) {
        map.setView([focus.lat, focus.lng], 12);
        return;
      }

      const points = spots
        .filter((spot) => spot.lat !== null && spot.lng !== null)
        .map((spot) => [spot.lat as number, spot.lng as number] as [number, number]);
      if (points.length === 0) return;
      if (points.length === 1) {
        map.setView(points[0] as [number, number], 13);
        return;
      }

      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [18, 18], maxZoom: 14, animate: false });
      // A tall panel would otherwise fit the whole coast. Keep the district
      // readable instead of zooming out to Kasaragod and Kozhikode.
      if (map.getZoom() < 11) {
        map.setView(bounds.getCenter(), 11, { animate: false });
      }
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map, spots, focus, selectedId]);
  return null;
}

export default function NearbyMap({
  spots,
  height = 340,
  fill = false,
  label,
  focus,
  selectedId,
  onSelect,
}: {
  spots: SpotCard[];
  height?: number | string;
  /** Let the map stretch to the list height on desktop. */
  fill?: boolean;
  label: string;
  focus?: { lat: number; lng: number } | null;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const locale = useLocale() as "ml" | "en";
  const t = useTranslations();
  const pinned = useMemo(
    () => spots.filter((spot) => spot.lat !== null && spot.lng !== null),
    [spots],
  );
  const center = focus ?? (pinned[0] ? { lat: pinned[0].lat as number, lng: pinned[0].lng as number } : { lat: 10.5, lng: 76.2 });

  return (
    <div
      className={
        fill
          ? "h-[420px] overflow-hidden rounded-[12px] border border-line bg-brand-50 lg:h-full"
          : "overflow-hidden rounded-[12px] border border-line bg-brand-50"
      }
      style={fill ? undefined : { height }}
      role="region"
      aria-label={label}
    >
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={pinned.length > 0 ? 11 : focus ? 9 : 7}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapResizer />
        <FocusView spots={pinned} focus={focus} />
        <FitBounds spots={pinned} focus={focus} selectedId={selectedId} />
        {pinned.map((spot) => (
          <Marker
            key={spot.id}
            position={[spot.lat as number, spot.lng as number]}
            icon={spot.id === selectedId ? activePinIcon : pinIcon}
            eventHandlers={onSelect ? { click: () => onSelect(spot.id) } : undefined}
          >
            <Popup>
              <div className="min-w-36">
                <Link href={`/spot/${spot.slug}`} className="font-semibold text-brand-900">
                  {spotName(locale, spot)}
                </Link>
                <p className="mt-1 text-xs text-mute">
                  {spot.status ? `${t(`status.${spot.status}`)} · ` : ""}
                  {spot.distance_m !== undefined
                    ? t("nearby.distance", { distance: formatDistance(spot.distance_m) })
                    : spot.town}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
