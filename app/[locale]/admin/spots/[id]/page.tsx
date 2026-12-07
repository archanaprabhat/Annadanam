import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAdminSpot } from "@/lib/admin";
import { AdminSpotEditor } from "@/components/admin-spot-editor";

export const dynamic = "force-dynamic";

export default async function AdminSpotPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const spot = await getAdminSpot(id);
  if (!spot) notFound();

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/admin/spots"
          className="inline-flex min-h-11 items-center text-sm font-medium text-mute hover:text-brand-800"
        >
          ← {t("backToSpots")}
        </Link>
        <Link
          href={`/spot/${spot.slug}`}
          className="inline-flex min-h-11 items-center text-sm font-medium text-brand-800 underline"
        >
          {t("view")}
        </Link>
      </div>
      <h1 className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
        {t("editTitle")}: {spot.name_ml}
      </h1>
      <p className="mt-1 text-sm text-mute">{t("editIntro")}</p>
      <div className="mt-4">
        <AdminSpotEditor spot={spot} />
      </div>
    </div>
  );
}
