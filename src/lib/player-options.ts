// Choices for player profiles. These must match the checks in
// supabase/migrations/*_player_profiles.sql.

export const PLAYS = {
  singles: "Singles",
  doubles: "Doubles",
  hitting: "Just hitting",
  drills: "Drills",
} as const;
export type Plays = keyof typeof PLAYS;

export const AVAILABILITY = {
  weekday_mornings: "Weekday mornings",
  weekday_daytime: "Weekday daytime",
  weekday_evenings: "Weekday evenings",
  weekend_mornings: "Weekend mornings",
  weekend_afternoons: "Weekend afternoons",
  weekend_evenings: "Weekend evenings",
} as const;
export type Availability = keyof typeof AVAILABILITY;

/** NTRP self-ratings, 1.5 to 7.0 in half steps. */
export const NTRP_LEVELS = Array.from({ length: 12 }, (_, i) => 1.5 + i * 0.5);

export const NTRP_HINTS: Record<string, string> = {
  "1.5": "Just starting out",
  "2.0": "Learning the basics",
  "2.5": "Can keep a slow rally going",
  "3.0": "Consistent at medium pace",
  "3.5": "Better control and direction",
  "4.0": "Dependable shots, some variety",
  "4.5": "Power and spin, solid serve",
  "5.0": "Tournament level",
  "5.5": "Strong tournament player",
  "6.0": "Ranked / college level",
  "6.5": "Near pro",
  "7.0": "Pro",
};

export function ntrpLabel(ntrp: number | null): string {
  return ntrp == null ? "Level not set" : `NTRP ${ntrp.toFixed(1)}`;
}

export const REPORT_REASONS = {
  harassment: "Harassment or bullying",
  safety: "I feel unsafe",
  inappropriate: "Inappropriate profile",
  fake_profile: "Fake profile or impersonation",
  spam: "Spam or selling",
  other: "Something else",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;

export const RADIUS_MILES = [5, 15, 30, 60] as const;

export interface Profile {
  id: string;
  display_name: string;
  ntrp: number | null;
  bio: string | null;
  plays: Plays[];
  availability: Availability[];
  discoverable: boolean;
  avatar_path: string | null;
  /** Short-lived signed URL for the photo, added by players.ts. */
  avatar_url?: string | null;
}

/** How a player gets on a home court; helps work out booking rules later. */
export const COURT_ACCESS = {
  member: "Member",
  guest: "Guest",
  public: "Public court",
} as const;
export type CourtAccess = keyof typeof COURT_ACCESS;

export interface HomeCourt {
  facility_id: number;
  access: CourtAccess | null;
  /** Other players can see you at this court. Off keeps it to yourself. */
  listed: boolean;
  name: string | null;
  slug: string;
  city: string | null;
  state: string;
  lat: number;
  lng: number;
}

export interface PlayerCard {
  id: string;
  display_name: string;
  ntrp: number | null;
  bio: string | null;
  plays: Plays[];
  availability: Availability[];
  avatar_path: string | null;
  avatar_url?: string | null;
  court_name: string | null;
  court_slug: string | null;
  court_city: string | null;
  miles: number;
  /** Matched by the player's home spot (their private address), not a court. */
  near_home?: boolean;
}
