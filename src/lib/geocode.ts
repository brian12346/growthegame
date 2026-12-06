// Turns a US street address into a point using the free US Census geocoder
// (no key needed). Server only: the address goes from our server to the
// Census Bureau and nowhere else.
import "server-only";

export interface GeocodedAddress {
  lat: number;
  lng: number;
  /** "San Diego, CA": the only part other players can ever see. */
  area: string;
}

const ENDPOINT = "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress";

export async function geocodeAddress(address: string): Promise<GeocodedAddress | null> {
  const url = new URL(ENDPOINT);
  url.searchParams.set("address", address);
  url.searchParams.set("benchmark", "Public_AR_Current");
  url.searchParams.set("format", "json");
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const body = (await res.json()) as {
      result?: {
        addressMatches?: {
          coordinates?: { x?: number; y?: number };
          addressComponents?: { city?: string; state?: string };
        }[];
      };
    };
    const match = body.result?.addressMatches?.[0];
    const x = match?.coordinates?.x;
    const y = match?.coordinates?.y;
    if (typeof x !== "number" || typeof y !== "number") return null;
    const city = titleCase(match?.addressComponents?.city ?? "");
    const state = (match?.addressComponents?.state ?? "").toUpperCase();
    return { lat: y, lng: x, area: [city, state].filter(Boolean).join(", ").slice(0, 80) };
  } catch {
    return null;
  }
}

function titleCase(s: string) {
  return s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
}
