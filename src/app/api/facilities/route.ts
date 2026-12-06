import type { NextRequest } from "next/server";
import { getFacilitiesInBBox, getFacilitiesNear, MAX_RESULTS } from "@/lib/data";
import { ALL_ACCESS, DEFAULT_ACCESS } from "@/lib/facility";
import { RADIUS_CHOICES, type Access, type BBox } from "@/lib/types";

const CACHE = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };

// GET /api/facilities?lat=41.82&lng=-71.41&r=5&access=public,school
//   Facilities within r miles (one of 1, 2, 5, 10, 25, 50), nearest first.
//   Add view=clubs for places you can join (clubs, members-only, day pass).
// GET /api/facilities?bbox=west,south,east,north&access=public,school
//   Facilities in a box, biggest first.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  const accessParam = params.get("access");
  const access = accessParam
    ? (accessParam
        .split(",")
        .filter((a) => (ALL_ACCESS as string[]).includes(a)) as Access[])
    : DEFAULT_ACCESS;
  const clubsOnly = params.get("view") === "clubs";
  if (access.length === 0 && !clubsOnly) return Response.json({ facilities: [], truncated: false });
  const sortedAccess = [...access].sort();

  if (params.has("lat")) {
    const lat = Number(params.get("lat"));
    const lng = Number(params.get("lng"));
    const r = Number(params.get("r"));
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180 ||
      !(RADIUS_CHOICES as readonly number[]).includes(r)
    ) {
      return Response.json(
        { error: `lat and lng must be a point and r one of ${RADIUS_CHOICES.join(", ")}` },
        { status: 400 },
      );
    }
    // Round the center (to about 100 m) so nearby searches share a cache entry.
    const round = (n: number) => Math.round(n * 1000) / 1000;
    const result = await getFacilitiesNear(
      { lat: round(lat), lng: round(lng) },
      r,
      clubsOnly ? [] : sortedAccess,
      clubsOnly,
    );
    return Response.json(result, { headers: CACHE });
  }

  const bbox = params.get("bbox")?.split(",").map(Number);
  if (
    !bbox ||
    bbox.length !== 4 ||
    bbox.some((n) => !Number.isFinite(n)) ||
    bbox[0] > bbox[2] ||
    bbox[1] > bbox[3]
  ) {
    return Response.json(
      { error: "Pass lat, lng and r, or bbox=west,south,east,north" },
      { status: 400 },
    );
  }

  // Round so nearby map views share a cache entry.
  const r = (n: number) => Math.round(n * 100) / 100;
  const facilities = await getFacilitiesInBBox(bbox.map(r) as BBox, sortedAccess);
  return Response.json(
    { facilities, truncated: facilities.length >= MAX_RESULTS },
    { headers: CACHE },
  );
}
