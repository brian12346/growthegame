// Data access for player accounts (server only). Every query runs as the
// signed-in player, so row level security in the database decides what they
// can see: hidden profiles and blocked players never come back from here.
import "server-only";
import { redirect } from "next/navigation";
import { accountsEnabled, supabaseForRequest } from "./supabase-server";
import type { HomeCourt, PlayerCard, Profile } from "./player-options";

const PROFILE_COLUMNS = "id,display_name,ntrp,bio,plays,availability,discoverable";
const COURT_COLUMNS = "facility_id,facility:facilities(name,slug,city,state,lat,lng)";

/** The signed-in player's id, or null. */
export async function currentUserId(): Promise<string | null> {
  if (!accountsEnabled()) return null;
  const supabase = await supabaseForRequest();
  const { data } = await supabase.auth.getClaims();
  return (data?.claims?.sub as string | undefined) ?? null;
}

/** The signed-in player's id; sends anyone else to the sign in page. */
export async function requireUserId(next: string): Promise<string> {
  const id = await currentUserId();
  if (!id) redirect(`/signin?next=${encodeURIComponent(next)}`);
  return id;
}

export async function getProfile(id: string): Promise<Profile | null> {
  const supabase = await supabaseForRequest();
  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Loading profile failed: ${error.message}`);
  return data ? normalize(data as Profile) : null;
}

export async function getHomeCourts(profileId: string): Promise<HomeCourt[]> {
  const supabase = await supabaseForRequest();
  const { data, error } = await supabase
    .from("home_courts")
    .select(COURT_COLUMNS)
    .eq("profile_id", profileId)
    .order("created_at");
  if (error) throw new Error(`Loading home courts failed: ${error.message}`);
  type Row = { facility_id: number; facility: Omit<HomeCourt, "facility_id"> | null };
  return ((data ?? []) as unknown as Row[])
    .filter((r) => r.facility)
    .map((r) => ({ facility_id: r.facility_id, ...r.facility! }));
}

export async function getPlayersNear(
  lat: number,
  lng: number,
  radiusMiles: number,
): Promise<PlayerCard[]> {
  const supabase = await supabaseForRequest();
  const { data, error } = await supabase.rpc("players_near", {
    near_lat: lat,
    near_lng: lng,
    radius_miles: radiusMiles,
    max_results: 60,
  });
  if (error) throw new Error(`Finding players failed: ${error.message}`);
  return ((data ?? []) as PlayerCard[]).map((p) => ({ ...p, ntrp: toNumber(p.ntrp) }));
}

/** Players who list this court as a home court (not including you). */
export async function getPlayersAtFacility(facilityId: number, me: string) {
  const supabase = await supabaseForRequest();
  const { data, error } = await supabase
    .from("home_courts")
    .select(`profile:profiles(${PROFILE_COLUMNS})`)
    .eq("facility_id", facilityId)
    .neq("profile_id", me)
    .limit(24);
  if (error) throw new Error(`Loading players failed: ${error.message}`);
  type Row = { profile: Profile | null };
  return ((data ?? []) as unknown as Row[])
    .map((r) => r.profile)
    .filter((p): p is Profile => p !== null)
    .map(normalize);
}

export async function isBlockedByMe(me: string, other: string): Promise<boolean> {
  const supabase = await supabaseForRequest();
  const { count } = await supabase
    .from("blocks")
    .select("blocked_id", { count: "exact", head: true })
    .eq("blocker_id", me)
    .eq("blocked_id", other);
  return (count ?? 0) > 0;
}

export async function getBlockedPlayers(me: string) {
  const supabase = await supabaseForRequest();
  const { data } = await supabase
    .from("blocks")
    .select("blocked_id")
    .eq("blocker_id", me);
  return (data ?? []).map((r) => r.blocked_id as string);
}

// numeric columns come back from PostgREST as numbers, but be safe.
function toNumber(n: unknown): number | null {
  return n == null ? null : Number(n);
}
function normalize(p: Profile): Profile {
  return { ...p, ntrp: toNumber(p.ntrp) };
}
