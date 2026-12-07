"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";
import {
  SPOT_TYPES,
  eventPayloadSchema,
  scheduleRuleSchema,
  type ScheduleRuleInput,
} from "@/lib/validation";
import { DISTRICTS } from "@/lib/districts";

export type ActionResult = { ok: true } | { ok: false; error: string };

const spotUpdateSchema = z.object({
  name_ml: z.string().trim().min(1).max(200),
  name_en: z.string().trim().max(200),
  name_en_is_auto: z.boolean().default(false),
  type: z.enum(SPOT_TYPES),
  district: z.enum(DISTRICTS.map((d) => d.name) as [string, ...string[]]),
  town: z.string().trim().max(120),
  address_ml: z.string().trim().max(500),
  address_en: z.string().trim().max(500),
  phone: z.string().trim().max(30),
  description_ml: z.string().trim().max(2000),
  description_en: z.string().trim().max(2000),
  verification: z.enum(["community_list", "verified"]),
  is_active: z.boolean(),
  schedules: z.array(scheduleRuleSchema).max(20),
  events: z
    .array(
      eventPayloadSchema.extend({
        id: z.string().uuid().optional(),
      }),
    )
    .max(30),
});

export type AdminSpotInput = z.input<typeof spotUpdateSchema>;

function fail(error: string): ActionResult {
  return { ok: false, error };
}

export async function approveSubmissionAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createServerSupabase();
  if (!supabase) return fail("not-configured");
  const { error } = await supabase.rpc("approve_submission", { submission_id: id });
  if (error) return fail(error.message);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function rejectSubmissionAction(id: string, note: string): Promise<ActionResult> {
  await requireAdmin();
  if (!note.trim()) return fail("note-required");
  const supabase = await createServerSupabase();
  if (!supabase) return fail("not-configured");
  const { error } = await supabase.rpc("reject_submission", {
    submission_id: id,
    note: note.trim(),
  });
  if (error) return fail(error.message);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveSubmissionPayloadAction(
  id: string,
  payloadJson: string,
): Promise<ActionResult> {
  await requireAdmin();
  let parsed: unknown;
  try {
    parsed = JSON.parse(payloadJson);
  } catch {
    return fail("invalid-json");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return fail("invalid-json");
  }
  const supabase = await createServerSupabase();
  if (!supabase) return fail("not-configured");
  const { error } = await supabase
    .from("submissions")
    .update({ payload: parsed as Json })
    .eq("id", id)
    .eq("status", "pending");
  if (error) return fail(error.message);
  return { ok: true };
}

function scheduleRows(spotId: string, rules: ScheduleRuleInput[]) {
  return rules.map((rule) => ({
    spot_id: spotId,
    kind: rule.kind,
    days_of_week: rule.days_of_week && rule.days_of_week.length > 0 ? rule.days_of_week : null,
    nth: rule.nth ?? null,
    day_of_month: rule.day_of_month ?? null,
    ml_day: rule.ml_day ?? null,
    nakshathra: rule.nakshathra ?? null,
    tithi: rule.tithi ?? null,
    paksha: rule.paksha ?? null,
    season: rule.season ?? null,
    start_time: rule.start_time.length === 5 ? `${rule.start_time}:00` : rule.start_time,
    end_time: rule.end_time.length === 5 ? `${rule.end_time}:00` : rule.end_time,
    time_is_approx: rule.time_is_approx,
    meal: rule.meal,
    note_ml: rule.note_ml || null,
    note_en: rule.note_en || null,
    valid_from: rule.valid_from ?? null,
    valid_until: rule.valid_until ?? null,
  }));
}

export async function saveSpotAction(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  await requireAdmin();
  const parsed = spotUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "invalid");
  }
  const supabase = await createServerSupabase();
  if (!supabase) return fail("not-configured");
  const data = parsed.data;

  const { error } = await supabase
    .from("spots")
    .update({
      name_ml: data.name_ml,
      name_en: data.name_en || null,
      name_en_is_auto: data.name_en_is_auto,
      type: data.type,
      district: data.district,
      town: data.town || null,
      address_ml: data.address_ml || null,
      address_en: data.address_en || null,
      phone: data.phone || null,
      description_ml: data.description_ml || null,
      description_en: data.description_en || null,
      verification: data.verification,
      verified_at: data.verification === "verified" ? new Date().toISOString() : null,
      is_active: data.is_active,
    })
    .eq("id", id);
  if (error) return fail(error.message);

  // Recurring rules are replaced wholesale; the editor always sends the full list.
  const { error: deleteError } = await supabase
    .from("schedules")
    .delete()
    .eq("spot_id", id);
  if (deleteError) return fail(deleteError.message);
  if (data.schedules.length > 0) {
    const { error: insertError } = await supabase
      .from("schedules")
      .insert(scheduleRows(id, data.schedules));
    if (insertError) return fail(insertError.message);
  }

  // Events: delete removed ids, upsert the rest. Existing ids are kept so links
  // and history stay stable; new rows are inserted without an id.
  const { data: existing } = await supabase.from("events").select("id").eq("spot_id", id);
  const keep = new Set(data.events.map((event) => event.id).filter(Boolean));
  const removeIds = (existing ?? []).map((row) => row.id).filter((eventId) => !keep.has(eventId));
  if (removeIds.length > 0) {
    const { error: removeError } = await supabase.from("events").delete().in("id", removeIds);
    if (removeError) return fail(removeError.message);
  }
  for (const event of data.events) {
    const row = {
      spot_id: id,
      title_ml: event.title_ml || null,
      title_en: event.title_en || null,
      starts_at: event.starts_at,
      ends_at: event.ends_at,
      daily_start: event.daily_start || null,
      daily_end: event.daily_end || null,
      meal: event.meal,
      is_closure: event.is_closure,
      note_ml: event.note_ml || null,
      note_en: event.note_en || null,
    };
    if (event.id) {
      const { error: updateError } = await supabase
        .from("events")
        .update(row)
        .eq("id", event.id);
      if (updateError) return fail(updateError.message);
    } else {
      const { error: insertError } = await supabase.from("events").insert(row);
      if (insertError) return fail(insertError.message);
    }
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setSpotLocationAction(
  id: string,
  lat: number,
  lng: number,
): Promise<ActionResult> {
  await requireAdmin();
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return fail("invalid");
  const supabase = await createServerSupabase();
  if (!supabase) return fail("not-configured");
  const { error } = await supabase.rpc("set_spot_location", {
    p_spot_id: id,
    p_lat: lat,
    p_lng: lng,
  });
  if (error) return fail(error.message);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setSpotActiveAction(id: string, isActive: boolean): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createServerSupabase();
  if (!supabase) return fail("not-configured");
  const { error } = await supabase.from("spots").update({ is_active: isActive }).eq("id", id);
  if (error) return fail(error.message);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function signOutAction(locale: string) {
  const supabase = await createServerSupabase();
  if (supabase) await supabase.auth.signOut();
  redirect(`/${locale}`);
}
