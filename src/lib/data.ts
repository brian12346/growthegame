// Server-side data access. Every page and API route reads courts through here.
//
// If SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are set, data comes from the
// Grow the Game database. If not, it falls back to a small bundled sample
// (all of Rhode Island) so anyone can clone the repo and run the site.
import { cacheLife } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import sample from "../../data/sample-facilities.json";
import { displayName, milesBetween, toSummary } from "./facility";
import type {
  Access,
  BBox,
  Court,
  Facility,
  FacilityResult,
  FacilitySummary,
  PlaceResult,
  SearchResult,
} from "./types";

const SUMMARY_COLUMNS =
  "id,slug,name,access,city,state,lat,lng,court_count,lighted_count";
const DETAIL_COLUMNS =
  "id,slug,name,access,category,operator,address,city,county,zip,state,lat,lng,court_count,lighted_count,indoor_count,surfaces,fee,reservation_url,website,phone,source,verified_at";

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

export async function getFacilitiesInBBox(
  bbox: BBox,
  access: Access[],
): Promise<FacilitySummary[]> {
  "use cache";
  cacheLife("hours");

  const supabase = db();
  if (!supabase) {
    return sampleFacilities
      .filter((f) => inBox(f, bbox) && access.includes(f.access))
      .sort((a, b) => b.court_count - a.court_count)
      .slice(0, MAX_RESULTS)
      .map(toSummary);
  }

  const [w, s, e, n] = bbox;
  const { data, error } = await supabase
    .from("facilities")
    .select(SUMMARY_COLUMNS)
    .gte("lat", s)
    .lte("lat", n)
    .gte("lng", w)
    .lte("lng", e)
    .in("access", access)
    .order("court_count", { ascending: false })
    .limit(MAX_RESULTS);
  if (error) throw new Error(`Loading courts failed: ${error.message}`);
  return data as FacilitySummary[];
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

  // Look roughly 15 miles around the court. Good enough until we add a
  // PostGIS nearest-neighbor function.
  const d = 0.22;
  const nearby = await getFacilitiesInBBox(
    [center.lng - d * 1.3, center.lat - d, center.lng + d * 1.3, center.lat + d],
    ["public", "school", "club", "unknown"],
  );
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

  let rows: FacilitySummary[];
  const supabase = db();
  if (!supabase) {
    const t = term.toLowerCase();
    rows = sampleFacilities
      .filter(
        (f) =>
          f.city?.toLowerCase().startsWith(t) ||
          f.zip?.startsWith(t) ||
          f.name?.toLowerCase().includes(t),
      )
      .slice(0, 300)
      .map((f) => ({ ...toSummary(f), zip: f.zip }));
  } else {
    // Strip characters that have meaning in PostgREST filter syntax.
    const safe = term.replace(/[%,()*\\.:"']/g, " ").trim();
    if (!safe) return [];
    const isZip = /^\d{3,5}$/.test(safe);
    const filter = isZip
      ? `zip.like.${safe}*`
      : `city.ilike.${safe}*,name.ilike.*${safe}*`;
    const { data, error } = await supabase
      .from("facilities")
      .select(`${SUMMARY_COLUMNS},zip`)
      .or(filter)
      .order("court_count", { ascending: false })
      .limit(300);
    if (error) throw new Error(`Search failed: ${error.message}`);
    rows = data as FacilitySummary[];
  }

  return [...groupPlaces(rows, term), ...pickFacilities(rows, term)];
}

function groupPlaces(rows: FacilitySummary[], term: string): PlaceResult[] {
  const t = term.toLowerCase();
  const isZip = /^\d{3,5}$/.test(t);
  const groups = new Map<string, FacilitySummary[]>();
  for (const f of rows as (FacilitySummary & { zip?: string | null })[]) {
    let key: string;
    if (isZip) {
      if (!f.zip?.startsWith(t)) continue;
      key = `${f.zip} (${[f.city, f.state].filter(Boolean).join(", ")})`;
    } else {
      if (!f.city || !f.city.toLowerCase().startsWith(t)) continue;
      key = `${f.city}, ${f.state}`;
    }
    groups.set(key, [...(groups.get(key) ?? []), f]);
  }
  return [...groups.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 4)
    .map(([label, fs]) => ({
      kind: "place",
      label,
      count: fs.length,
      lat: fs.reduce((s, f) => s + f.lat, 0) / fs.length,
      lng: fs.reduce((s, f) => s + f.lng, 0) / fs.length,
    }));
}

function pickFacilities(rows: FacilitySummary[], term: string): FacilityResult[] {
  const t = term.toLowerCase();
  return rows
    .filter((f) => f.name?.toLowerCase().includes(t))
    .slice(0, 6)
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

export interface NearbyCourt {
  id: number;
  slug: string;
  label: string;
  sublabel: string;
  access: string;
  court_count: number;
  miles: number;
}

/**
 * Courts near a point, closest first, optionally matching a name. Used by
 * the home court picker, where a name alone matches too many places.
 */
export async function courtsNear(
  lat: number,
  lng: number,
  q: string,
  radiusMiles = 25,
): Promise<NearbyCourt[]> {
  "use cache";
  cacheLife("hours");

  const term = q.trim().toLowerCase();
  const dLat = radiusMiles / 69;
  const dLng = radiusMiles / (69 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  let rows: FacilitySummary[];
  const supabase = db();
  if (!supabase) {
    rows = sampleFacilities
      .filter(
        (f) =>
          Math.abs(f.lat - lat) <= dLat &&
          Math.abs(f.lng - lng) <= dLng &&
          (!term || f.name?.toLowerCase().includes(term)),
      )
      .map(toSummary);
  } else {
    let query = supabase
      .from("facilities")
      .select(SUMMARY_COLUMNS)
      .gte("lat", lat - dLat)
      .lte("lat", lat + dLat)
      .gte("lng", lng - dLng)
      .lte("lng", lng + dLng)
      .is("merged_into", null)
      .limit(term ? 200 : 1000);
    const safe = term.replace(/[%,()*\\.:"']/g, " ").trim();
    if (safe) query = query.ilike("name", `%${safe}%`);
    const { data, error } = await query;
    if (error) throw new Error(`Court search failed: ${error.message}`);
    rows = data as FacilitySummary[];
  }

  return rows
    .map((f) => ({ f, miles: milesBetween({ lat, lng }, f) }))
    .filter((r) => r.miles <= radiusMiles)
    .sort((a, b) => a.miles - b.miles)
    .slice(0, 20)
    .map(({ f, miles }) => ({
      id: f.id,
      slug: f.slug,
      label: displayName(f),
      sublabel: [f.city, f.state].filter(Boolean).join(", "),
      access: f.access,
      court_count: f.court_count,
      miles: Math.round(miles * 10) / 10,
    }));
}
