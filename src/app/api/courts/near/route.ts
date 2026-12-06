import type { NextRequest } from "next/server";
import { courtsNear } from "@/lib/data";

// GET /api/courts/near?lat=32.7&lng=-117.1&q=balboa
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const lat = Number(sp.get("lat"));
  const lng = Number(sp.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return Response.json({ error: "lat and lng are required" }, { status: 400 });
  }
  // Round so nearby searches share a cache entry (about 1 km).
  const r = (n: number) => Math.round(n * 100) / 100;
  const q = (sp.get("q") ?? "").slice(0, 80).toLowerCase();
  const results = await courtsNear(r(lat), r(lng), q);
  return Response.json(
    { results },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
