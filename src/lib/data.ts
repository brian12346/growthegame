// Server-side data access. Every page and API route reads courts through here.
//
// If SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are set, data comes from the
// Grow the Game database. If not, it falls back to a small bundled sample
// (all of Rhode Island) so anyone can clone the repo and run the site.
import { cacheLife } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import sample from "../../data/sample-facilities.json";
import { bboxAround, milesBetween, toSummary } from "./facility";
import { searchPlaces } from "./places";
import type {
  Access,
  BBox,
  Court,
  Facility,
  FacilityResult,
  FacilitySummary,
  NearbyFacility,
  SearchResult,
} from "./types";

const SUMMARY_COLUMNS =
  "id,slug,name,access,city,state,lat,lng,court_count,lighted_count,play_policy";
const DETAIL_COLUMNS =
  "id,slug,name,access,category,operator,address,city,county,zip,state,lat,lng,court_count,lighted_count,indoor_count,surfaces,fee,reservation_url,website,phone,hours,play_policy,logo_url,source,verified_at";

/** Most facilities returned for one map view. */
export const MAX_RESULTS = 1000;

const sampleFacilities = sample as Facility[];

let client: SupabaseClient | null | undefined;
function db(): SupabaseClient | null {
  if (client === undefined) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    client =
      url && key
        ? createClient(url, key, { auth: { persistSession: false } })
        : null;
  }
  return client;
}

export function usingSampleData(): boolean {
  return db() === null;
}

function inBox(f: { lat: number; lng: number }, [w, s, e, n]: BBox) {
  return f.lat >= s && f.lat <= n && f.lng >= w && f.lng <= e;
}

/** Clubs, plus courts you need a membership or day pass for. */
function isJoinable(f: { access: Access; play_policy?: string | null }): boolean {
  return f.access === "club" || f.play_policy === "members_only" || f.play_policy === "day_pass";
}

/**
 * Facilities in a box, biggest first. With `clubsOnly`, only places you can
 * join (clubs and members-only or day-pass courts) and `access` is ignored.
 */
export async function getFacilitiesInBBox(
  bbox: BBox,
  access: Access[],
  clubsOnly = false,
): Promise<FacilitySummary[]> {
  "use cache";
  cacheLife("hours");

  const supabase = db();
  if (!supabase) {
    return sampleFacilities
      .filter((f) => inBox(f, bbox) && (clubsOnly ? isJoinable(f) : access.includes(f.access)))
      .sort((a, b) => b.court_count - a.court_count)
      .slice(0, MAX_RESULTS)
      .map(toSummary);
  }

  const [w, s, e, n] = bbox;
  let query = supabase
    .from("facilities")
    .select(SUMMARY_COLUMNS)
    .gte("lat", s)
    .lte("lat", n)
    .gte("lng", w)
    .lte("lng", e)
    // Rows merged into another facility are duplicates.
    .is("merged_into", null);
  query = clubsOnly
    ? query.or("access.eq.club,play_policy.in.(members_only,day_pass)")
    : query.in("access", access);
  const { data, error } = await query
    .order("court_count", { ascending: false })
    .limit(MAX_RESULTS);
  if (error) throw new Error(`Loading courts failed: ${error.message}`);
  return data as FacilitySummary[];
}

/**
 * Facilities within `radiusMiles` of a point, nearest first. `truncated` is
 * true when the area holds more than MAX_RESULTS facilities and only the
 * biggest came back.
 */
export async function getFacilitiesNear(
  center: { lat: number; lng: number },
  radiusMiles: number,
  access: Access[],
  clubsOnly = false,
): Promise<{ facilities: NearbyFacility[]; truncated: boolean }> {
  const inBBox = await getFacilitiesInBBox(bboxAround(center, radiusMiles), access, clubsOnly);
  const facilities = inBBox
    .map((f) => ({ ...f, miles: milesBetween(center, f) }))
    .filter((f) => f.miles <= radiusMiles)
    .sort((a, b) => a.miles - b.miles);
  return { facilities, truncated: inBBox.length >= MAX_RESULTS };
}

export async function getFacilityBySlug(slug: string): Promise<Facility | null> {
  "use cache";
  cacheLife("hours");

  const supabase = db();
  if (!supabase) return sampleFacilities.find((f) => f.slug === slug) ?? null;

  const { data, error } = await supabase
    .from("facilities")
    .select(DETAIL_COLUMNS)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Loading court failed: ${error.message}`);
  return data as Facility | null;
}

/** The OpenStreetMap features behind a facility, used for "edit on OSM" links. */
export async function getCourtsForFacility(facilityId: number): Promise<Court[]> {
  "use cache";
  cacheLife("hours");

  const supabase = db();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("courts")
    .select("id,osm_type,osm_id")
    .eq("facility_id", facilityId)
    .limit(50);
  if (error) return [];
  return data as Court[];
}

export async function getNearbyFacilities(
  center: Facility,
  count = 6,
): Promise<(FacilitySummary & { miles: number })[]> {
  "use cache";
  cacheLife("hours");

  // Look 15 miles around the court. Good enough until we add a PostGIS
  // nearest-neighbor function.
  const nearby = await getFacilitiesInBBox(bboxAround(center, 15), [
    "public",
    "school",
    "club",
    "unknown",
  ]);
  return nearby
    .filter((f) => f.id !== center.id)
    .map((f) => ({ ...f, miles: milesBetween(center, f) }))
    .sort((a, b) => a.miles - b.miles)
    .slice(0, count);
}

/** Slugs to prerender at build time: the biggest facilities. */
export async function getFeaturedSlugs(count = 20): Promise<string[]> {
  "use cache";
  cacheLife("days");

  const supabase = db();
  if (!supabase) {
    return [...sampleFacilities]
      .sort((a, b) => b.court_count - a.court_count)
      .slice(0, count)
      .map((f) => f.slug);
  }
  const { data, error } = await supabase
    .from("facilities")
    .select("slug")
    .not("name", "is", null)
    .order("court_count", { ascending: false })
    .limit(count);
  if (error || !data?.length) return [];
  return data.map((r) => r.slug as string);
}

/**
 * Search by city, zip or court name. Returns matching places (cities, zips)
 * first, then individual courts.
 */
export async function search(q: string): Promise<SearchResult[]> {
  "use cache";
  cacheLife("hours");

  const term = q.trim();
  if (term.length < 2) return [];
  const places = searchPlaces(term, 5);
  if (/^\d+$/.test(term)) return places;

  let rows: FacilitySummary[];
  const supabase = db();
  if (!supabase) {
    const t = term.toLowerCase();
    rows = sampleFacilities
      .filter((f) => f.name?.toLowerCase().includes(t))
      .sort((a, b) => b.court_count - a.court_count)
      .slice(0, 6)
      .map(toSummary);
  } else {
    // Strip characters that have meaning in PostgREST filter syntax.
    const safe = term.replace(/[%,()*\\.:"']/g, " ").trim();
    if (!safe) return places;
    const { data, error } = await supabase
      .from("facilities")
      .select(SUMMARY_COLUMNS)
      .ilike("name", `%${safe}%`)
      .order("court_count", { ascending: false })
      .limit(6);
    if (error) throw new Error(`Search failed: ${error.message}`);
    rows = data as FacilitySummary[];
  }

  // With many cities matching, keep room for courts.
  return [...places.slice(0, rows.length ? 4 : 5), ...pickFacilities(rows)];
}

function pickFacilities(rows: FacilitySummary[]): FacilityResult[] {
  return rows
    .filter((f) => f.name)
    .map((f) => ({
      kind: "facility",
      id: f.id,
      label: f.name as string,
      sublabel: [f.city, f.state].filter(Boolean).join(", "),
      slug: f.slug,
      lat: f.lat,
      lng: f.lng,
    }));
}
