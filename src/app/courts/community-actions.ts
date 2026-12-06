"use server";

import { refresh } from "next/cache";
import { COURT_PHOTO_BUCKET } from "@/lib/court-content";
import { stripImageMetadata } from "@/lib/image-metadata";
import { requireUserId } from "@/lib/players";
import {
  LIMITS,
  PHOTO_MAX_BYTES,
  PHOTO_MAX_SIDE,
  REPORT_REASONS,
  TAG_GROUPS,
} from "@/lib/review-options";
import { supabaseForRequest } from "@/lib/supabase-server";

export interface ActionResult {
  ok?: boolean;
  error?: string;
}

function text(formData: FormData, key: string, max: number): string | null {
  const v = String(formData.get(key) ?? "").trim().replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n");
  return v ? v.slice(0, max) : null;
}

function facilityId(formData: FormData): number | null {
  const id = Number(formData.get("facility_id"));
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function backTo(formData: FormData): string {
  const slug = String(formData.get("slug") ?? "").replace(/[^a-z0-9-]/gi, "");
  return `/courts/${slug}`;
}

/** Tags from the form, at most one per "pick one" group. */
function readTags(formData: FormData): string[] {
  const picked = new Set(formData.getAll("tags").map(String));
  const out: string[] = [];
  for (const g of TAG_GROUPS) {
    const inGroup = Object.keys(g.tags).filter((t) => picked.has(t));
    out.push(...(g.pick === "one" ? inGroup.slice(0, 1) : inGroup));
  }
  return out;
}

const LINK = /(https?:\/\/|www\.)/i;

function friendly(message: string, fallback: string): string {
  // Limit messages from the database triggers are written for players.
  if (/tomorrow|up to 10 photos|your own post/.test(message)) return message;
  return fallback;
}

/** Write or update your review of a court (one per court). */
export async function saveReview(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireUserId(backTo(formData));
  const id = facilityId(formData);
  const rating = Number(formData.get("rating"));
  const body = text(formData, "body", LIMITS.body);
  if (!id) return { error: "That court wasn't found." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Pick a rating from 1 to 5 stars." };
  if (body && LINK.test(body)) return { error: "Reviews can't include links." };
  const tags = readTags(formData);

  const supabase = await supabaseForRequest();
  // Update your review if you have one; otherwise add it.
  const { data: updated, error: updateError } = await supabase
    .from("court_reviews")
    .update({ rating, body, tags })
    .eq("facility_id", id)
    .select("id");
  if (updateError) {
    console.error("Updating review failed:", updateError.message);
    return { error: "Saving didn't work. Please try again." };
  }
  if (!updated?.length) {
    const { error } = await supabase.from("court_reviews").insert({ facility_id: id, rating, body, tags });
    if (error) {
      console.error("Saving review failed:", error.message);
      return { error: friendly(error.message, "Saving didn't work. Please try again.") };
    }
  }
  refresh();
  return { ok: true };
}

export async function deleteReview(formData: FormData) {
  await requireUserId(backTo(formData));
  const id = Number(formData.get("review_id"));
  if (!Number.isSafeInteger(id)) return;
  const supabase = await supabaseForRequest();
  // Row level security only lets you delete your own.
  await supabase.from("court_reviews").delete().eq("id", id);
  refresh();
}

/**
 * Add a photo of a court. The browser has already resized it; here we check
 * it's really a JPEG or WebP and strip any metadata (like GPS) that's left.
 * New photos wait for a reviewer before others can see them.
 */
export async function uploadCourtPhoto(formData: FormData): Promise<ActionResult> {
  await requireUserId(backTo(formData));
  const id = facilityId(formData);
  if (!id) return { error: "That court wasn't found." };
  const file = formData.get("photo");
  if (!(file instanceof Blob) || file.size === 0) return { error: "That photo didn't work. Try a JPG or PNG." };
  if (file.size > PHOTO_MAX_BYTES) return { error: "That photo is too big. Try a smaller one." };
  const caption = text(formData, "caption", LIMITS.caption);
  if (caption && LINK.test(caption)) return { error: "Captions can't include links." };
  const side = (k: string) => {
    const n = Number(formData.get(k));
    return Number.isInteger(n) && n > 0 && n <= PHOTO_MAX_SIDE ? n : null;
  };

  let clean: ReturnType<typeof stripImageMetadata>;
  try {
    clean = stripImageMetadata(new Uint8Array(await file.arrayBuffer()));
  } catch {
    return { error: "That photo didn't work. Try a JPG or PNG." };
  }

  const ext = clean.type === "image/webp" ? "webp" : "jpg";
  const path = `${id}/${crypto.randomUUID()}.${ext}`;
  const supabase = await supabaseForRequest();
  // The row comes first: storage only accepts a file for a photo row you own.
  const { data: row, error } = await supabase
    .from("court_photos")
    .insert({ facility_id: id, path, caption, width: side("width"), height: side("height") })
    .select("id")
    .single();
  if (error || !row) {
    console.error("Saving court photo failed:", error?.message);
    return { error: friendly(error?.message ?? "", "Saving didn't work. Please try again.") };
  }
  const { error: uploadError } = await supabase.storage
    .from(COURT_PHOTO_BUCKET)
    .upload(path, clean.bytes, { contentType: clean.type, upsert: false, cacheControl: "31536000" });
  if (uploadError) {
    console.error("Court photo upload failed:", uploadError.message);
    await supabase.from("court_photos").delete().eq("id", row.id);
    return { error: "Uploading didn't work. Please try again." };
  }
  refresh();
  return { ok: true };
}

export async function deleteCourtPhoto(formData: FormData) {
  await requireUserId(backTo(formData));
  const id = Number(formData.get("photo_id"));
  if (!Number.isSafeInteger(id)) return;
  const supabase = await supabaseForRequest();
  const { data: me } = await supabase.auth.getClaims();
  const { data: photo } = await supabase
    .from("court_photos")
    .select("id,path")
    .eq("id", id)
    .eq("user_id", me?.claims?.sub ?? "")
    .maybeSingle();
  if (!photo) return;
  await supabase.storage.from(COURT_PHOTO_BUCKET).remove([photo.path as string]);
  await supabase.from("court_photos").delete().eq("id", id);
  refresh();
}

/** Report a review or photo. Three reports from different players hide it until a reviewer looks. */
export async function reportContent(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await requireUserId(backTo(formData));
  const kind = formData.get("kind");
  const id = Number(formData.get("id"));
  const reason = String(formData.get("reason") ?? "");
  if ((kind !== "review" && kind !== "photo") || !Number.isSafeInteger(id)) return { error: "Something went wrong." };
  if (!(reason in REPORT_REASONS)) return { error: "Pick a reason." };
  const supabase = await supabaseForRequest();
  const { error } = await supabase.from("content_reports").insert({
    review_id: kind === "review" ? id : null,
    photo_id: kind === "photo" ? id : null,
    reason,
    details: text(formData, "details", LIMITS.details),
  });
  if (error) {
    if (error.code === "23505") return { ok: true }; // already reported
    console.error("Report failed:", error.message);
    return { error: friendly(error.message, "That didn't work. Please try again.") };
  }
  return { ok: true };
}
