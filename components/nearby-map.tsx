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
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -26],
});

const activePinIcon = L.divIcon({
  className: "",
  html: `<div class="map-pin map-pin-active"><span>${leafSvg}</span></div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 34],
  popupAnchor: [0, -30],
});

function FocusView({ spots, focus }: { spots: SpotCard[]; focus?: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (spots.length === 0 && focus) map.setView([focus.lat, focus.lng], 9);
  }, [map, spots.length, focus]);
  return null;
}

function FitBounds({ spots }: { spots: SpotCard[] }) {
  const map = useMap();
  useEffect(() => {
    const points = spots
      .filter((spot) => spot.lat !== null && spot.lng !== null)
      .map((spot) => [spot.lat as number, spot.lng as number] as [number, number]);
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0] as [number, number], 13);
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: [28, 28], maxZoom: 14 });
  }, [map, spots]);
  return null;
}

export default function NearbyMap({
  spots,
  height = 340,
  label,
  focus,
  selectedId,
  onSelect,
}: {
  spots: SpotCard[];
  height?: number | string;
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
      className="overflow-hidden rounded-[12px] border border-line bg-brand-50"
      style={{ height }}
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
        <FocusView spots={pinned} focus={focus} />
        <FitBounds spots={pinned} />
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
