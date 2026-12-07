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
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { VerificationBadge } from "@/components/badges";
import { SpotMap } from "@/components/spot-map";
import { BowlIcon, ClockIcon, MapPinIcon, NavigationIcon, PhoneIcon, ShareIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const spot = await getSpotDetail(id, locale as "ml" | "en");
  if (!spot) return {};
  return {
    title: spotName(locale as "ml" | "en", spot),
    description: localized(locale as "ml" | "en", spot.description_ml, spot.description_en).slice(0, 160),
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

  return (
    <>
      <SiteHeader />
      <main className="container-page py-6">
        <Link
          href={districtSlug(spot.district) ? `/district/${districtSlug(spot.district)}` : "/"}
          className="inline-flex min-h-11 items-center text-sm font-medium text-stone-600 hover:text-brand-800"
        >
          ← {t("spot.district")}: {spot.district}
        </Link>

        <div className="mt-2 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge bg-stone-100 text-stone-700">{t(`spotType.${spot.type}`)}</span>
              <VerificationBadge verification={spot.verification} />
            </div>
            <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {name}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-stone-600">
              <MapPinIcon className="h-4 w-4 text-brand-700" />
              {[spot.town, spot.district].filter(Boolean).join(", ")}
            </p>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <a
                href={directionsUrl(spot, appLocale)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                <NavigationIcon className="h-5 w-5" />
                {t("spot.directions")}
              </a>
              <Link
                href={`/submit?kind=edit_spot&spot=${spot.slug}`}
                className="btn-secondary"
              >
                <ShareIcon className="h-5 w-5" />
                {t("spot.suggest")}
              </Link>
              {spot.phone && (
                <a href={`tel:${spot.phone.replace(/[^\d+]/g, "")}`} className="btn-secondary">
                  <PhoneIcon className="h-5 w-5" />
                  {t("spot.call", { phone: spot.phone })}
                </a>
              )}
            </div>

            {photo ? (
              <div className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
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
              <div className="mt-6 grid h-44 place-items-center rounded-2xl border border-dashed border-stone-300 bg-white text-center text-sm text-stone-500">
                <div>
                  <BowlIcon className="mx-auto h-8 w-8 text-brand-700" />
                  <p className="mt-2">{t("spot.noPhoto")}</p>
                </div>
              </div>
            )}

            {description && (
              <section className="mt-6">
                <h2 className="text-lg font-bold">{t("spot.about")}</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-stone-700">{description}</p>
              </section>
            )}

            <section className="mt-6">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <ClockIcon className="h-5 w-5 text-brand-700" />
                {t("spot.schedule")}
              </h2>
              {spot.schedules.length === 0 ? (
                <p className="mt-2 rounded-xl bg-stone-100 px-3 py-2 text-sm text-stone-600">
                  {t("spot.noSchedule")}
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white">
                  {spot.schedules.map((rule) => {
                    const description = describeRule(rule, appLocale, t);
                    const note = localized(appLocale, rule.note_ml, rule.note_en);
                    return (
                      <li key={rule.id} className="px-4 py-3 text-sm">
                        <p className="font-medium text-stone-900">{description.line}</p>
                        {note && <p className="mt-1 text-xs leading-5 text-stone-600">{note}</p>}
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="mt-2 text-xs text-stone-500">{t("spot.timingsNote")}</p>
            </section>

            <section className="mt-6">
              <h2 className="text-lg font-bold">{t("spot.events")}</h2>
              {spot.events.length === 0 ? (
                <p className="mt-2 rounded-xl bg-stone-100 px-3 py-2 text-sm text-stone-600">
                  {t("spot.noEvents")}
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {spot.events.map((event) => {
                    const title =
                      localized(appLocale, event.title_ml, event.title_en) || t(`meal.${event.meal}`);
                    const window = describeEventWindow(event, appLocale, t);
                    return (
                      <li
                        key={event.id}
                        className={
                          event.is_closure
                            ? "rounded-2xl border border-red-200 bg-red-50 p-4"
                            : "rounded-2xl border border-amber-200 bg-amber-50 p-4"
                        }
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold">{title}</p>
                          <span
                            className={
                              event.is_closure
                                ? "badge bg-red-100 text-red-800"
                                : "badge bg-amber-100 text-amber-900"
                            }
                          >
                            {event.is_closure ? t("spot.closure") : t("week.eventBadge")}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-stone-700">
                          {formatDateRange(event.starts_at, event.ends_at, appLocale)}
                          {event.daily_start && event.daily_end
                            ? ` · ${window}`
                            : ` · ${formatDateTime(event.starts_at, appLocale)} – ${formatDateTime(event.ends_at, appLocale)}`}
                        </p>
                        <p className="mt-1 text-xs font-medium text-stone-700">{t(`meal.${event.meal}`)}</p>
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
                  <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {t("spot.locationApproxNote")}
                  </p>
                )}
              </div>
            )}

            <div className="card p-4 text-sm">
              {address && (
                <div className="mb-3">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-stone-500">{t("spot.address")}</h2>
                  <p className="mt-1 whitespace-pre-line text-stone-800">{address}</p>
                </div>
              )}
              {spot.phone && (
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wide text-stone-500">{t("spot.phone")}</h2>
                  <a href={`tel:${spot.phone.replace(/[^\d+]/g, "")}`} className="mt-1 inline-flex min-h-11 items-center font-medium text-brand-800 underline">
                    {spot.phone}
                  </a>
                </div>
              )}
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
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
