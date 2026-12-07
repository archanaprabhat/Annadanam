import { z } from "zod";
import { DISTRICTS } from "./districts";
import type { MealType, RuleKind, SeasonKind, SpotType } from "./supabase/database.types";

export const SPOT_TYPES = [
  "temple",
  "church",
  "mosque",
  "gurudwara",
  "ashram",
  "ngo",
  "community_kitchen",
  "other",
] as const satisfies readonly SpotType[];

export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack", "kanji", "other"] as const satisfies readonly MealType[];

export const RULE_KINDS = [
  "daily",
  "weekly",
  "monthly_date",
  "monthly_nth_weekday",
  "malayalam_date",
  "nakshathra",
  "tithi",
] as const satisfies readonly RuleKind[];

export const SEASONS = ["karkidakam", "mandalakalam", "navaratri"] as const satisfies readonly SeasonKind[];

export const NAKSHATHRAS = [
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

const emptyToUndefined = (value: unknown) => (value === "" || value === null ? undefined : value);

const optionalNumber = (min: number, max: number) =>
  z.preprocess(emptyToUndefined, z.coerce.number().int().min(min).max(max).optional());

const timeSchema = z
  .string()
  .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Use HH:MM")
  .transform((value) => value.slice(0, 5));

const optionalDate = z.preprocess(emptyToUndefined, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional());

export const scheduleRuleSchema = z
  .object({
    kind: z.enum(RULE_KINDS),
    days_of_week: z.array(z.coerce.number().int().min(0).max(6)).max(7).optional().default([]),
    nth: optionalNumber(-1, 5),
    day_of_month: optionalNumber(1, 31),
    ml_day: optionalNumber(1, 32),
    nakshathra: z.enum(NAKSHATHRAS).optional(),
    tithi: optionalNumber(1, 15),
    paksha: z.enum(["shukla", "krishna"]).optional(),
    season: z.enum(SEASONS).optional(),
    start_time: timeSchema,
    end_time: timeSchema,
    time_is_approx: z.boolean().default(true),
    meal: z.enum(MEAL_TYPES).default("lunch"),
    note_ml: z.string().max(500).optional(),
    note_en: z.string().max(500).optional(),
    valid_from: optionalDate,
    valid_until: optionalDate,
  })
  .superRefine((rule, ctx) => {
    if (rule.kind === "weekly" && (rule.days_of_week?.length ?? 0) === 0) {
      ctx.addIssue({ code: "custom", path: ["days_of_week"], message: "Choose at least one weekday." });
    }
    if (rule.kind === "monthly_nth_weekday") {
      if (!rule.nth) ctx.addIssue({ code: "custom", path: ["nth"], message: "Choose which weekday." });
      if ((rule.days_of_week?.length ?? 0) === 0) {
        ctx.addIssue({ code: "custom", path: ["days_of_week"], message: "Choose a weekday." });
      }
    }
    if (rule.kind === "monthly_date" && !rule.day_of_month) {
      ctx.addIssue({ code: "custom", path: ["day_of_month"], message: "Enter a day of the month." });
    }
    if (rule.kind === "malayalam_date" && !rule.ml_day) {
      ctx.addIssue({ code: "custom", path: ["ml_day"], message: "Enter a Malayalam month day." });
    }
    if (rule.kind === "nakshathra" && !rule.nakshathra) {
      ctx.addIssue({ code: "custom", path: ["nakshathra"], message: "Choose a star." });
    }
    if (rule.kind === "tithi" && !rule.tithi) {
      ctx.addIssue({ code: "custom", path: ["tithi"], message: "Enter a tithi." });
    }
  });

export type ScheduleRuleInput = z.infer<typeof scheduleRuleSchema>;

const locationSchema = z
  .object({
    lat: z.coerce.number().min(-90).max(90),
    lng: z.coerce.number().min(-180).max(180),
  })
  .nullable()
  .optional();

export const spotBaseSchema = z.object({
  name_ml: z.string().trim().min(1).max(200),
  name_en: z.string().trim().max(200).optional(),
  type: z.enum(SPOT_TYPES),
  district: z.enum(DISTRICTS.map((district) => district.name) as [string, ...string[]]),
  town: z.string().trim().max(120).optional(),
  location: locationSchema,
  address_ml: z.string().trim().max(500).optional(),
  address_en: z.string().trim().max(500).optional(),
  phone: z.string().trim().max(30).optional(),
  description_ml: z.string().trim().max(2000).optional(),
  description_en: z.string().trim().max(2000).optional(),
  photo_path: z.string().trim().max(500).optional(),
  source_note: z.string().trim().max(500).optional(),
});

export type SpotBaseInput = z.infer<typeof spotBaseSchema>;

export const newSpotPayloadSchema = spotBaseSchema.extend({
  name_en_is_auto: z.boolean().default(false),
  location_source: z.enum(["geocoded", "town_centroid", "owner_pinned", "submitted"]).default("submitted"),
  schedules: z.array(scheduleRuleSchema).max(12).default([]),
  events: z.array(z.record(z.string(), z.unknown())).max(12).optional(),
});

export const eventPayloadSchema = z.object({
  title_ml: z.string().trim().max(200).optional(),
  title_en: z.string().trim().max(200).optional(),
  starts_at: z.string().min(1),
  ends_at: z.string().min(1),
  daily_start: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).optional(),
  daily_end: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).optional(),
  meal: z.enum(MEAL_TYPES).default("lunch"),
  is_closure: z.boolean().default(false),
  note_ml: z.string().max(500).optional(),
  note_en: z.string().max(500).optional(),
});

export const submissionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("new_spot"),
    payload: newSpotPayloadSchema,
    review_note: z.string().trim().max(1000).optional(),
  }),
  z.object({
    kind: z.literal("edit_spot"),
    spot_id: z.string().uuid(),
    changes: spotBaseSchema.partial().extend({
      name_ml: z.string().trim().min(1).max(200).optional(),
    }),
    schedules: z.array(scheduleRuleSchema).max(12).optional(),
    review_note: z.string().trim().max(1000).optional(),
  }),
  z.object({
    kind: z.literal("new_event"),
    spot_id: z.string().uuid(),
    event: eventPayloadSchema,
    review_note: z.string().trim().max(1000).optional(),
  }),
]);

export type SubmissionInput = z.infer<typeof submissionSchema>;

export const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().int().refine((value) => [10_000, 25_000, 50_000].includes(value)).default(25_000),
});

export const adminSpotChangesSchema = spotBaseSchema.partial();
