import { describe, expect, it } from "vitest";
import { describeRule, scheduleRowToRule } from "@/lib/schedule";
import type { ScheduleRow } from "@/lib/supabase/database.types";
import { directionsUrl, localized, spotName } from "@/lib/utils";

const t = (key: string, values?: Record<string, string | number | Date>) => {
  if (!values) return key;
  return `${key}:${Object.values(values).join(",")}`;
};

function rule(overrides: Partial<ScheduleRow>): ScheduleRow {
  return {
    id: "00000000-0000-4000-8000-000000000000",
    spot_id: "00000000-0000-4000-8000-000000000001",
    kind: "daily",
    days_of_week: null,
    nth: null,
    day_of_month: null,
    ml_day: null,
    nakshathra: null,
    tithi: null,
    paksha: null,
    season: null,
    start_time: "12:00:00",
    end_time: "14:30:00",
    time_is_approx: true,
    meal: "lunch",
    note_ml: null,
    note_en: null,
    valid_from: null,
    valid_until: null,
    ...overrides,
  };
}

describe("describeRule", () => {
  it("writes a weekly rule in plain language", () => {
    const described = describeRule(
      rule({ kind: "weekly", days_of_week: [0, 5] }),
      "en",
      t,
    );
    expect(described.when).toContain("weekly");
    expect(described.when).toContain("days.0");
    expect(described.when).toContain("days.5");
    expect(described.time).toContain("approximate");
  });

  it("uses the special name for Krishna Paksha Amavasya", () => {
    const described = describeRule(
      rule({ kind: "tithi", tithi: 15, paksha: "krishna" }),
      "en",
      t,
    );
    expect(described.when).toContain("krishnaTithiNames.15");
  });

  it("adds the season and validity range", () => {
    const described = describeRule(
      rule({ season: "karkidakam", valid_from: "2026-12-01", valid_until: "2027-01-31" }),
      "en",
      t,
    );
    expect(described.line).toContain("season.karkidakam");
    expect(described.line).toContain("from");
    expect(described.line).toContain("until");
  });

  it("round-trips a stored row into the form shape", () => {
    const converted = scheduleRowToRule(
      rule({ start_time: "12:45:00", kind: "malayalam_date", ml_day: 1 }),
    );
    expect(converted.start_time).toBe("12:45");
    expect(converted.kind).toBe("malayalam_date");
    expect(converted.ml_day).toBe(1);
  });
});

describe("content fallbacks", () => {
  it("falls back to English when Malayalam is empty", () => {
    expect(localized("ml", "", "Temple")).toBe("Temple");
    expect(localized("en", "ക്ഷേത്രം", "")).toBe("ക്ഷേത്രം");
    expect(spotName("en", { name_ml: "ക്ഷേത്രം", name_en: null })).toBe("ക്ഷേത്രം");
  });
});

describe("directionsUrl", () => {
  it("uses coordinates for a real pin", () => {
    const url = directionsUrl(
      {
        name_ml: "ക്ഷേത്രം",
        name_en: "Temple",
        town: "Cherukunnu",
        district: "Kannur",
        lat: 11.9,
        lng: 75.3,
        location_source: "geocoded",
      },
      "en",
    );
    expect(url).toContain("destination=11.9,75.3");
  });

  it("searches by name when the pin is only a town centre", () => {
    const url = directionsUrl(
      {
        name_ml: "ക്ഷേത്രം",
        name_en: "Temple",
        town: "Cherukunnu",
        district: "Kannur",
        lat: 11.9,
        lng: 75.3,
        location_source: "town_centroid",
      },
      "en",
    );
    expect(url).toContain("search/?api=1");
    expect(decodeURIComponent(url)).toContain("Temple, Cherukunnu, Kannur");
  });
});
