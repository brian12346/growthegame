// Court reviews and photos (server only).
//
// Court pages read as the visitor (so blocks and "your own pending photo"
// work, and row level security decides everything). The map popup reads the
// public view only, so its answer can be cached.
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  summarize,
  type CourtHighlights,
  type CourtPhoto,
  type CourtReview,
  type ReviewSummary,
} from "./review-options";
import { accountsEnabled, supabaseForRequest } from "./supabase-server";

export const COURT_PHOTO_BUCKET = "court-photos";
const REVIEW_COLUMNS = "id,rating,body,tags,status,created_at,updated_at";
const PHOTO_COLUMNS = "id,path,caption,width,height,status,created_at";

/** Reviews and photos show only where player accounts are on. */
export function courtContentEnabled(): boolean {
  return accountsEnabled();
}

export function photoUrl(path: string): string {
  return `${process.env.SUPABASE_URL}/storage/v1/object/public/${COURT_PHOTO_BUCKET}/${path}`;
}

let publicClient: SupabaseClient | undefined;
function anonDb(): SupabaseClient {
  publicClient ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
  return publicClient;
}

type PhotoRow = Omit<CourtPhoto, "url" | "mine"> & { path: string; user_id?: string };
type ReviewRow = Omit<CourtReview, "author" | "mine"> & { user_id?: string };

function toPhoto(r: PhotoRow, me: string | null): CourtPhoto {
  return {
    id: r.id,
    url: photoUrl(r.path),
    caption: r.caption,
    width: r.width,
    height: r.height,
    status: r.status,
    created_at: r.created_at,
    mine: !!me && r.user_id === me,
  };
}

export interface CourtCommunity {
  me: string | null;
  summary: ReviewSummary;
  reviews: CourtReview[];
  photos: CourtPhoto[];
  myReview: CourtReview | null;
}

/**
 * Everything players added for one court, as the current visitor may see it.
 * Returns null if the tables aren't there yet (migration not applied).
 */
export async function getCourtCommunity(facilityId: number, me: string | null): Promise<CourtCommunity | null> {
  const supabase = await supabaseForRequest();
  // Anonymous visitors can't read user_id; signed-in players can.
  const extra = me ? ",user_id" : "";
  const [reviewsRes, photosRes] = await Promise.all([
    supabase
      .from("court_reviews")
      .select(REVIEW_COLUMNS + extra)
      .eq("facility_id", facilityId)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("court_photos")
      .select(PHOTO_COLUMNS + extra)
      .eq("facility_id", facilityId)
      .order("created_at", { ascending: false })
      .limit(60),
  ]);
  if (reviewsRes.error || photosRes.error) {
    console.error("Loading court reviews failed:", (reviewsRes.error ?? photosRes.error)?.message);
    return null;
  }
  const rows = (reviewsRes.data ?? []) as unknown as ReviewRow[];

  // Names of reviewers whose profiles you can see (signed in only).
  const names = new Map<string, string>();
  const authorIds = [...new Set(rows.map((r) => r.user_id).filter((id): id is string => !!id && id !== me))];
  if (me && authorIds.length) {
    const { data } = await supabase.from("profiles").select("id,display_name").in("id", authorIds);
    for (const p of data ?? []) names.set(p.id as string, p.display_name as string);
  }

  const reviews: CourtReview[] = rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    body: r.body,
    tags: r.tags ?? [],
    status: r.status,
    created_at: r.created_at,
    updated_at: r.updated_at,
    mine: !!me && r.user_id === me,
    author: r.user_id && names.has(r.user_id) ? { id: r.user_id, name: names.get(r.user_id)! } : null,
  }));
  const visible = reviews.filter((r) => r.status === "visible");

  return {
    me,
    summary: summarize(visible),
    reviews,
    myReview: reviews.find((r) => r.mine) ?? null,
    photos: ((photosRes.data ?? []) as unknown as PhotoRow[]).map((p) => toPhoto(p, me)),
  };
}

const EMPTY: CourtHighlights = { summary: { count: 0, average: null, tags: [] }, photos: [], latest: null };

/** Rating, top tags, a few photos and the latest review, for the map popup. Public view only. */
export async function getCourtHighlights(facilityId: number): Promise<CourtHighlights> {
  if (!courtContentEnabled()) return EMPTY;
  const db = anonDb();
  const [reviewsRes, photosRes] = await Promise.all([
    db
      .from("court_reviews")
      .select("rating,body,tags,created_at")
      .eq("facility_id", facilityId)
      .eq("status", "visible")
      .order("created_at", { ascending: false })
      .limit(200),
    db
      .from("court_photos")
      .select(PHOTO_COLUMNS)
      .eq("facility_id", facilityId)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(4),
  ]);
  if (reviewsRes.error || photosRes.error) return EMPTY;
  const reviews = (reviewsRes.data ?? []) as Pick<CourtReview, "rating" | "body" | "tags" | "created_at">[];
  const latest = reviews.find((r) => r.body) ?? reviews[0] ?? null;
  return {
    summary: summarize(reviews),
    photos: ((photosRes.data ?? []) as unknown as PhotoRow[]).map((p) => toPhoto(p, null)),
    latest: latest ? { rating: latest.rating, body: latest.body, created_at: latest.created_at } : null,
  };
}
