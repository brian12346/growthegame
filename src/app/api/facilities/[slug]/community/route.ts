import { getCourtHighlights } from "@/lib/court-content";
import { getFacilityBySlug } from "@/lib/data";

// GET /api/facilities/<slug>/community: rating, condition tags, a few photos
// and the latest review, for the map's details popup. Public data only, so it
// can be cached briefly at the edge.
export async function GET(_request: Request, ctx: RouteContext<"/api/facilities/[slug]/community">) {
  const { slug } = await ctx.params;
  const facility = await getFacilityBySlug(slug.slice(0, 200));
  if (!facility) return Response.json({ error: "Not found" }, { status: 404 });
  const highlights = await getCourtHighlights(facility.id);
  return Response.json(highlights, {
    headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" },
  });
}
