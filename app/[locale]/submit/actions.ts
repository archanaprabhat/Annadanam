"use server";

import { createServerSupabase } from "@/lib/supabase/server";
import { submissionSchema } from "@/lib/validation";

export type SubmitState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; code: "auth" | "invalid" | "rate_limit" | "photo" | "unknown" };

const MAX_BYTES = 5 * 1024 * 1024;

export async function submitFormAction(formData: FormData): Promise<SubmitState> {
  const supabase = await createServerSupabase();
  if (!supabase) return { status: "error", code: "unknown" };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "error", code: "auth" };

  let parsed;
  try {
    parsed = submissionSchema.parse(JSON.parse(String(formData.get("submission") ?? "{}")));
  } catch {
    return { status: "error", code: "invalid" };
  }

  let photoPath: string | undefined;
  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    if (photo.size > MAX_BYTES || !photo.type.startsWith("image/")) {
      return { status: "error", code: "photo" };
    }
    const extension = photo.type === "image/png" ? "png" : photo.type === "image/webp" ? "webp" : "jpg";
    photoPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
    const bytes = await photo.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from("spot-photos")
      .upload(photoPath, bytes, {
        contentType: photo.type,
        upsert: false,
      });
    if (uploadError) return { status: "error", code: "unknown" };
  }

  let kind: "new_spot" | "edit_spot";
  let targetSpotId: string | null = null;
  let payload: Record<string, unknown>;

  if (parsed.kind === "new_spot") {
    kind = "new_spot";
    payload = {
      ...parsed.payload,
      photo_path: photoPath ?? parsed.payload.photo_path,
      review_note: parsed.review_note,
    };
  } else if (parsed.kind === "edit_spot") {
    kind = "edit_spot";
    targetSpotId = parsed.spot_id;
    payload = {
      spot_id: parsed.spot_id,
      changes: {
        ...parsed.changes,
        ...(photoPath ? { photo_path: photoPath } : {}),
      },
      ...(parsed.schedules ? { schedules: parsed.schedules } : {}),
      review_note: parsed.review_note,
    };
  } else {
    return { status: "error", code: "invalid" };
  }

  const { error } = await supabase.from("submissions").insert({
    kind,
    target_spot_id: targetSpotId,
    payload: payload as never,
    photo_path: photoPath ?? null,
    submitted_by: user.id,
  });

  if (error) {
    if (error.message.toLowerCase().includes("submission limit")) {
      return { status: "error", code: "rate_limit" };
    }
    console.error("submission insert failed", error.message);
    return { status: "error", code: "unknown" };
  }

  return { status: "success" };
}
