import { describe, expect, it } from "vitest";
import {
  nearbyQuerySchema,
  scheduleRuleSchema,
  submissionSchema,
} from "@/lib/validation";

describe("submissionSchema", () => {
  it("accepts a minimal new place", () => {
    const parsed = submissionSchema.safeParse({
      kind: "new_spot",
      payload: { name_ml: "ഒരു ക്ഷേത്രം", type: "temple", district: "Kannur" },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.kind).toBe("new_spot");
    }
  });

  it("rejects a new place without a Malayalam name", () => {
    const parsed = submissionSchema.safeParse({
      kind: "new_spot",
      payload: { type: "temple", district: "Kannur" },
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts an edit with only changed fields", () => {
    const parsed = submissionSchema.safeParse({
      kind: "edit_spot",
      spot_id: "00000000-0000-4000-8000-000000000000",
      changes: { phone: "0497 1234567" },
      schedules: [{ kind: "daily", start_time: "12:00", end_time: "14:30" }],
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects a malformed coordinate", () => {
    const parsed = submissionSchema.safeParse({
      kind: "new_spot",
      payload: {
        name_ml: "ഒരു ക്ഷേത്രം",
        type: "temple",
        district: "Kannur",
        location: { lat: 120, lng: 75 },
      },
    });
    expect(parsed.success).toBe(false);
  });
});

describe("scheduleRuleSchema", () => {
  it("requires weekdays for a weekly rule", () => {
    const parsed = scheduleRuleSchema.safeParse({
      kind: "weekly",
      start_time: "12:00",
      end_time: "14:30",
    });
    expect(parsed.success).toBe(false);
  });

  it("keeps a valid nakshathra rule", () => {
    const parsed = scheduleRuleSchema.safeParse({
      kind: "nakshathra",
      nakshathra: "thiruvonam",
      start_time: "12:00",
      end_time: "14:30",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.time_is_approx).toBe(true);
      expect(parsed.data.meal).toBe("lunch");
    }
  });

  it("rejects an unknown star", () => {
    const parsed = scheduleRuleSchema.safeParse({
      kind: "nakshathra",
      nakshathra: "not-a-star",
      start_time: "12:00",
      end_time: "14:30",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("nearbyQuerySchema", () => {
  it("coerces numbers and defaults the radius", () => {
    const parsed = nearbyQuerySchema.safeParse({ lat: "11.87", lng: "75.37" });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.radius).toBe(25000);
  });

  it("only allows the three radius choices", () => {
    expect(
      nearbyQuerySchema.safeParse({ lat: 11.87, lng: 75.37, radius: 15000 }).success,
    ).toBe(false);
    expect(
      nearbyQuerySchema.safeParse({ lat: 11.87, lng: 75.37, radius: 50000 }).success,
    ).toBe(true);
  });
});
