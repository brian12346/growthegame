"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { AVAILABILITY, NTRP_LEVELS, PLAYS } from "@/lib/player-options";
import { AVATAR_BUCKET, requireUserId } from "@/lib/players";
import { safeNext } from "@/lib/safe-next";
import { supabaseForRequest } from "@/lib/supabase-server";

export async function saveProfile(formData: FormData) {
  const me = await requireUserId("/profile");
  const name = String(formData.get("display_name") ?? "").trim().slice(0, 40);
  const ntrpRaw = Number(formData.get("ntrp"));
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 300);
  const plays = formData.getAll("plays").map(String).filter((p) => p in PLAYS);
  const availability = formData.getAll("availability").map(String).filter((a) => a in AVAILABILITY);
  const discoverable = formData.get("discoverable") === "on";
  const next = safeNext(formData.get("next"), "");

  if (!name) redirect("/profile?error=name");

  const supabase = await supabaseForRequest();
  const { error } = await supabase.from("profiles").upsert({
    id: me,
    display_name: name,
    ntrp: NTRP_LEVELS.includes(ntrpRaw) ? ntrpRaw : null,
    bio: bio || null,
    plays,
    availability,
    discoverable,
  });
  if (error) {
    console.error("Saving profile failed:", error.message);
    redirect("/profile?error=save");
  }
  redirect(next || "/profile?saved=1");
}

export async function addHomeCourt(facilityId: number): Promise<{ error?: string }> {
  const me = await requireUserId("/profile");
  if (!Number.isSafeInteger(facilityId)) return { error: "That court wasn't found." };
  const supabase = await supabaseForRequest();
  const { error } = await supabase.from("home_courts").insert({ profile_id: me, facility_id: facilityId });
  if (error) {
    if (error.code === "23505") return {}; // already a home court
    if (error.message.includes("up to 5")) return { error: "You can pick up to 5 home courts." };
    if (error.code === "23503") return { error: "Save your profile first, then add courts." };
    console.error("Adding home court failed:", error.message);
    return { error: "Couldn't add that court. Please try again." };
  }
  refresh();
  return {};
}

export async function removeHomeCourt(formData: FormData) {
  const me = await requireUserId("/profile");
  const facilityId = Number(formData.get("facility_id"));
  const supabase = await supabaseForRequest();
  await supabase.from("home_courts").delete().eq("profile_id", me).eq("facility_id", facilityId);
  refresh();
}

export async function unblockEveryone() {
  const me = await requireUserId("/profile");
  const supabase = await supabaseForRequest();
  await supabase.from("blocks").delete().eq("blocker_id", me);
  refresh();
}

/** "This is my home court" button on court pages. */
export async function addHomeCourtFromCourtPage(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  await requireUserId(`/courts/${slug}`);
  // Errors (already 5 courts, etc.) leave the page as it was.
  await addHomeCourt(Number(formData.get("facility_id")));
}

const PHOTO_TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg" };

/** Saves a profile photo. The browser has already resized it to 256x256. */
export async function uploadPhoto(formData: FormData): Promise<{ error?: string }> {
  const me = await requireUserId("/profile");
  const file = formData.get("photo");
  if (!(file instanceof Blob) || !(file.type in PHOTO_TYPES)) return { error: "That photo didn't work. Try a JPG or PNG." };
  if (file.size > 256 * 1024) return { error: "That photo is too big. Try a smaller one." };

  const supabase = await supabaseForRequest();
  const { data: profile } = await supabase.from("profiles").select("avatar_path").eq("id", me).maybeSingle();
  if (!profile) return { error: "Save your profile first, then add a photo." };

  // A new random name each time, so old signed links stop showing the old photo.
  const path = `${me}/${crypto.randomUUID()}.${PHOTO_TYPES[file.type]}`;
  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) {
    console.error("Photo upload failed:", uploadError.message);
    return { error: "Uploading didn't work. Please try again." };
  }
  const { error } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", me);
  if (error) {
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    return { error: "Saving didn't work. Please try again." };
  }
  if (profile.avatar_path) await supabase.storage.from(AVATAR_BUCKET).remove([profile.avatar_path]);
  refresh();
  return {};
}

export async function removePhoto() {
  const me = await requireUserId("/profile");
  const supabase = await supabaseForRequest();
  const { data: profile } = await supabase.from("profiles").select("avatar_path").eq("id", me).maybeSingle();
  if (!profile?.avatar_path) return;
  await supabase.from("profiles").update({ avatar_path: null }).eq("id", me);
  await supabase.storage.from(AVATAR_BUCKET).remove([profile.avatar_path]);
  refresh();
}
