// Court suggestions from signed-in players (server only). Runs as the player,
// so row level security decides what they can write and read. Suggestions go
// into a review queue; they never change the court data directly.
import "server-only";
import { supabaseForRequest } from "./supabase-server";
import type { SuggestedChanges } from "./suggestion-options";

export interface NewSuggestion {
  kind: "edit" | "new" | "closed";
  facility_id?: number;
  lat?: number;
  lng?: number;
  changes: SuggestedChanges;
  note?: string;
}

export async function submitSuggestion(s: NewSuggestion): Promise<{ error?: string }> {
  const supabase = await supabaseForRequest();
  const { error } = await supabase.from("court_suggestions").insert({
    kind: s.kind,
    facility_id: s.facility_id ?? null,
    lat: s.lat ?? null,
    lng: s.lng ?? null,
    changes: s.changes,
    note: s.note || null,
  });
  if (error) {
    console.error("Saving suggestion failed:", error.message);
    // The daily limit trigger's message is written for players.
    return { error: error.message.includes("tomorrow") ? "limit" : "save" };
  }
  return {};
}

/** How many of your suggestions for this court are waiting for review. */
export async function myPendingCount(facilityId: number): Promise<number> {
  const supabase = await supabaseForRequest();
  const { count } = await supabase
    .from("court_suggestions")
    .select("id", { count: "exact", head: true })
    .eq("facility_id", facilityId)
    .eq("status", "pending");
  return count ?? 0;
}
