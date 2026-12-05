"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { AVAILABILITY, NTRP_LEVELS, PLAYS } from "@/lib/player-options";
import { requireUserId } from "@/lib/players";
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
