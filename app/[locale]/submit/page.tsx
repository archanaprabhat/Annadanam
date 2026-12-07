import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireUser } from "@/lib/auth";
import { getSpotDetail } from "@/lib/data";
import { SubmitForm } from "@/components/submit-form";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const dynamic = "force-dynamic";

export default async function SubmitPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ kind?: string; spot?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const requestPath = `/${locale}/submit${
    query.kind === "edit_spot" ? "?kind=edit_spot" : ""
  }${query.spot ? `${query.kind === "edit_spot" ? "&" : "?"}spot=${query.spot}` : ""}`;
  await requireUser(locale, requestPath);

  const t = await getTranslations("submit");
  const mode = query.kind === "edit_spot" ? "edit" : "new";
  const spot =
    mode === "edit" && query.spot
      ? await getSpotDetail(query.spot, locale as "ml" | "en")
      : null;

  return (
    <>
      <SiteHeader />
      <main className="container-page py-8">
        {mode === "edit" && !spot ? (
          <div className="card mx-auto max-w-lg p-6 text-center text-sm text-stone-600">
            {t("error")}
          </div>
        ) : (
          <SubmitForm mode={mode} spot={spot} />
        )}
      </main>
      <SiteFooter />
    </>
  );
}
