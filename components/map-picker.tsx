"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { LocateIcon, MapPinIcon } from "./icons";
import type { LatLng } from "./map-picker-inner";

const MapPickerInner = dynamic(() => import("./map-picker-inner"), {
  ssr: false,
  loading: () => <div className="h-[260px] rounded-2xl bg-stone-100" />,
});

export function MapPicker({
  value,
  onChange,
}: {
  value: LatLng | null;
  onChange: (value: LatLng) => void;
}) {
  const t = useTranslations("submit.map");
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState(false);

  const useMyLocation = () => {
    setError(false);
    if (!("geolocation" in navigator)) {
      setError(true);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onChange({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocating(false);
      },
      () => {
        setError(true);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-stone-800">{t("label")}</p>
          <p className="text-xs text-stone-500">{t("help")}</p>
        </div>
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="btn-secondary min-h-11 text-xs"
        >
          <LocateIcon className="h-4 w-4" />
          {locating ? t("locating") : t("useLocation")}
        </button>
      </div>
      <MapPickerInner value={value} onChange={onChange} />
      <p className="mt-2 flex items-center gap-1 text-xs text-stone-600">
        <MapPinIcon className="h-3.5 w-3.5" />
        {value ? t("pinSet") : t("noPin")}
      </p>
      {error && <p className="mt-1 text-xs text-red-700">{t("error")}</p>}
    </div>
  );
}
