import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "csv-parse/sync";
import { describe, expect, it } from "vitest";

type CalendarRow = {
  day: string;
  ml_year: string;
  ml_month: string;
  ml_day: string;
  nakshathra: string;
  tithi: string;
  paksha: string;
  is_mandalakalam: string;
  is_navaratri: string;
};

const rows = parse(
  readFileSync(join(process.cwd(), "supabase/seed/calendar/calendar_days.csv"), "utf8"),
  { columns: true, skip_empty_lines: true },
) as CalendarRow[];

const byDay = new Map(rows.map((row) => [row.day, row]));

describe("generated Malayalam calendar", () => {
  it("covers every date from 2026-12-01 to 2027-12-31", () => {
    expect(rows).toHaveLength(396);
    expect(rows[0]?.day).toBe("2026-12-01");
    expect(rows[rows.length - 1]?.day).toBe("2027-12-31");
  });

  it("starts Dhanu on 2026-12-16", () => {
    const row = byDay.get("2026-12-16");
    expect(row?.ml_month).toBe("5");
    expect(row?.ml_day).toBe("1");
  });

  it("starts Chingam on 2027-08-17", () => {
    const row = byDay.get("2027-08-17");
    expect(row?.ml_month).toBe("1");
    expect(row?.ml_day).toBe("1");
  });

  it("starts Karkidakam on 2027-07-17", () => {
    const row = byDay.get("2027-07-17");
    expect(row?.ml_month).toBe("12");
    expect(row?.ml_day).toBe("1");
  });

  it("moves the Malayalam day forward one at a time", () => {
    for (let index = 1; index < rows.length; index += 1) {
      const previous = Number(rows[index - 1]?.ml_day);
      const current = Number(rows[index]?.ml_day);
      const sameMonth = rows[index - 1]?.ml_month === rows[index]?.ml_month;
      if (sameMonth) expect(current).toBe(previous + 1);
      else expect(current).toBe(1);
    }
  });

  it("only uses known stars and tithi values", () => {
    const stars = new Set([
      "ashwathi", "bharani", "karthika", "rohini", "makayiram", "thiruvathira",
      "punartham", "pooyam", "aayilyam", "makam", "pooram", "uthram", "atham",
      "chithira", "chothi", "vishakam", "anizham", "thrikketta", "moolam",
      "pooradam", "uthradam", "thiruvonam", "avittam", "chathayam",
      "pooruruttathi", "uthrattathi", "revathi",
    ]);
    for (const row of rows) {
      expect(stars.has(row.nakshathra)).toBe(true);
      expect(Number(row.tithi)).toBeGreaterThanOrEqual(1);
      expect(Number(row.tithi)).toBeLessThanOrEqual(15);
      expect(["shukla", "krishna"]).toContain(row.paksha);
    }
  });
});
