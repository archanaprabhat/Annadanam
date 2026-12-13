import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSpotDetail } from "@/lib/data";
import { districtSlug } from "@/lib/districts";
import { describeEventWindow, describeRule } from "@/lib/schedule";
import {
  directionsUrl,
  formatDateRange,
  formatDateTime,
  localized,
  photoUrl,
  spotName,
} from "@/lib/utils";
import { absoluteUrl, alternatesForLocale } from "@/lib/seo";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { VerificationBadge } from "@/components/badges";
import { SpotMap } from "@/components/spot-map";
import {
  ClockIcon,
  LeafIcon,
  MapIcon,
  NavigationIcon,
  PhoneIcon,
  ShareIcon,
} from "@/components/icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const spot = await getSpotDetail(id, locale as "ml" | "en");
  if (!spot) return {};
  const description =
    localized(locale as "ml" | "en", spot.description_ml, spot.description_en).slice(0, 160) ||
    `${spotName(locale as "ml" | "en", spot)} — ${spot.town ?? ""}, ${spot.district}`;
  return {
    title: spotName(locale as "ml" | "en", spot),
    description,
    alternates: alternatesForLocale(locale, `/spot/${spot.slug}`),
    openGraph: {
      type: "website",
      url: absoluteUrl(`/${locale}/spot/${spot.slug}`),
      title: spotName(locale as "ml" | "en", spot),
      description,
      images: ["/img/hero-dawn-2400.webp"],
    },
  };
}

export default async function SpotPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const appLocale = locale as "ml" | "en";
  const spot = await getSpotDetail(id, appLocale);
  if (!spot) notFound();

  const t = await getTranslations();
  const name = spotName(appLocale, spot);
  const description = localized(appLocale, spot.description_ml, spot.description_en);
  const address = localized(appLocale, spot.address_ml, spot.address_en);
  const photo = photoUrl(spot.photo_path);
  const district = districtSlug(spot.district);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Place",
    name,
    url: absoluteUrl(`/${locale}/spot/${spot.slug}`),
    ...(description ? { description } : {}),
    address: {
      "@type": "PostalAddress",
      addressLocality: spot.town ?? undefined,
      addressRegion: spot.district,
      addressCountry: "IN",
      ...(address ? { streetAddress: address } : {}),
    },
    ...(spot.lat !== null && spot.lng !== null
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: spot.lat,
            longitude: spot.lng,
          },
        }
      : {}),
    ...(photo ? { image: absoluteUrl(photo) } : {}),
    ...(spot.phone ? { telephone: spot.phone } : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader />
      <main className="container-page py-6 sm:py-8">
        <Link
          href={district ? `/district/${district}` : "/"}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-mute transition-colors hover:text-brand-800"
        >
          <MapIcon className="h-4 w-4 text-brand-600" />
          {t("spot.district")}: {spot.district}
        </Link>

        <header className="mt-3 rounded-[16px] border border-brand-100 bg-paper p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <VerificationBadge verification={spot.verification} />
          </div>

          <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-5xl">
                {name}
              </h1>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-mute">
                <MapIcon className="h-4 w-4 text-brand-700" />
                {[spot.town, spot.district].filter(Boolean).join(", ")}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row lg:shrink-0">
              <a
                href={directionsUrl(spot, appLocale)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                <NavigationIcon className="h-4 w-4" />
                {t("spot.directions")}
              </a>
              <Link
                href={`/submit?kind=edit_spot&spot=${spot.slug}`}
                className="btn-secondary"
              >
                <ShareIcon className="h-4 w-4" />
                {t("spot.suggest")}
              </Link>
              {spot.phone && (
                <a
                  href={`tel:${spot.phone.replace(/[^\d+]/g, "")}`}
                  className="btn-secondary"
                >
                  <PhoneIcon className="h-4 w-4" />
                  {t("spot.call", { phone: spot.phone })}
                </a>
              )}
            </div>
          </div>
        </header>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="min-w-0">
            {photo ? (
              <div className="overflow-hidden rounded-[14px] border border-line bg-brand-50">
                <Image
                  src={photo}
                  alt={t("spot.photoAlt", { name })}
                  width={1200}
                  height={700}
                  className="h-auto w-full object-cover"
                  priority
                />
              </div>
            ) : (
              <div className="relative grid h-48 place-items-center overflow-hidden rounded-[14px] border border-brand-100 bg-brand-50 text-center">
                <LeafIcon
                  className="pointer-events-none absolute -bottom-6 -right-6 h-40 w-40 rotate-[-12deg] text-brand-200/60"
                  strokeWidth={1}
                />
                <div className="relative">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white text-brand-700 shadow-soft">
                    <LeafIcon className="h-6 w-6" />
                  </span>
                  <p className="mt-3 text-sm text-mute">{t("spot.noPhoto")}</p>
                </div>
              </div>
            )}

            {description && (
              <section className="mt-6">
                <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
                  {t("spot.about")}
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-7 text-mute">
                  {description}
                </p>
              </section>
            )}

            <section className="mt-6 rounded-[14px] border border-line bg-white p-5 shadow-soft sm:p-6">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-[-0.01em] text-ink">
                <ClockIcon className="h-5 w-5 text-brand-700" />
                {t("spot.schedule")}
              </h2>
              {spot.schedules.length === 0 ? (
                <p className="mt-3 rounded-[12px] bg-brand-50 px-4 py-3 text-sm text-mute">
                  {t("spot.noSchedule")}
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {spot.schedules.map((rule) => {
                    const ruleText = describeRule(rule, appLocale, t);
                    const note = localized(appLocale, rule.note_ml, rule.note_en);
                    return (
                      <li
                        key={rule.id}
                        className="flex gap-3 rounded-[12px] bg-brand-50/60 px-4 py-3 text-sm"
                      >
                        <LeafIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                        <div>
                          <p className="font-medium text-ink">{ruleText.line}</p>
                          {note && (
                            <p className="mt-1 text-xs leading-5 text-mute">{note}</p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="mt-3 text-xs text-mute">{t("spot.timingsNote")}</p>
            </section>

            <section className="mt-6">
              <h2 className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
                {t("spot.events")}
              </h2>
              {spot.events.length === 0 ? (
                <p className="mt-3 rounded-[12px] bg-brand-50 px-4 py-3 text-sm text-mute">
                  {t("spot.noEvents")}
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {spot.events.map((event) => {
                    const title =
                      localized(appLocale, event.title_ml, event.title_en) || t(`meal.${event.meal}`);
                    const window = describeEventWindow(event, appLocale, t);
                    return (
                      <li
                        key={event.id}
                        className={
                          event.is_closure
                            ? "rounded-[12px] border border-red-200 bg-red-50 p-4"
                            : "rounded-[12px] border border-brand-200 bg-brand-50 p-4"
                        }
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-ink">{title}</p>
                          <span
                            className={
                              event.is_closure
                                ? "badge bg-red-100 text-red-800"
                                : "badge bg-brand-700 text-white"
                            }
                          >
                            {event.is_closure ? t("spot.closure") : t("week.eventBadge")}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-mute">
                          {formatDateRange(event.starts_at, event.ends_at, appLocale)}
                          {event.daily_start && event.daily_end
                            ? ` · ${window}`
                            : ` · ${formatDateTime(event.starts_at, appLocale)} – ${formatDateTime(event.ends_at, appLocale)}`}
                        </p>
                        <p className="mt-1 text-xs font-medium text-brand-900">
                          {t(`meal.${event.meal}`)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <aside className="space-y-4">
            {spot.lat !== null && spot.lng !== null && (
              <div>
                <SpotMap spot={spot} label={t("spot.mapLabel", { name })} />
                {spot.location_source === "town_centroid" && (
                  <p className="mt-2 rounded-[12px] bg-cream-100 px-4 py-3 text-xs leading-5 text-mute">
                    {t("spot.locationApproxNote")}
                  </p>
                )}
              </div>
            )}

            <div className="card p-5 text-sm">
              {address && (
                <div className="mb-4">
                  <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
                    {t("spot.address")}
                  </h2>
                  <p className="mt-1.5 whitespace-pre-line leading-6 text-ink">{address}</p>
                </div>
              )}
              {spot.phone && (
                <div>
                  <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
                    {t("spot.phone")}
                  </h2>
                  <a
                    href={`tel:${spot.phone.replace(/[^\d+]/g, "")}`}
                    className="mt-1 inline-flex min-h-11 items-center font-medium text-brand-800 link-underline"
                  >
                    {spot.phone}
                  </a>
                </div>
              )}
              <p className="mt-4 rounded-[12px] bg-brand-50 px-4 py-3 text-xs leading-5 text-brand-900">
                {t("spot.timingsNote")}
              </p>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
