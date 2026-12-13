/**
 * Canonical URLs and language alternates.
 *
 * V0 is one site with two languages. Google should index one canonical URL per
 * page and know that /ml/... and /en/... are the same page in two languages.
 * Set NEXT_PUBLIC_SITE_URL in Vercel to the real domain; the fallback is the
 * project's Vercel address.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://annadanam.vercel.app"
).replace(/\/$/, "");

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Per-page alternates: the current locale is canonical, the other points to itself. */
export function alternatesForLocale(locale: string, path: string) {
  const clean = path === "/" ? "" : path;
  return {
    canonical: absoluteUrl(`/${locale}${clean}`),
    languages: {
      ml: absoluteUrl(`/ml${clean}`),
      en: absoluteUrl(`/en${clean}`),
      "x-default": absoluteUrl(`/ml${clean}`),
    },
  };
}
