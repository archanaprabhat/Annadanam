"use client";

import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";

export type LatLng = { lat: number; lng: number };

const pinIcon = L.divIcon({
  className: "",
  html: '<div class="map-pin"><span>🍛</span></div>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

function ClickHandler({ onChange }: { onChange: (value: LatLng) => void }) {
  useMapEvents({
    click(event) {
      onChange({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  return null;
}

function Recenter({ value }: { value: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (value) map.setView([value.lat, value.lng], Math.max(map.getZoom(), 13));
  }, [map, value]);
  return null;
}

export default function MapPickerInner({
  value,
  onChange,
}: {
  value: LatLng | null;
  onChange: (value: LatLng) => void;
}) {
  const center = value ?? { lat: 11.8745, lng: 75.3704 };

  return (
    <div className="h-[260px] overflow-hidden rounded-2xl border border-stone-300">
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={value ? 13 : 8}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onChange={onChange} />
        <Recenter value={value} />
        {value && (
          <Marker
            position={[value.lat, value.lng]}
            icon={pinIcon}
            draggable
            eventHandlers={{
              dragend(event) {
                const marker = event.target as L.Marker;
                const position = marker.getLatLng();
                onChange({ lat: position.lat, lng: position.lng });
              },
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}
