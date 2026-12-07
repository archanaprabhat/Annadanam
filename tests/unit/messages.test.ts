import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Messages = { [key: string]: string | Messages };

function readLocale(locale: "ml" | "en"): Messages {
  return JSON.parse(
    readFileSync(join(process.cwd(), "messages", `${locale}.json`), "utf8"),
  ) as Messages;
}

function flatten(messages: Messages, prefix = ""): Map<string, string> {
  const flat = new Map<string, string>();
  for (const [key, value] of Object.entries(messages)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") flat.set(path, value);
    else for (const [child, text] of flatten(value, path)) flat.set(child, text);
  }
  return flat;
}

const en = flatten(readLocale("en"));
const ml = flatten(readLocale("ml"));

describe("translations", () => {
  it("has exactly the same keys in Malayalam and English", () => {
    const missingInMl = [...en.keys()].filter((key) => !ml.has(key));
    const missingInEn = [...ml.keys()].filter((key) => !en.has(key));
    expect(missingInMl).toEqual([]);
    expect(missingInEn).toEqual([]);
  });

  it("has no empty strings", () => {
    for (const [key, value] of en) expect(value.trim(), key).not.toBe("");
    for (const [key, value] of ml) expect(value.trim(), key).not.toBe("");
  });

  it("uses Malayalam script for every Malayalam value except language codes and emails", () => {
    const allowedLatin = new Set([
      "footer.contact",
      "nav.switchToMalayalam",
      "nav.switchToEnglish",
      "rule.exact",
      "rule.when",
      "rule.line",
      "footer.copyright",
    ]);
    for (const [key, value] of ml) {
      if (allowedLatin.has(key)) continue;
      // Props such as {count} and {district} stay inside the string.
      expect(/[\u0d00-\u0d7f]/.test(value), `${key}: ${value}`).toBe(true);
    }
  });

  it("uses ICU plural syntax consistently for counts", () => {
    const countKeys = [...en.keys()].filter((key) => en.get(key)?.includes("{count"));
    for (const key of countKeys) {
      expect(en.get(key), key).toContain("plural");
      expect(ml.get(key), key).toContain("plural");
    }
  });
});
