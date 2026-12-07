import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getPendingSubmissions, submissionDistrict, submissionName } from "@/lib/admin";
import { formatDateTime } from "@/lib/utils";
import { ClockIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function AdminQueuePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const submissions = await getPendingSubmissions();

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">{t("queueTitle")}</h1>
      <p className="mt-1 text-sm text-mute">{t("queueIntro")}</p>

      {submissions.length === 0 ? (
        <div className="card mt-6 p-6 text-center text-sm text-mute">{t("empty")}</div>
      ) : (
        <ul className="mt-6 space-y-2">
          {submissions.map((submission) => {
            const name = submissionName(submission);
            const district = submissionDistrict(submission);
            return (
              <li key={submission.id}>
                <Link
                  href={`/admin/submissions/${submission.id}`}
                  className="card flex flex-col gap-2 p-4 transition hover:border-brand-300 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge bg-brand-50 text-mute">
                        {t(`kind.${submission.kind}`)}
                      </span>
                      {submission.target_name && submission.kind !== "new_spot" && (
                        <span className="badge bg-brand-50 text-brand-900">
                          {submission.target_name}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate font-semibold text-ink">{name}</p>
                    <p className="text-xs text-mute">
                      {[district, submission.submitted_by.slice(0, 8)].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs text-mute">
                      <ClockIcon className="h-4 w-4" />
                      {formatDateTime(submission.created_at, locale as "ml" | "en")}
                    </span>
                    <span className="btn-secondary min-h-11 text-xs">{t("view")}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
