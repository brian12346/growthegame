// Choices for court reviews and photos, shared by the forms, the server
// actions and the display. The database checks the same lists
// (supabase/migrations/*_court_reviews_photos.sql): change both together.

/** What players can say about a court's condition, in groups. */
export const TAG_GROUPS = [
  {
    label: "Court surface",
    pick: "one",
    tags: { surface_good: "Surface in good shape", surface_worn: "Surface a bit worn", surface_cracked: "Cracked surface" },
  },
  {
    label: "Nets",
    pick: "one",
    tags: { nets_good: "Good nets", nets_worn: "Saggy or torn nets", nets_missing: "Nets missing" },
  },
  {
    label: "Lights",
    pick: "one",
    tags: { lights_work: "Lights work", lights_broken: "Lights out" },
  },
  {
    label: "How busy",
    pick: "one",
    tags: { usually_open: "Usually a court free", sometimes_wait: "Sometimes a wait", often_busy: "Often busy" },
  },
  {
    label: "There's",
    pick: "many",
    tags: {
      restrooms: "Restrooms",
      water: "Drinking water",
      parking: "Parking",
      windscreens: "Windscreens",
      shade: "Shade",
      backboard: "Practice wall",
      pickleball_lines: "Pickleball lines",
    },
  },
] as const;

export const TAG_LABELS: Record<string, string> = Object.fromEntries(
  TAG_GROUPS.flatMap((g) => Object.entries(g.tags)),
);

/** Tags that are warnings, shown in a different color. */
export const WARNING_TAGS = new Set([
  "surface_cracked",
  "nets_worn",
  "nets_missing",
  "lights_broken",
  "often_busy",
]);

export const REPORT_REASONS = {
  wrong_court: "Not about this court",
  spam: "Spam or advertising",
  offensive: "Rude or offensive",
  personal_info: "Shows someone's personal info or face",
  other: "Something else",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;

export const LIMITS = { body: 1500, caption: 200, details: 500 } as const;

/** Largest side of an uploaded photo, in pixels. */
export const PHOTO_MAX_SIDE = 1600;
/** Biggest photo file we accept (the storage bucket allows 1 MB). */
export const PHOTO_MAX_BYTES = 900 * 1024;

export const RATING_WORDS = ["", "Poor", "Fair", "Good", "Great", "Excellent"] as const;

export interface CourtReview {
  id: number;
  rating: number;
  body: string | null;
  tags: string[];
  status: string;
  created_at: string;
  updated_at: string;
  /** Only for signed-in viewers who can see the reviewer's profile. */
  author?: { id: string; name: string } | null;
  mine?: boolean;
}

export interface CourtPhoto {
  id: number;
  url: string;
  caption: string | null;
  width: number | null;
  height: number | null;
  status: string;
  created_at: string;
  mine?: boolean;
}

export interface ReviewSummary {
  count: number;
  /** Average rating, one decimal. */
  average: number | null;
  /** Most mentioned tags, most first. */
  tags: { tag: string; count: number }[];
}

export interface CourtHighlights {
  summary: ReviewSummary;
  photos: CourtPhoto[];
  latest: Pick<CourtReview, "rating" | "body" | "created_at"> | null;
}

export function summarize(reviews: Pick<CourtReview, "rating" | "tags">[]): ReviewSummary {
  const count = reviews.length;
  const average = count
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10
    : null;
  const tally = new Map<string, number>();
  for (const r of reviews) for (const t of r.tags) tally.set(t, (tally.get(t) ?? 0) + 1);
  const tags = [...tally]
    .filter(([t]) => t in TAG_LABELS)
    .map(([tag, n]) => ({ tag, count: n }))
    .sort((a, b) => b.count - a.count);
  return { count, average, tags };
}
