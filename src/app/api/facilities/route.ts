import type { NextRequest } from "next/server";
import { getFacilitiesInBBox, MAX_RESULTS } from "@/lib/data";
import { ALL_ACCESS, DEFAULT_ACCESS } from "@/lib/facility";
import type { Access, BBox } from "@/lib/types";

// GET /api/facilities?bbox=west,south,east,north&access=public,school
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  const bbox = params.get("bbox")?.split(",").map(Number);
  if (
    !bbox ||
    bbox.length !== 4 ||
    bbox.some((n) => !Number.isFinite(n)) ||
    bbox[0] > bbox[2] ||
    bbox[1] > bbox[3]
  ) {
    return Response.json(
      { error: "bbox must be west,south,east,north" },
      { status: 400 },
    );
  }

  const accessParam = params.get("access");
  const access = accessParam
    ? (accessParam
        .split(",")
        .filter((a) => (ALL_ACCESS as string[]).includes(a)) as Access[])
    : DEFAULT_ACCESS;
  if (access.length === 0) return Response.json({ facilities: [], truncated: false });

  // Round so nearby map views share a cache entry.
  const r = (n: number) => Math.round(n * 100) / 100;
  const facilities = await getFacilitiesInBBox(
    bbox.map(r) as BBox,
    [...access].sort(),
  );
  return Response.json(
    { facilities, truncated: facilities.length >= MAX_RESULTS },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
