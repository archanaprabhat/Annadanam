import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { MapPinIcon, NavigationIcon, PlusIcon, ShareIcon } from "./icons";

export async function HowItWorks() {
  const t = await getTranslations("how");
  const steps = [
    { title: t("findTitle"), body: t("findBody"), icon: MapPinIcon },
    { title: t("goTitle"), body: t("goBody"), icon: NavigationIcon },
    { title: t("shareTitle"), body: t("shareBody"), icon: ShareIcon },
  ];

  return (
    <section className="border-y border-stone-200 bg-white/60">
      <div className="container-page py-8">
        <h2 className="section-title">{t("title")}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="rounded-2xl border border-stone-200 bg-white p-4">
                <div className="flex items-center gap-2">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-100 text-brand-800">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-bold text-stone-500">0{index + 1}</span>
                </div>
                <h3 className="mt-3 text-base font-bold">{step.title}</h3>
                <p className="mt-1 text-sm leading-6 text-stone-600">{step.body}</p>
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
  return (
    <section className="container-page py-8">
      <div className="overflow-hidden rounded-3xl bg-stone-900 p-6 text-white shadow-lg sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div>
          <h2 className="text-xl font-bold">{t("title")}</h2>
          <p className="mt-1 max-w-xl text-sm leading-6 text-stone-300">{t("body")}</p>
        </div>
        <Link href="/submit" className="btn-primary mt-4 bg-brand-700 hover:bg-brand-800 sm:mt-0">
          <PlusIcon className="h-5 w-5" />
          {t("button")}
        </Link>
      </div>
    </section>
  );
}
