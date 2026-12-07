import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { DISTRICTS } from "@/lib/districts";
import { ArrowUpRightIcon, LeafIcon } from "./icons";

export async function DistrictGrid({ counts }: { counts: Record<string, number> }) {
  const t = await getTranslations("districts");
  const app = await getTranslations("app");

  return (
    <section id="districts" className="container-page scroll-mt-24 py-14 sm:py-20">
      <div className="mx-auto max-w-2xl text-center sm:mx-0 sm:text-left">
        <p className="section-kicker">
          <LeafIcon className="h-3.5 w-3.5 text-leaf-600" />
          {t("title")}
        </p>
        <h2 className="section-title mt-3">{t("title")}</h2>
        <p className="section-subtitle mx-auto sm:mx-0">{t("subtitle")}</p>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {DISTRICTS.map((district) => {
          const count = counts[district.name] ?? 0;
          return (
            <Link
              key={district.slug}
              href={`/district/${district.slug}`}
              className="group flex min-h-[104px] flex-col justify-between rounded-[12px] border border-line bg-white p-4 transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50/60 hover:shadow-soft"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold leading-snug text-ink group-hover:text-brand-800">
                  {t(`names.${district.slug}`)}
                </span>
                <ArrowUpRightIcon className="h-4 w-4 shrink-0 text-mute transition-[transform,color] duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-700" />
              </div>
              <span
                className={
                  count > 0
                    ? "inline-flex w-fit items-center rounded-full bg-brand-100 px-2.5 py-1 text-[11px] font-semibold text-brand-900"
                    : "inline-flex w-fit items-center rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-mute"
                }
              >
                {t("count", { count })}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
