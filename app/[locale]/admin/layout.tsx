import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/lib/auth";
import { getPendingCount } from "@/lib/admin";
import { LanguageToggle } from "@/components/language-toggle";
import { LeafIcon } from "@/components/icons";
import { signOutAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user } = await requireAdmin();
  const pending = await getPendingCount();
  const t = await getTranslations("admin");
  const nav = await getTranslations("nav");

  return (
    <div className="min-h-dvh bg-paper">
      <header className="border-b border-line bg-white">
        <div className="container-page flex flex-wrap items-center gap-3 py-2.5">
          <Link href="/admin" className="flex min-h-11 items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-800 text-white">
              <LeafIcon className="h-4 w-4" />
            </span>
            <span className="font-sans text-[15px] font-semibold tracking-[-0.02em] text-ink">
              {t("title")}
            </span>
          </Link>

          <nav className="flex flex-wrap items-center gap-1 text-sm font-medium" aria-label={t("title")}>
            <Link
              href="/admin"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-mute hover:bg-brand-50 hover:text-brand-900"
            >
              {t("navQueue")}
              <span className="badge bg-brand-100 text-brand-900">
                {t("pendingCount", { count: pending })}
              </span>
            </Link>
            <Link
              href="/admin/spots"
              className="inline-flex min-h-11 items-center rounded-full px-3 text-mute hover:bg-brand-50 hover:text-brand-900"
            >
              {t("navSpots")}
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-full px-3 text-mute hover:bg-brand-50 hover:text-brand-900"
            >
              {nav("home")}
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden max-w-48 truncate text-xs text-mute sm:inline">
              {t("signedInAs", { email: user.email ?? user.id.slice(0, 8) })}
            </span>
            <LanguageToggle />
            <form action={signOutAction.bind(null, locale)}>
              <button type="submit" className="btn-secondary min-h-11 text-xs">
                {t("signOut")}
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="container-page py-6">{children}</main>
    </div>
  );
}
