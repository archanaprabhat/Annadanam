import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LanguageToggle } from "./language-toggle";
import { LeafIcon, PlusIcon } from "./icons";

export async function SiteHeader() {
  const t = await getTranslations("app");
  const nav = await getTranslations("nav");

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Link
          href="/"
          className="group inline-flex min-w-0 items-center gap-2.5"
          aria-label={`${t("name")}, ${nav("home")}`}
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-800 text-white transition-colors duration-200 group-hover:bg-brand-900">
            <LeafIcon className="h-4 w-4" />
          </span>
          <span className="truncate font-sans text-[19px] font-semibold tracking-[-0.03em] text-ink">
            {t("name")}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-4">
          <LanguageToggle />
          <Link
            href="/submit"
            aria-label={nav("add")}
            className="btn-primary min-h-11 px-3 sm:px-4"
          >
            <PlusIcon className="h-4 w-4" />
            <span className="hidden text-[12.5px] sm:inline">{nav("add")}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
