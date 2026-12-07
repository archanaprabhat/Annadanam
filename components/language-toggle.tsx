"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * Minimal text switch, like the "Sign in" link in the reference header:
 * no box, no pill, active language underlined in leaf green.
 */
export function LanguageToggle() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("nav");
  const href = pathname;

  return (
    <div
      className="flex w-[112px] items-center justify-center text-[12.5px]"
      aria-label={t("language")}
    >
      <Link
        href={href}
        locale="ml"
        aria-current={locale === "ml" ? "true" : undefined}
        className={cn(
          "inline-flex min-h-11 min-w-0 flex-1 items-center justify-center px-1 transition-colors duration-150",
          locale === "ml"
            ? "font-medium text-ink underline decoration-brand-600 decoration-2 underline-offset-4"
            : "text-mute hover:text-ink",
        )}
      >
        {t("switchToMalayalam")}
      </Link>
      <span className="text-line" aria-hidden>
        /
      </span>
      <Link
        href={href}
        locale="en"
        aria-current={locale === "en" ? "true" : undefined}
        className={cn(
          "inline-flex min-h-11 min-w-0 flex-1 items-center justify-center px-1 transition-colors duration-150",
          locale === "en"
            ? "font-medium text-ink underline decoration-brand-600 decoration-2 underline-offset-4"
            : "text-mute hover:text-ink",
        )}
      >
        {t("switchToEnglish")}
      </Link>
    </div>
  );
}
