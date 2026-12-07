import { getTranslations } from "next-intl/server";
import { BowlIcon } from "./icons";

export async function SiteFooter() {
  const t = await getTranslations("footer");

  return (
    <footer className="mt-16 border-t border-stone-200 bg-white/70">
      <div className="container-page py-10">
        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-700 text-white">
                <BowlIcon className="h-5 w-5" />
              </span>
              <h2 className="text-sm font-bold">{t("aboutTitle")}</h2>
            </div>
            <p className="mt-3 max-w-md text-sm leading-6 text-stone-600">{t("aboutBody")}</p>
          </div>
          <div>
            <h2 className="text-sm font-bold">{t("contactTitle")}</h2>
            <a
              href={`mailto:${t("contact")}`}
              className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-brand-800 underline decoration-brand-300 underline-offset-4"
            >
              {t("contact")}
            </a>
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
              {t("timings")}
            </p>
          </div>
        </div>
        <p className="mt-8 text-xs text-stone-500">{t("madeWith")}</p>
      </div>
    </footer>
  );
}
