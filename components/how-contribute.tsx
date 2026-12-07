import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { whatsAppGroupUrl } from "@/lib/contact";
import {
  LeafIcon,
  MapPinIcon,
  NavigationIcon,
  PlusIcon,
  ShareIcon,
  WhatsAppIcon,
} from "./icons";

export async function HowItWorks() {
  const t = await getTranslations("how");
  const steps = [
    { title: t("findTitle"), body: t("findBody"), icon: MapPinIcon },
    { title: t("goTitle"), body: t("goBody"), icon: NavigationIcon },
    { title: t("shareTitle"), body: t("shareBody"), icon: ShareIcon },
  ];

  return (
    <section className="border-y border-line bg-white">
      <div className="container-page py-14 sm:py-20">
        <div className="max-w-2xl">
          <p className="section-kicker">
            <LeafIcon className="h-3.5 w-3.5" />
            {t("kicker")}
          </p>
          <h2 className="section-title mt-3">{t("title")}</h2>
        </div>

        <div className="card mt-8 grid divide-y divide-line overflow-hidden sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="p-6 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-100 text-brand-800">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[10.5px] font-medium tracking-[0.12em] text-brand-500">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-2xl font-normal tracking-[-0.01em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-2 text-[13.5px] leading-[1.8] text-mute">{step.body}</p>
              </div>
            );
          })}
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
      <div className="relative overflow-hidden rounded-[14px] bg-brand-900 p-8 text-white sm:p-10">
        <LeafIcon
          className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rotate-12 text-brand-700/40"
          strokeWidth={1}
        />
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
    </section>
  );
}
