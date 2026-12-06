import { getFacilityBySlug } from "@/lib/data";

// GET /api/facilities/<slug>: everything we know about one facility, for the
// map's details popup.
export async function GET(_request: Request, ctx: RouteContext<"/api/facilities/[slug]">) {
  const { slug } = await ctx.params;
  const facility = await getFacilityBySlug(slug.slice(0, 200));
  if (!facility) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(
    { facility },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
