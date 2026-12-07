/**
 * Generate the Malayalam calendar table for 2026-12-01..2027-12-31.
 *
 * Astronomy: Swiss Ephemeris (sweph), Lahiri ayanamsa, sidereal longitudes.
 * Day boundary: sunrise at Kochi, Kerala. Month days use the civil date of the
 * sidereal solar ingress (Sankramam). Values are approximate: the owner checks
 * about ten dates against a printed Kerala calendar and corrects the table.
 *
 * Outputs:
 *   supabase/seed/calendar/calendar_days.csv
 *   supabase/seed/calendar/calendar_days.sql
 *
 * Run: pnpm calendar
 * Upload (needs service-role env): pnpm calendar --upload
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as sweph from "sweph";
import { createClient } from "@supabase/supabase-js";

const C = sweph.constants;
sweph.set_sid_mode(C.SE_SIDM_LAHIRI, 0, 0);

const OUT_START = "2026-12-01";
const OUT_END = "2027-12-31";
const SCAN_START = "2026-06-01";
const SCAN_END = "2028-02-01";
const LAT = 9.9312;
const LNG = 76.2711;

const NAKSHATRAS = [
  "ashwathi",
  "bharani",
  "karthika",
  "rohini",
  "makayiram",
  "thiruvathira",
  "punartham",
  "pooyam",
  "aayilyam",
  "makam",
  "pooram",
  "uthram",
  "atham",
  "chithira",
  "chothi",
  "vishakam",
  "anizham",
  "thrikketta",
  "moolam",
  "pooradam",
  "uthradam",
  "thiruvonam",
  "avittam",
  "chathayam",
  "pooruruttathi",
  "uthrattathi",
  "revathi",
] as const;

// Sidereal zodiac sign -> Malayalam month number (1 Chingam .. 12 Karkidakam).
const SIGN_TO_ML_MONTH: Record<number, number> = {
  0: 9, // Medam
  1: 10, // Edavam
  2: 11, // Mithunam
  3: 12, // Karkidakam
  4: 1, // Chingam
  5: 2, // Kanni
  6: 3, // Thulam
  7: 4, // Vrischikam
  8: 5, // Dhanu
  9: 6, // Makaram
  10: 7, // Kumbham
  11: 8, // Meenam
};

type CalendarRow = {
  day: string;
  ml_year: number;
  ml_month: number;
  ml_day: number;
  nakshathra: string;
  tithi: number;
  paksha: "shukla" | "krishna";
  is_mandalakalam: boolean;
  is_navaratri: boolean;
};

function jdFromUtc(date: Date): number {
  return date.getTime() / 86_400_000 + 2_440_587.5;
}

function istDateFromJd(jd: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date((jd - 2_440_587.5) * 86_400_000));
}

function dateRange(start: string, end: string): string[] {
  const result: string[] = [];
  const current = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (current <= last) {
    result.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return result;
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

function norm(value: number): number {
  return ((value % 360) + 360) % 360;
}

function siderealLongitude(jd: number, body: number): number {
  const result = sweph.calc_ut(jd, body, C.SEFLG_SIDEREAL | C.SEFLG_MOSEPH);
  if (result.error) throw new Error(result.error);
  return norm(result.data[0] ?? 0);
}

function sunriseJd(day: string): number {
  const midnight = new Date(`${day}T00:00:00Z`);
  const result = sweph.rise_trans(
    jdFromUtc(midnight),
    C.SE_SUN,
    "",
    C.SEFLG_MOSEPH,
    C.SE_CALC_RISE,
    [LNG, LAT, 0],
    1013.25,
    25,
  );
  if (result.error || !Number.isFinite(result.data) || result.data <= 0) {
    // Rare fallback: 06:00 IST.
    return jdFromUtc(midnight) + 0.25;
  }
  return result.data;
}

/**
 * Find the exact sidereal solar ingress times. The Sun moves about 1 degree a
 * day, so a one-day bracket plus 40 bisection steps is comfortably accurate.
 */
function findIngresses(): { jd: number; sign: number }[] {
  const ingresses: { jd: number; sign: number }[] = [];
  let previousJd = jdFromUtc(new Date(`${SCAN_START}T00:00:00Z`));
  let previousSign = Math.floor(siderealLongitude(previousJd, C.SE_SUN) / 30);

  for (const day of dateRange(SCAN_START, SCAN_END)) {
    const jd = jdFromUtc(new Date(`${day}T00:00:00Z`));
    const sign = Math.floor(siderealLongitude(jd, C.SE_SUN) / 30);
    if (sign !== previousSign) {
      const target = sign * 30;
      let low = previousJd;
      let high = jd;
      for (let i = 0; i < 40; i += 1) {
        const mid = (low + high) / 2;
        const delta = ((siderealLongitude(mid, C.SE_SUN) - target + 540) % 360) - 180;
        if (delta < 0) low = mid;
        else high = mid;
      }
      ingresses.push({ jd: (low + high) / 2, sign });
    }
    previousJd = jd;
    previousSign = sign;
  }
  return ingresses;
}

function buildRows(): CalendarRow[] {
  const ingresses = findIngresses();
  const rows: CalendarRow[] = [];

  for (const day of dateRange(OUT_START, OUT_END)) {
    const jd = sunriseJd(day);
    const sun = siderealLongitude(jd, C.SE_SUN);
    const moon = siderealLongitude(jd, C.SE_MOON);

    const prior = [...ingresses]
      .filter((item) => istDateFromJd(item.jd) <= day)
      .sort((a, b) => a.jd - b.jd)
      .at(-1);
    if (!prior) throw new Error(`No solar ingress found before ${day}`);
    const ingressDate = istDateFromJd(prior.jd);
    // On Sankramam day the sunrise may still be in the previous sign. The
    // Malayalam date is day 1 of the incoming month, so use the ingress sign.
    const mlMonth = SIGN_TO_ML_MONTH[prior.sign];
    if (!mlMonth) throw new Error(`Unknown zodiac sign ${prior.sign}`);

    const gregorianYear = Number(day.slice(0, 4));
    const gregorianMonth = Number(day.slice(5, 7));
    // Kollavarsham starts at Chingam 1. Dhanu (5) in December is still in the
    // year that began that August; Makaram..Karkidakam are in the next Jan-Aug.
    const mlYear =
      mlMonth <= 4
        ? gregorianYear - 824
        : gregorianMonth === 12
          ? gregorianYear - 824
          : gregorianYear - 825;

    const diff = norm(moon - sun);
    const tithiIndex = Math.floor(diff / 12);
    const isShukla = tithiIndex < 15;
    const tithi = isShukla ? tithiIndex + 1 : tithiIndex - 14;
    const nakshathra = NAKSHATRAS[Math.floor(norm(moon) / (360 / 27))] ?? "revathi";

    const mlDay = daysBetween(ingressDate, day) + 1;
    // Dhanu 1 through Makaram 12 is the 41-day Mandala Kalam (approx.).
    const isMandalakalam = mlMonth === 5 || (mlMonth === 6 && mlDay <= 12);
    const isNavaratri =
      (gregorianMonth === 9 || gregorianMonth === 10) &&
      day >= "2027-09-20" &&
      day <= "2027-10-20" &&
      isShukla &&
      tithi >= 1 &&
      tithi <= 10;

    rows.push({
      day,
      ml_year: mlYear,
      ml_month: mlMonth,
      ml_day: mlDay,
      nakshathra,
      tithi,
      paksha: isShukla ? "shukla" : "krishna",
      is_mandalakalam: isMandalakalam,
      is_navaratri: isNavaratri,
    });
  }
  return rows;
}

function escapeCsv(value: string | number | boolean): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

async function upload(rows: CalendarRow[]): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to upload.");
  }
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  for (let i = 0; i < rows.length; i += 500) {
    const batch = rows.slice(i, i + 500);
    const { error } = await supabase.from("calendar_days").upsert(batch, { onConflict: "day" });
    if (error) throw error;
    console.log(`Uploaded ${Math.min(i + 500, rows.length)} / ${rows.length}`);
  }
}

async function main(): Promise<void> {
  const rows = buildRows();
  const outDir = join(process.cwd(), "supabase", "seed", "calendar");
  mkdirSync(outDir, { recursive: true });

  const header =
    "day,ml_year,ml_month,ml_day,nakshathra,tithi,paksha,is_mandalakalam,is_navaratri";
  const csv = [
    header,
    ...rows.map((row) =>
      [
        row.day,
        row.ml_year,
        row.ml_month,
        row.ml_day,
        row.nakshathra,
        row.tithi,
        row.paksha,
        row.is_mandalakalam,
        row.is_navaratri,
      ]
        .map(escapeCsv)
        .join(","),
    ),
  ].join("\n");
  writeFileSync(join(outDir, "calendar_days.csv"), `${csv}\n`);

  const values = rows
    .map(
      (row) =>
        `('${row.day}',${row.ml_year},${row.ml_month},${row.ml_day},'${row.nakshathra}',${row.tithi},'${row.paksha}',${row.is_mandalakalam},${row.is_navaratri})`,
    )
    .join(",\n");
  const sql = `-- Generated by pnpm calendar. Approximate; verify against a printed calendar.\ninsert into calendar_days (day, ml_year, ml_month, ml_day, nakshathra, tithi, paksha, is_mandalakalam, is_navaratri)\nvalues\n${values}\non conflict (day) do update set\n  ml_year = excluded.ml_year,\n  ml_month = excluded.ml_month,\n  ml_day = excluded.ml_day,\n  nakshathra = excluded.nakshathra,\n  tithi = excluded.tithi,\n  paksha = excluded.paksha,\n  is_mandalakalam = excluded.is_mandalakalam,\n  is_navaratri = excluded.is_navaratri;\n`;
  writeFileSync(join(outDir, "calendar_days.sql"), sql);

  console.log(`Generated ${rows.length} rows in ${outDir}`);
  console.log("Reference rows:");
  for (const day of ["2026-12-01", "2026-12-16", "2027-01-15", "2027-07-17", "2027-08-17"]) {
    const row = rows.find((item) => item.day === day);
    console.log(`  ${day}`, row);
  }

  if (process.argv.includes("--upload")) {
    await upload(rows);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
