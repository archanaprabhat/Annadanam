import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  NavigationIcon,
  TempleIcon,
} from "@/components/icons";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Card tryouts",
  robots: { index: false, follow: false },
};

type Status = "open" | "later" | "upcoming" | "none";

type Sample = {
  slug: string;
  nameMl: string;
  nameEn: string;
  townMl: string;
  townEn: string;
  distance: string;
  status: Status;
  statusMl: string;
  statusEn: string;
  timeMl: string;
  timeEn: string;
};

const samples: Sample[] = [
  {
    slug: "cherukunnu-sree-annapoorneshwari-temple",
    nameMl: "ചെറുകുന്ന് ശ്രീ അന്നപൂർണേശ്വരി ക്ഷേത്രം",
    nameEn: "Cherukunnu Sree Annapoorneshwari Temple",
    townMl: "ചെറുകുന്ന്",
    townEn: "Cherukunnu",
    distance: "2.4 km",
    status: "open",
    statusMl: "ഇപ്പോൾ ഭക്ഷണം",
    statusEn: "Open now",
    timeMl: "ഉച്ചഭക്ഷണം 12:45–2:00",
    timeEn: "Lunch 12:45–2:00",
  },
  {
    slug: "kanjirangad-sree-vaidyanatha-temple",
    nameMl: "കാഞ്ഞിരങ്ങാട് ശ്രീ വൈദ്യനാഥ ക്ഷേത്രം",
    nameEn: "Kanjirangad Sree Vaidyanatha Temple",
    townMl: "കാഞ്ഞിരങ്ങാട്",
    townEn: "Kanjirangad",
    distance: "5.1 km",
    status: "later",
    statusMl: "ഉച്ചയ്ക്ക് 12:00",
    statusEn: "Lunch at 12:00",
    timeMl: "കഞ്ഞി 12:00–2:30",
    timeEn: "Kanji 12:00–2:30",
  },
  {
    slug: "meenkulam-sree-krishna-temple",
    nameMl: "മീൻകുളം ശ്രീ കൃഷ്ണ ക്ഷേത്രം",
    nameEn: "Meenkulam Sree Krishna Temple",
    townMl: "കടലായി",
    townEn: "Kadalayi",
    distance: "8.2 km",
    status: "none",
    statusMl: "സമയം രേഖപ്പെടുത്തിയിട്ടില്ല",
    statusEn: "No time listed",
    timeMl: "",
    timeEn: "",
  },
];

const statusStyles: Record<
  Status,
  { dot: string; text: string; badge: string; bar: string; tone: string }
> = {
  open: {
    dot: "bg-brand-600",
    text: "text-brand-800",
    badge: "bg-brand-100 text-brand-900",
    bar: "bg-brand-600",
    tone: "bg-brand-100 text-brand-700",
  },
  later: {
    dot: "bg-brand-500",
    text: "text-ink",
    badge: "bg-cream-200 text-ink",
    bar: "bg-cream-300",
    tone: "bg-cream-100 text-brand-700",
  },
  upcoming: {
    dot: "bg-mute",
    text: "text-mute",
    badge: "bg-white text-mute ring-1 ring-line",
    bar: "bg-line",
    tone: "bg-cream-100 text-mute",
  },
  none: {
    dot: "bg-line",
    text: "text-mute",
    badge: "bg-white text-mute ring-1 ring-line",
    bar: "bg-line",
    tone: "bg-cream-100 text-mute",
  },
};

function Thumb({ tone, className }: { tone: string; className?: string }) {
  return (
    <div className={cn("grid shrink-0 place-items-center rounded-[10px]", tone, className)}>
      <TempleIcon className="h-7 w-7" />
    </div>
  );
}

function SampleName({ sample, ml }: { sample: Sample; ml: boolean }) {
  return <>{ml ? sample.nameMl : sample.nameEn}</>;
}

function SampleTown({ sample, ml }: { sample: Sample; ml: boolean }) {
  return <>{ml ? sample.townMl : sample.townEn}</>;
}

export default async function TryoutsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ml = locale === "ml";
  const t = await getTranslations("spot");

  const meta = (sample: Sample) =>
    [ml ? sample.statusMl : sample.statusEn, sample.timeMl && (ml ? sample.timeMl : sample.timeEn)]
      .filter(Boolean)
      .join(" · ");

  return (
    <>
      <SiteHeader />
      <main className="container-page py-10 sm:py-14">
        <div className="max-w-2xl">
          <p className="section-kicker">
            <TempleIcon className="h-3.5 w-3.5 text-leaf-600" />
            Tryouts · not production
          </p>
          <h1 className="section-title mt-4">Ten ways to show a temple</h1>
          <p className="section-subtitle">
            Same three places, different information hierarchies. The image blocks are
            placeholders; real temple photos will replace them later. Pick the card that
            makes the next step obvious without making the list feel heavy.
          </p>
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-2 lg:gap-x-10">
          <Variant
            index="01"
            title="Quiet row"
            note="Name, area, status, distance. One arrow. The safest for older users."
            recommended
          >
            {samples.map((sample) => {
              const style = statusStyles[sample.status];
              return (
                <Link
                  key={sample.slug}
                  href={`/spot/${sample.slug}`}
                  className="group flex items-center gap-4 rounded-[14px] border border-line bg-surface px-4 py-4 transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
                      <span className={cn("text-[10.5px] font-semibold uppercase tracking-[0.08em]", style.text)}>
                        {ml ? sample.statusMl : sample.statusEn}
                      </span>
                    </div>
                    <h2 className="mt-1.5 truncate font-display text-[19px] leading-snug text-ink">
                      <SampleName sample={sample} ml={ml} />
                    </h2>
                    <p className="mt-0.5 text-xs text-mute">
                      <SampleTown sample={sample} ml={ml} /> · {sample.distance}
                    </p>
                  </div>
                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-mute transition-transform group-hover:translate-x-0.5 group-hover:text-brand-700" />
                </Link>
              );
            })}
          </Variant>

          <Variant
            index="02"
            title="Thumbnail row"
            note="A small visual helps recognition, but only if the photo is real. The arrow is explicit."
            recommended
          >
            {samples.map((sample) => {
              const style = statusStyles[sample.status];
              return (
                <Link
                  key={sample.slug}
                  href={`/spot/${sample.slug}`}
                  className="group flex items-center gap-4 rounded-[14px] border border-line bg-surface p-3.5 transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft"
                >
                  <Thumb tone={style.tone} className="h-16 w-16" />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-display text-[18px] leading-snug text-ink">
                      <SampleName sample={sample} ml={ml} />
                    </h2>
                    <p className="mt-0.5 text-xs text-mute">
                      <SampleTown sample={sample} ml={ml} /> · {sample.distance}
                    </p>
                    <p className={cn("mt-1 text-xs font-medium", style.text)}>{meta(sample)}</p>
                  </div>
                  <ArrowUpRightIcon className="h-4 w-4 shrink-0 text-mute transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-700" />
                </Link>
              );
            })}
          </Variant>

          <Variant
            index="03"
            title="Status first"
            note="Lead with the decision. Useful when the user is hungry now."
          >
            {samples.map((sample) => {
              const style = statusStyles[sample.status];
              return (
                <Link
                  key={sample.slug}
                  href={`/spot/${sample.slug}`}
                  className="group block rounded-[14px] border border-line bg-surface p-4 transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn("badge", style.badge)}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
                      {ml ? sample.statusMl : sample.statusEn}
                    </span>
                    <span className="text-xs text-mute">{sample.distance}</span>
                  </div>
                  <h2 className="mt-3 font-display text-xl leading-snug text-ink">
                    <SampleName sample={sample} ml={ml} />
                  </h2>
                  <p className="mt-1 text-xs text-mute">
                    <SampleTown sample={sample} ml={ml} />
                    {sample.timeMl ? ` · ${ml ? sample.timeMl : sample.timeEn}` : ""}
                  </p>
                </Link>
              );
            })}
          </Variant>

          <Variant
            index="04"
            title="Editorial list"
            note="More air, more typographic personality. Good for desktop; check mobile density."
          >
            {samples.map((sample) => {
              const style = statusStyles[sample.status];
              return (
                <Link
                  key={sample.slug}
                  href={`/spot/${sample.slug}`}
                  className="group block border-b border-line py-4 last:border-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn("text-[10.5px] font-semibold uppercase tracking-[0.1em]", style.text)}>
                      {ml ? sample.statusMl : sample.statusEn}
                    </span>
                    <span className="text-xs text-mute">{sample.distance}</span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl leading-tight text-ink transition-colors group-hover:text-brand-700">
                    <SampleName sample={sample} ml={ml} />
                  </h2>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="text-xs text-mute">
                      <SampleTown sample={sample} ml={ml} />
                      {sample.timeMl ? ` · ${ml ? sample.timeMl : sample.timeEn}` : ""}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-700">
                      {t("details")}
                      <ArrowRightIcon className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </Variant>

          <Variant
            index="05"
            title="Ticket edge"
            note="A colour edge gives each row a place without a heavy badge."
          >
            {samples.map((sample) => {
              const style = statusStyles[sample.status];
              return (
                <Link
                  key={sample.slug}
                  href={`/spot/${sample.slug}`}
                  className="group flex overflow-hidden rounded-[14px] border border-line bg-surface transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft"
                >
                  <span className={cn("w-1.5 shrink-0", style.bar)} />
                  <div className="min-w-0 flex-1 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn("text-[10.5px] font-semibold uppercase tracking-[0.08em]", style.text)}>
                        {ml ? sample.statusMl : sample.statusEn}
                      </span>
                      <span className="text-xs text-mute">{sample.distance}</span>
                    </div>
                    <h2 className="mt-1.5 font-display text-lg leading-snug text-ink">
                      <SampleName sample={sample} ml={ml} />
                    </h2>
                    <p className="mt-0.5 text-xs text-mute">
                      <SampleTown sample={sample} ml={ml} />
                      {sample.timeMl ? ` · ${ml ? sample.timeMl : sample.timeEn}` : ""}
                    </p>
                  </div>
                  <ArrowRightIcon className="mr-4 mt-4 h-4 w-4 shrink-0 text-mute transition-transform group-hover:translate-x-0.5" />
                </Link>
              );
            })}
          </Variant>

          <Variant
            index="06"
            title="Split media"
            note="Image left, information right. Strong recognition if you have real photos."
          >
            {samples.map((sample) => {
              const style = statusStyles[sample.status];
              return (
                <Link
                  key={sample.slug}
                  href={`/spot/${sample.slug}`}
                  className="group grid grid-cols-[96px_1fr] overflow-hidden rounded-[14px] border border-line bg-surface transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft"
                >
                  <Thumb tone={style.tone} className="m-3 h-[84px] w-[72px] rounded-[8px]" />
                  <div className="min-w-0 py-3 pr-4">
                    <p className={cn("text-[10.5px] font-semibold uppercase tracking-[0.08em]", style.text)}>
                      {ml ? sample.statusMl : sample.statusEn}
                    </p>
                    <h2 className="mt-1 line-clamp-2 font-display text-lg leading-snug text-ink">
                      <SampleName sample={sample} ml={ml} />
                    </h2>
                    <p className="mt-1 text-xs text-mute">
                      <SampleTown sample={sample} ml={ml} /> · {sample.distance}
                    </p>
                  </div>
                </Link>
              );
            })}
          </Variant>

          <Variant
            index="07"
            title="Compact utility"
            note="Two lines, no badge, no image. The most information-dense option."
            recommended
          >
            {samples.map((sample) => {
              const style = statusStyles[sample.status];
              return (
                <Link
                  key={sample.slug}
                  href={`/spot/${sample.slug}`}
                  className="group flex items-center justify-between gap-3 rounded-[12px] border border-line bg-surface px-4 py-3 transition-[border-color,background-color] hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <div className="min-w-0">
                    <h2 className="truncate text-[15px] font-semibold text-ink">
                      <SampleName sample={sample} ml={ml} />
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-mute">
                      <span className={style.text}>{ml ? sample.statusMl : sample.statusEn}</span>
                      {" · "}
                      {sample.distance}
                    </p>
                  </div>
                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-mute transition-transform group-hover:translate-x-0.5" />
                </Link>
              );
            })}
          </Variant>

          <Variant
            index="08"
            title="Action card"
            note="Two explicit actions instead of a whole-card link. More clarity, more height."
          >
            {samples.map((sample) => {
              const style = statusStyles[sample.status];
              const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${ml ? sample.nameMl : sample.nameEn}, ${ml ? sample.townMl : sample.townEn}, Kannur, Kerala`,
              )}`;
              return (
                <div key={sample.slug} className="rounded-[14px] border border-line bg-surface p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn("badge", style.badge)}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
                      {ml ? sample.statusMl : sample.statusEn}
                    </span>
                    <span className="text-xs text-mute">{sample.distance}</span>
                  </div>
                  <h2 className="mt-2 font-display text-lg leading-snug text-ink">
                    <SampleName sample={sample} ml={ml} />
                  </h2>
                  <p className="mt-0.5 text-xs text-mute">
                    <SampleTown sample={sample} ml={ml} />
                    {sample.timeMl ? ` · ${ml ? sample.timeMl : sample.timeEn}` : ""}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Link
                      href={`/spot/${sample.slug}`}
                      className="btn-primary min-h-10 flex-1 text-xs"
                    >
                      {t("details")}
                    </Link>
                    <a
                      href={directions}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary min-h-10 text-xs"
                    >
                      <NavigationIcon className="h-3.5 w-3.5" />
                      {t("directions")}
                    </a>
                  </div>
                </div>
              );
            })}
          </Variant>

          <Variant
            index="09"
            title="Image top"
            note="The most visual option. Only worth it when every temple has a good photo."
          >
            {samples.map((sample) => {
              const style = statusStyles[sample.status];
              return (
                <Link
                  key={sample.slug}
                  href={`/spot/${sample.slug}`}
                  className="group block overflow-hidden rounded-[14px] border border-line bg-surface transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft"
                >
                  <div className={cn("relative grid h-28 place-items-center", style.tone)}>
                    <TempleIcon className="h-10 w-10 opacity-50" />
                    <span className={cn("badge absolute left-3 top-3", style.badge)}>
                      {ml ? sample.statusMl : sample.statusEn}
                    </span>
                  </div>
                  <div className="p-4">
                    <h2 className="font-display text-lg leading-snug text-ink">
                      <SampleName sample={sample} ml={ml} />
                    </h2>
                    <p className="mt-0.5 text-xs text-mute">
                      <SampleTown sample={sample} ml={ml} /> · {sample.distance}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-brand-700">
                      {t("details")}
                      <ArrowRightIcon className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </Variant>

          <Variant
            index="10"
            title="Ultra minimal"
            note="One name, one distance, one arrow. Fastest to scan; loses timings."
          >
            {samples.map((sample) => {
              const style = statusStyles[sample.status];
              return (
                <Link
                  key={sample.slug}
                  href={`/spot/${sample.slug}`}
                  className="group flex items-center gap-3 border-b border-line py-3 last:border-0"
                >
                  <span className={cn("h-2 w-2 shrink-0 rounded-full", style.dot)} />
                  <h2 className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink">
                    <SampleName sample={sample} ml={ml} />
                  </h2>
                  <span className="shrink-0 text-xs text-mute">{sample.distance}</span>
                  <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-mute transition-transform group-hover:translate-x-0.5" />
                </Link>
              );
            })}
          </Variant>
        </div>

        <div className="mt-14 rounded-[14px] border border-line bg-cream-50 p-5 text-sm leading-6 text-mute">
          <p className="font-medium text-ink">What the card should not contain</p>
          <p className="mt-1">
            “Temple”, “Community list”, “Location approximate”, “Share location” repeated
            on every card, and both “Upcoming” and a full time range. Those belong on the
            detail page or in one prompt above the list.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function Variant({
  index,
  title,
  note,
  recommended = false,
  children,
}: {
  index: string;
  title: string;
  note: string;
  recommended?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-mono text-[10.5px] font-medium tracking-[0.12em] text-brand-600">
          {index}
        </span>
        <h2 className="font-display text-2xl font-normal tracking-[-0.01em] text-ink">
          {title}
        </h2>
        {recommended && (
          <span className="badge bg-brand-100 text-brand-900">Recommended</span>
        )}
      </div>
      <p className="mb-3 max-w-[48ch] text-[13px] leading-[1.7] text-mute">{note}</p>
      <div className="space-y-3">{children}</div>
    </section>
  );
}
