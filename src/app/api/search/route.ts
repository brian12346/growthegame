import type { NextRequest } from "next/server";
import { search } from "@/lib/data";
import { nearestPlace } from "@/lib/places";

const CACHE = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };

// GET /api/search?q=providence     cities, ZIP codes and courts
// GET /api/search?near=41.82,-71.41 the nearest city to a point
export async function GET(request: NextRequest) {
  const near = request.nextUrl.searchParams.get("near");
  if (near) {
    const [lat, lng] = near.split(",").map(Number);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return Response.json({ error: "near must be lat,lng" }, { status: 400 });
    }
    const place = nearestPlace(lat, lng);
    return Response.json({ results: place ? [place] : [] }, { headers: CACHE });
  }
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  const results = await search(q.toLowerCase());
  return Response.json({ results }, { headers: CACHE });
}
