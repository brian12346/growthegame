import { getFacilityBySlug } from "@/lib/data";
import { getSiteMedia, safeUrl } from "@/lib/site-media";

// GET /api/facilities/<slug>/media: the facility's logo and photo from its
// own website, for the map popup. { media: null } when there's nothing.
export async function GET(_request: Request, ctx: RouteContext<"/api/facilities/[slug]/media">) {
  const { slug } = await ctx.params;
  const f = await getFacilityBySlug(slug.slice(0, 200));
  if (!f) return Response.json({ error: "Not found" }, { status: 404 });

  const fromSite = f.website ? await getSiteMedia(f.website) : null;
  // A logo someone set in the database wins over the website's icon.
  const logo = safeUrl(f.logo_url)?.toString() ?? fromSite?.logo ?? null;
  const media =
    fromSite || logo
      ? {
          photo: fromSite?.photo ?? null,
          logo,
          source: fromSite?.source ?? null,
          pageUrl: fromSite?.pageUrl ?? null,
        }
      : null;
  return Response.json(
    { media },
    { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
  );
}
