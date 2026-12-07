"use client";

import dynamic from "next/dynamic";
import type { SpotCard } from "@/lib/types";

const NearbyMap = dynamic(() => import("./nearby-map"), {
  ssr: false,
  loading: () => <div className="h-[260px] rounded-[12px] bg-brand-50" />,
});

export function SpotMap({ spot, label }: { spot: SpotCard; label: string }) {
  if (spot.lat === null || spot.lng === null) return null;
  return <NearbyMap spots={[spot]} label={label} height={260} focus={{ lat: spot.lat, lng: spot.lng }} />;
}
