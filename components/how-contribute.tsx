import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { whatsAppGroupUrl } from "@/lib/contact";
import {
  CompassIcon,
  LeafIcon,
  MailIcon,
  NavigationIcon,
  PlusIcon,
  ShareIcon,
  WhatsAppIcon,
} from "./icons";

export async function HowItWorks() {
  const t = await getTranslations("how");
  const footer = await getTranslations("footer");
  const steps = [
    { title: t("findTitle"), body: t("findBody"), icon: CompassIcon },
    { title: t("goTitle"), body: t("goBody"), icon: NavigationIcon },
    { title: t("shareTitle"), body: t("shareBody"), icon: ShareIcon },
  ];

  return (
    <section className="border-y border-line bg-surface">
      <div className="container-page py-14 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch">
          <div>
            <p className="section-kicker">
              <LeafIcon className="h-3.5 w-3.5 text-leaf-600" />
              {t("kicker")}
            </p>
            <h2 className="section-title mt-3">{t("title")}</h2>

            <ol className="mt-8 space-y-6">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <li key={step.title} className="flex gap-4">
                    <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-800">
                      <Icon className="h-5 w-5" />
                      <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-brand-600 font-mono text-[9px] font-medium text-white">
                        {index + 1}
                      </span>
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <h3 className="font-display text-2xl font-normal tracking-[-0.01em] text-ink">
                        {step.title}
                      </h3>
                      <p className="mt-1 max-w-[44ch] text-[13.5px] leading-[1.8] text-mute">
                        {step.body}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="relative min-h-[320px] overflow-hidden rounded-[14px] border border-line">
            <Image
              src="/img/temple-lamp-2400.webp"
              alt=""
              fill
              loading="eager"
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover object-[72%_52%]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-950/95 via-brand-950/25 to-transparent" />
            <p className="absolute inset-x-6 bottom-6 max-w-[22ch] font-display text-2xl leading-tight text-white">
              {footer("timings")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export async function ContributeCallout() {
  const t = await getTranslations("contribute");
  const group = whatsAppGroupUrl();

  return (
    <section id="community" className="container-page scroll-mt-24 py-14 sm:py-20">
      <div className="relative overflow-hidden rounded-[14px] p-8 text-white sm:p-10">
        <Image
          src="/img/banana-leaf-2400.webp"
          alt=""
          fill
          sizes="(min-width: 1024px) 1024px, 100vw"
          className="object-cover object-[68%_50%]"
        />
        <div className="absolute inset-0 bg-brand-950/88" />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/95 via-brand-950/80 to-brand-900/35" />
        <div className="relative grid gap-7 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-brand-300">
              <WhatsAppIcon className="h-4 w-4" />
              {t("kicker")}
            </p>
            <h2 className="mt-3 font-display text-[clamp(1.9rem,4vw,2.8rem)] font-normal leading-[1.05] tracking-[-0.02em]">
              {t("title")}
            </h2>
            <p className="mt-3 max-w-[46ch] text-[13.5px] leading-[1.8] text-brand-100/90">
              {t("body")}
            </p>
            <p className="mt-2 text-xs text-brand-200/80">{t("whatsappNote")}</p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
            {group ? (
              <a
                href={group}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-white w-full sm:w-auto"
              >
                <WhatsAppIcon className="h-4 w-4 text-brand-700" />
                {t("whatsappCta")}
              </a>
            ) : (
              <span className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-white/25 px-5 text-[13.5px] font-medium text-brand-100 sm:w-auto">
                <WhatsAppIcon className="h-4 w-4" />
                {t("whatsappSoon")}
              </span>
            )}
            <Link
              href="/submit"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 text-[12.5px] text-brand-200 transition-colors hover:text-white"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              {t("button")}
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-line bg-surface px-4 py-3 text-sm">
        <p className="text-mute">{t("correction")}</p>
        <a
          href="mailto:hello@annadanam.in?subject=Annadanam%20correction"
          className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand-700 transition-colors hover:text-ink"
        >
          <MailIcon className="h-4 w-4" />
          {t("correctionCta")}
        </a>
      </div>
    </section>
  );
}
