import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LanguageToggle } from "./language-toggle";
import { BowlIcon, PlusIcon } from "./icons";

export async function SiteHeader() {
  const t = await getTranslations("app");
  const nav = await getTranslations("nav");

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#fffaf3]/95 backdrop-blur">
      <div className="container-page flex min-h-16 items-center gap-2">
        <Link href="/" className="flex min-w-0 items-center gap-2">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand-700 text-white shadow-sm">
            <BowlIcon className="h-6 w-6" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-bold tracking-tight text-stone-900 sm:text-base">
              {t("name")}
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-widest text-brand-700">
              {t("tagline")}
            </span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <LanguageToggle />
          <Link
            href="/submit"
            aria-label={nav("add")}
            className="btn-primary min-w-11 px-3 sm:px-4"
          >
            <PlusIcon className="h-5 w-5" />
            <span className="hidden sm:inline">{nav("add")}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
