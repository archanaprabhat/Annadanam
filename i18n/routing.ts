import { defineRouting } from "next-intl/routing";

// Malayalam is the default; every page also has an /en route.
export const routing = defineRouting({
  locales: ["ml", "en"],
  defaultLocale: "ml",
  localePrefix: "always",
  localeCookie: {
    name: "NEXT_LOCALE",
    maxAge: 60 * 60 * 24 * 365,
  },
});

export type AppLocale = (typeof routing.locales)[number];
