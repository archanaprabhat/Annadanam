import "server-only";

import { createServerSupabase } from "./supabase/server";
import type {
  EventRow,
  ScheduleRow,
  SubmissionKind,
  SubmissionStatus,
  SpotType,
  Verification,
} from "./supabase/database.types";

export type AdminSubmission = {
  id: string;
  kind: SubmissionKind;
  target_spot_id: string | null;
  payload: Record<string, unknown>;
  photo_path: string | null;
  submitted_by: string;
  status: SubmissionStatus;
  reviewer_note: string | null;
  created_at: string;
  /** Filled for edit/event submissions so the queue can show the spot name. */
  target_name?: string | null;
};

export type AdminSpotRow = {
  id: string;
  slug: string;
  name_ml: string;
  name_en: string | null;
  type: SpotType;
  district: string;
  town: string | null;
  lat: number | null;
  lng: number | null;
  verification: Verification;
  is_active: boolean;
  location_source: string | null;
  photo_path: string | null;
  updated_at: string;
};

export type AdminSpotDetail = {
  id: string;
  slug: string;
  name_ml: string;
  name_en: string | null;
  name_en_is_auto: boolean;
  type: SpotType;
  district: string;
  town: string | null;
  lat: number | null;
  lng: number | null;
  location_source: string | null;
  address_ml: string | null;
  address_en: string | null;
  phone: string | null;
  description_ml: string | null;
  description_en: string | null;
  photo_path: string | null;
  verification: Verification;
  is_active: boolean;
  source_note: string | null;
  schedules: ScheduleRow[];
  events: EventRow[];
};

function asPayload(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export async function getSubmission(id: string): Promise<AdminSubmission | null> {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("submissions")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  const submission: AdminSubmission = { ...data, payload: asPayload(data.payload) };
  if (submission.target_spot_id) {
    const { data: spot } = await supabase
      .from("spots")
      .select("name_ml")
      .eq("id", submission.target_spot_id)
      .maybeSingle();
    submission.target_name = spot?.name_ml ?? null;
  }
  return submission;
}

export async function getPendingSubmissions(): Promise<AdminSubmission[]> {
  const supabase = await createServerSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("submissions")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) {
    console.error("pending submissions failed", error.message);
    return [];
  }
  const submissions: AdminSubmission[] = (data ?? []).map((row) => ({
    ...row,
    payload: asPayload(row.payload),
  }));
  const targetIds = [
    ...new Set(submissions.map((s) => s.target_spot_id).filter((id): id is string => Boolean(id))),
  ];
  if (targetIds.length > 0) {
    const { data: spots } = await supabase
      .from("spots")
      .select("id,name_ml")
      .in("id", targetIds);
    const names = new Map((spots ?? []).map((spot) => [spot.id, spot.name_ml]));
    for (const submission of submissions) {
      if (submission.target_spot_id) {
        submission.target_name = names.get(submission.target_spot_id) ?? null;
      }
    }
  }
  return submissions;
}

export async function getAdminSpots(filters: {
  search?: string;
  district?: string;
  verification?: string;
  pin?: string;
}): Promise<AdminSpotRow[]> {
  const supabase = await createServerSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("admin_spot_rows", {
    p_search: filters.search ?? null,
    p_district: filters.district ?? null,
    p_verification: filters.verification ?? null,
    p_pin: filters.pin ?? null,
  });
  if (error) {
    console.error("admin_spot_rows failed", error.message);
    return [];
  }
  return data ?? [];
}

export async function getAdminSpot(id: string): Promise<AdminSpotDetail | null> {
  const supabase = await createServerSupabase();
  if (!supabase) return null;

  const { data: spot, error } = await supabase
    .from("spots")
    .select(
      "id,slug,name_ml,name_en,name_en_is_auto,type,district,town,location_source,address_ml,address_en,phone,description_ml,description_en,photo_path,verification,is_active,source_note",
    )
    .eq("id", id)
    .maybeSingle();
  if (error || !spot) return null;

  const [locationResult, scheduleResult, eventResult] = await Promise.all([
    supabase.rpc("admin_spot_location", { p_spot_id: id }),
    supabase.from("schedules").select("*").eq("spot_id", id).order("start_time"),
    supabase.from("events").select("*").eq("spot_id", id).order("starts_at"),
  ]);

  const location = locationResult.data?.[0];
  return {
    ...spot,
    lat: location?.lat ?? null,
    lng: location?.lng ?? null,
    schedules: (scheduleResult.data ?? []) as ScheduleRow[],
    events: (eventResult.data ?? []) as EventRow[],
  };
}

export async function getPendingCount(): Promise<number> {
  const supabase = await createServerSupabase();
  if (!supabase) return 0;
  const { count } = await supabase
    .from("submissions")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  return count ?? 0;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

/** Best-effort label for the queue table; payload shapes differ by kind. */
export function submissionName(
  submission: Pick<AdminSubmission, "kind" | "payload" | "target_name">,
): string {
  const changes = asPayload(submission.payload.changes);
  const event = asPayload(submission.payload.event);
  if (submission.kind === "edit_spot") {
    return (
      submission.target_name ??
      text(changes.name_ml) ??
      text(changes.name_en) ??
      "—"
    );
  }
  if (submission.kind === "new_event") {
    return (
      text(event.title_ml) ??
      text(event.title_en) ??
      submission.target_name ??
      "—"
    );
  }
  return text(submission.payload.name_ml) ?? text(submission.payload.name_en) ?? "—";
}

export function submissionDistrict(
  submission: Pick<AdminSubmission, "kind" | "payload">,
): string | null {
  const changes = asPayload(submission.payload.changes);
  return text(changes.district) ?? text(submission.payload.district);
}
