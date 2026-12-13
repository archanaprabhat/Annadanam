import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { whatsAppGroupUrl } from "@/lib/contact";
import { LeafIcon, MailIcon, WhatsAppIcon } from "./icons";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const app = await getTranslations("app");
  const nav = await getTranslations("nav");
  const districts = await getTranslations("districts");
  const nearby = await getTranslations("nearby");
  const contribute = await getTranslations("contribute");
  const group = whatsAppGroupUrl();

  return (
    <footer className="relative mt-20 overflow-hidden border-t border-line bg-paper">
      <Image
        src="/img/paddy-footer-2400.webp"
        alt=""
        fill
        sizes="100vw"
        className="object-cover object-bottom opacity-100"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-paper/95 via-paper/55 to-transparent" />
      <div className="relative container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-8">
        <div>
          <Link href="/" className="inline-flex min-h-11 items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-leaf-600 text-white">
              <LeafIcon className="h-4 w-4" />
            </span>
            <span className="font-sans text-[19px] font-semibold tracking-[-0.03em] text-ink">
              {app("name")}
            </span>
          </Link>
          <p className="mt-4 max-w-[30ch] text-[13.5px] leading-[1.75] text-mute">
            {t("aboutBody")}
          </p>
          <span className="mt-5 inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-mute">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
            {t("status")}
          </span>
        </div>

        <div>
          <h2 className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-mute">
            {t("browseTitle")}
          </h2>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link href="/#districts" className="text-[13.5px] text-mute transition-colors hover:text-ink">
                {districts("title")}
              </Link>
            </li>
            <li>
              <Link href="/calendar" className="text-[13.5px] text-mute transition-colors hover:text-ink">
                {nav("calendar")}
              </Link>
            </li>
            <li>
              <Link href="/#week" className="text-[13.5px] text-mute transition-colors hover:text-ink">
                {t("browseWeek")}
              </Link>
            </li>
            <li>
              <Link href="/#nearby" className="text-[13.5px] text-mute transition-colors hover:text-ink">
                {nearby("openNow")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-mute">
            {t("contributeTitle")}
          </h2>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link href="/submit" className="text-[13.5px] text-mute transition-colors hover:text-ink">
                {nav("add")}
              </Link>
            </li>
            <li>
              {group ? (
                <a
                  href={group}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[13.5px] text-brand-700 transition-colors hover:text-ink"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                  {t("joinWhatsapp")}
                </a>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[13.5px] text-mute/70">
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                  {contribute("whatsappSoon")}
                </span>
              )}
            </li>
          </ul>
        </div>

        <div>
          <h2 className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-mute">
            {t("contactTitle")}
          </h2>
          <ul className="mt-4 space-y-2.5">
            <li>
              <a
                href={`mailto:${t("contact")}`}
                className="inline-flex items-center gap-1.5 text-[13.5px] text-mute transition-colors hover:text-ink"
              >
                <MailIcon className="h-3.5 w-3.5" />
                {t("contact")}
              </a>
            </li>
          </ul>
          <p className="mt-5 max-w-[26ch] text-xs leading-5 text-mute">{t("timings")}</p>
        </div>
      </div>

      <div className="relative container-page">
        <div className="wordmark-mask h-[clamp(58px,13vw,200px)] overflow-hidden text-center" aria-hidden="true">
          <span className="inline-block whitespace-nowrap font-display text-[clamp(46px,13vw,190px)] leading-[0.9] tracking-[-0.05em] text-ink">
            {app("name")}
          </span>
        </div>
      </div>

      <div className="relative border-t border-line">
        <div className="container-page flex flex-wrap items-center justify-between gap-2 py-5 text-xs text-mute">
          <span>{t("copyright", { year: new Date().getFullYear(), name: app("name") })}</span>
          <span className="max-w-[52ch] text-right">{t("note")}</span>
        </div>
      </div>
    </footer>
  );
}
