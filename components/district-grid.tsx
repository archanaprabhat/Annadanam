import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { DISTRICTS } from "@/lib/districts";

export async function DistrictGrid({ counts }: { counts: Record<string, number> }) {
  const t = await getTranslations("districts");

  return (
    <section className="container-page py-8">
      <div>
        <h2 className="section-title">{t("title")}</h2>
        <p className="section-subtitle">{t("subtitle")}</p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {DISTRICTS.map((district) => {
          const count = counts[district.name] ?? 0;
          return (
            <Link
              key={district.slug}
              href={`/district/${district.slug}`}
              className="group flex min-h-20 flex-col justify-between rounded-2xl border border-stone-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
            >
              <span className="text-sm font-bold leading-snug text-stone-900 group-hover:text-brand-800">
                {t(`names.${district.slug}`)}
              </span>
              <span className={count > 0 ? "text-xs font-medium text-brand-700" : "text-xs text-stone-500"}>
                {t("count", { count })}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
