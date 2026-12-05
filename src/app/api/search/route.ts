import type { NextRequest } from "next/server";
import { search } from "@/lib/data";

// GET /api/search?q=providence
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  const results = await search(q.toLowerCase());
  return Response.json(
    { results },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
