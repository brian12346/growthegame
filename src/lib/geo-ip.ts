// A rough starting point for the court map, from the visitor's IP address.
//
// Our hosts add the visitor's approximate location to each request (Netlify
// in `x-nf-geo`, Vercel in `x-vercel-ip-*`). We only read it to center the
// map; it's never stored or logged. Locally there's no header, so this
// returns null and the map asks where you play.
import "server-only";
import { headers } from "next/headers";

export interface IpLocation {
  lat: number;
  lng: number;
  city?: string;
  region?: string;
}

export async function ipLocation(): Promise<IpLocation | null> {
  const h = await headers();

  const netlify = h.get("x-nf-geo");
  if (netlify) {
    try {
      const geo = JSON.parse(Buffer.from(netlify, "base64").toString("utf8")) as {
        city?: string;
        country?: { code?: string };
        subdivision?: { code?: string };
        latitude?: number;
        longitude?: number;
      };
      if (geo.country?.code === "US" && valid(geo.latitude, geo.longitude)) {
        return {
          lat: geo.latitude!,
          lng: geo.longitude!,
          city: geo.city,
          region: geo.subdivision?.code,
        };
      }
    } catch {
      /* unreadable header: no location */
    }
  }

  const lat = Number(h.get("x-vercel-ip-latitude"));
  const lng = Number(h.get("x-vercel-ip-longitude"));
  if (h.get("x-vercel-ip-country") === "US" && h.get("x-vercel-ip-latitude") && valid(lat, lng)) {
    const city = h.get("x-vercel-ip-city");
    return {
      lat,
      lng,
      city: city ? decodeURIComponent(city) : undefined,
      region: h.get("x-vercel-ip-country-region") ?? undefined,
    };
  }
  return null;
}

function valid(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0)
  );
}
