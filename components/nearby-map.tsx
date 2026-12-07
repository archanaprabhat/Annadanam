"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { SpotCard } from "@/lib/types";
import { formatDistance, spotName } from "@/lib/utils";

const pinIcon = L.divIcon({
  className: "",
  html: '<div class="map-pin"><span>🍛</span></div>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -24],
});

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
}: {
  spots: SpotCard[];
  height?: number;
  label: string;
  focus?: { lat: number; lng: number } | null;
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
      className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-100"
      style={{ height }}
      role="region"
      aria-label={label}
    >
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={pinned.length > 0 ? 11 : 7}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds spots={pinned} />
        {pinned.map((spot) => (
          <Marker key={spot.id} position={[spot.lat as number, spot.lng as number]} icon={pinIcon}>
            <Popup>
              <div className="min-w-36">
                <Link href={`/spot/${spot.slug}`} className="font-semibold text-brand-800">
                  {spotName(locale, spot)}
                </Link>
                <p className="mt-1 text-xs text-stone-600">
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
