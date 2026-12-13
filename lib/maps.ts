/**
 * Google Maps share links come in several shapes. We never call Google's API;
 * when the link already contains coordinates we read them, otherwise the user
 * can still tap the map to place the pin.
 *
 * Supported examples:
 *   https://www.google.com/maps/@11.8745,75.3704,15z
 *   https://www.google.com/maps/place/.../data=!3d11.87!4d75.37
 *   https://maps.google.com/?q=11.8745,75.3704
 *   https://www.google.com/maps/search/?api=1&query=11.8745,75.3704
 */
export type LatLng = { lat: number; lng: number };

export function extractLatLng(value: string): LatLng | null {
  const text = value.trim();
  if (!text) return null;

  const patterns = [
    /@(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)/,
    /!3d(-?\d{1,3}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/,
    /[?&](?:q|query|ll|center)=(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)/,
    /^\s*(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)\s*$/,
  ];

  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (!match) continue;
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) continue;
    return { lat, lng };
  }
  return null;
}
