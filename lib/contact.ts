/**
 * The WhatsApp group is optional until Archana creates it. Set
 * NEXT_PUBLIC_WHATSAPP_GROUP_URL to an https://chat.whatsapp.com/... invite
 * and the community band becomes a real join button. Until then the UI says
 * the link is coming soon instead of sending people to a dead URL.
 */
export function whatsAppGroupUrl(): string | null {
  const value = process.env.NEXT_PUBLIC_WHATSAPP_GROUP_URL?.trim();
  if (!value) return null;
  if (!value.startsWith("https://")) return null;
  return value;
}
