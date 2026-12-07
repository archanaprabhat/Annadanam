"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export function LanguageToggle() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("nav");
  const href = pathname;

  return (
    <div
      className="inline-flex items-center rounded-full border border-stone-300 bg-white p-1 text-xs font-bold"
      aria-label={t("language")}
    >
      <Link
        href={href}
        locale="ml"
        aria-current={locale === "ml" ? "true" : undefined}
        className={cn(
          "grid min-h-11 min-w-11 place-items-center rounded-full px-2 transition",
          locale === "ml" ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100",
        )}
      >
        {t("switchToMalayalam")}
      </Link>
      <Link
        href={href}
        locale="en"
        aria-current={locale === "en" ? "true" : undefined}
        className={cn(
          "grid min-h-11 min-w-11 place-items-center rounded-full px-2 transition",
          locale === "en" ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100",
        )}
      >
        {t("switchToEnglish")}
      </Link>
    </div>
  );
}
