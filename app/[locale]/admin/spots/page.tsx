import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAdminSpots } from "@/lib/admin";
import { DISTRICTS } from "@/lib/districts";
import { formatDate } from "@/lib/utils";
import { FilterIcon, MapPinIcon, SearchIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

type Search = {
  q?: string;
  district?: string;
  verification?: string;
  pin?: string;
};

export default async function AdminSpotsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Search>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const spots = await getAdminSpots({
    search: query.q,
    district: query.district,
    verification: query.verification,
    pin: query.pin,
  });

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight">{t("spotsTitle")}</h1>
      <p className="mt-1 text-sm text-stone-600">{t("spotsIntro")}</p>

      <form
        action={`/${locale}/admin/spots`}
        method="get"
        className="mt-4 flex flex-col gap-2 rounded-2xl border border-stone-200 bg-white p-3 sm:flex-row sm:items-center"
      >
        <label className="flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-stone-300 px-3">
          <SearchIcon className="h-4 w-4 text-stone-400" />
          <span className="sr-only">{t("search")}</span>
          <input
            name="q"
            defaultValue={query.q ?? ""}
            placeholder={t("search")}
            className="min-h-11 w-full bg-transparent text-sm focus:outline-none"
          />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-xs text-stone-500">
          <FilterIcon className="h-4 w-4" />
          <span className="sr-only">{t("filterDistrict")}</span>
          <select
            name="district"
            defaultValue={query.district ?? ""}
            className="input min-h-11 py-1.5 text-xs sm:w-40"
          >
            <option value="">{t("any")}</option>
            {DISTRICTS.map((district) => (
              <option key={district.slug} value={district.name}>
                {district.name}
              </option>
            ))}
          </select>
        </label>
        <select
          name="verification"
          defaultValue={query.verification ?? ""}
          aria-label={t("filterVerification")}
          className="input min-h-11 py-1.5 text-xs sm:w-40"
        >
          <option value="">{t("filterVerification")}: {t("any")}</option>
          <option value="verified">{t("verified")}</option>
          <option value="community_list">{t("community")}</option>
        </select>
        <select
          name="pin"
          defaultValue={query.pin ?? ""}
          aria-label={t("filterPin")}
          className="input min-h-11 py-1.5 text-xs sm:w-36"
        >
          <option value="">{t("filterPin")}: {t("any")}</option>
          <option value="has">{t("hasPin")}</option>
          <option value="none">{t("noPin")}</option>
        </select>
        <button type="submit" className="btn-primary min-h-11 text-xs">
          {t("search")}
        </button>
      </form>

      {spots.length === 0 ? (
        <div className="card mt-4 p-6 text-center text-sm text-stone-600">{t("noSpots")}</div>
      ) : (
        <ul className="mt-4 space-y-2">
          {spots.map((spot) => (
            <li key={spot.id}>
              <Link
                href={`/admin/spots/${spot.id}`}
                className="card flex flex-col gap-2 p-4 transition hover:border-brand-300 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-base font-bold">{spot.name_ml}</span>
                    {spot.name_en && (
                      <span className="text-sm text-stone-500">· {spot.name_en}</span>
                    )}
                    {!spot.is_active && (
                      <span className="badge bg-red-100 text-red-800">{t("hidden")}</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-stone-500">
                    {[
                      t(`spotType.${spot.type}` as never),
                      spot.town,
                      spot.district,
                      formatDate(spot.updated_at, locale as "ml" | "en"),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={
                      spot.verification === "verified"
                        ? "badge bg-brand-100 text-brand-900"
                        : "badge bg-stone-100 text-stone-700"
                    }
                  >
                    {spot.verification === "verified" ? t("verified") : t("community")}
                  </span>
                  <span className="badge bg-stone-100 text-stone-700">
                    <MapPinIcon className="h-3.5 w-3.5" />
                    {spot.lat !== null ? t("hasPin") : t("pinMissing")}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
