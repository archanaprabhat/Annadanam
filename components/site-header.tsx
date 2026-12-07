import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LanguageToggle } from "./language-toggle";
import { LeafIcon } from "./icons";

export async function SiteHeader({ overlay = false }: { overlay?: boolean } = {}) {
  const t = await getTranslations("app");
  const nav = await getTranslations("nav");

  return (
    <header
      className={
        overlay
          ? "absolute inset-x-0 top-0 z-40 bg-gradient-to-b from-paper/95 via-paper/50 to-transparent"
          : "relative z-40 bg-gradient-to-b from-paper/90 via-paper/45 to-transparent"
      }
    >
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Link
          href="/"
          className="group inline-flex min-w-0 items-center gap-2.5"
          aria-label={`${t("name")}, ${nav("home")}`}
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-leaf-600 text-white transition-colors duration-200 group-hover:bg-leaf-700">
            <LeafIcon className="h-4 w-4" />
          </span>
          <span className="truncate font-sans text-[19px] font-semibold tracking-[-0.03em] text-ink">
            {t("name")}
          </span>
        </Link>

        <div className="flex shrink-0 items-center">
          <LanguageToggle />
        </div>
      </div>
    </header>
  );
}
