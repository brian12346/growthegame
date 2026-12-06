// US cities and ZIP codes, for centering the court map on a place even where
// we have no courts yet. Built by scripts/build-places.mjs from GeoNames
// (CC BY 4.0) and US Census ZIP code areas (public domain).
import "server-only";
import places from "../../data/us-places.json";
import type { PlaceResult } from "./types";

type City = [name: string, state: string, lat: number, lng: number, population: number];
type Zip = [zip: string, lat: number, lng: number, nearestCity: number];

const cities = places.cities as City[];
const zips = places.zips as Zip[];

/** Lowercase and strip accents, so "san jose" finds "San José". */
function fold(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

let folded: string[] | undefined;
function foldedNames(): string[] {
  folded ??= cities.map((c) => fold(c[0]));
  return folded;
}

function cityResult(c: City): PlaceResult {
  return { kind: "place", label: `${c[0]}, ${c[1]}`, lat: c[2], lng: c[3] };
}

function zipResult(z: Zip): PlaceResult {
  const city = cities[z[3]];
  return {
    kind: "place",
    label: z[0],
    sublabel: city ? `${city[0]}, ${city[1]}` : undefined,
    lat: z[1],
    lng: z[2],
  };
}

/**
 * Cities and ZIP codes matching what someone typed. Cities match by the start
 * of their name ("provi" finds Providence), biggest first; "Springfield, IL"
 * narrows to one state. Digits match ZIP codes.
 */
export function searchPlaces(term: string, limit = 5): PlaceResult[] {
  const t = term.trim();
  if (/^\d{3,5}$/.test(t)) {
    return zips
      .filter((z) => z[0].startsWith(t))
      .slice(0, limit)
      .map(zipResult);
  }
  const m = fold(t).match(/^(.+?)(?:,\s*([a-z]{2})?)?$/);
  if (!m) return [];
  const name = m[1].trim();
  const state = m[2]?.toUpperCase();
  if (name.length < 2) return [];
  const names = foldedNames();
  const out: PlaceResult[] = [];
  // Cities are sorted biggest first, so the first matches are the best.
  for (let i = 0; i < cities.length && out.length < limit; i++) {
    if (names[i].startsWith(name) && (!state || cities[i][1] === state)) {
      out.push(cityResult(cities[i]));
    }
  }
  return out;
}

/** The nearest city to a point, for labeling "courts near …". */
export function nearestPlace(lat: number, lng: number): PlaceResult | null {
  let best: City | null = null;
  let bestD = Infinity;
  const k = Math.cos((lat * Math.PI) / 180);
  for (const c of cities) {
    const dLat = c[2] - lat;
    if (dLat > 0.5 || dLat < -0.5) continue;
    const d = dLat ** 2 + ((c[3] - lng) * k) ** 2;
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best ? { ...cityResult(best), lat, lng } : null;
}

export const PLACES_ATTRIBUTION = places.attribution;
