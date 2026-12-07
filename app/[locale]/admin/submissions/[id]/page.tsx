import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAdminSpot, getSubmission, submissionName } from "@/lib/admin";
import { AdminReview } from "@/components/admin-review";
import { formatDateTime, spotName } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminSubmissionPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const submission = await getSubmission(id);
  if (!submission) notFound();

  const currentSpot = submission.target_spot_id
    ? await getAdminSpot(submission.target_spot_id)
    : null;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/admin"
          className="inline-flex min-h-11 items-center text-sm font-medium text-stone-600 hover:text-brand-800"
        >
          ← {t("backToQueue")}
        </Link>
        <span className="badge bg-stone-100 text-stone-700">{t(`kind.${submission.kind}`)}</span>
        <span className="text-xs text-stone-500">
          {formatDateTime(submission.created_at, locale as "ml" | "en")} ·{" "}
          {submission.submitted_by.slice(0, 8)}
        </span>
      </div>

      <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
        {t("reviewTitle")}: {submissionName(submission)}
      </h1>

      {currentSpot && (
        <div className="mt-2 flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm">
          <span className="text-stone-500">{t("currentSpot")}:</span>
          <span className="font-medium">{spotName(locale as "ml" | "en", currentSpot)}</span>
          <Link
            href={`/spot/${currentSpot.slug}`}
            className="text-xs font-medium text-brand-800 underline"
          >
            {t("view")}
          </Link>
          <Link
            href={`/admin/spots/${currentSpot.id}`}
            className="text-xs font-medium text-brand-800 underline"
          >
            {t("edit")}
          </Link>
        </div>
      )}

      <div className="mt-4">
        <AdminReview submission={submission} />
      </div>
    </div>
  );
}
