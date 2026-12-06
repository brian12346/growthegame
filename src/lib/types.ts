export type Access =
  | "public"
  | "school"
  | "club"
  | "residential"
  | "private"
  | "unknown";

/** A place with one or more tennis courts (a park, school, club, etc.). */
export interface Facility {
  id: number;
  slug: string;
  name: string | null;
  access: Access;
  category: string | null;
  operator: string | null;
  address: string | null;
  city: string | null;
  county: string | null;
  zip: string | null;
  state: string;
  lat: number;
  lng: number;
  court_count: number;
  lighted_count: number | null;
  indoor_count: number | null;
  surfaces: string[] | null;
  fee: string | null;
  reservation_url: string | null;
  website: string | null;
  phone: string | null;
  /** Free text, e.g. "Mon-Sun 8 a.m.-10 p.m." Not in the sample data. */
  hours?: string | null;
  /** free, day_pass, members_only or unknown. Not in the sample data. */
  play_policy?: string | null;
  /** A logo image URL, when someone has set one. Not in the sample data. */
  logo_url?: string | null;
  source: string;
  verified_at: string | null;
}

/** The slim shape sent to the map. Keep it small: thousands of these load at once. */
export type FacilitySummary = Pick<
  Facility,
  "id" | "slug" | "name" | "access" | "city" | "state" | "lat" | "lng" | "court_count" | "lighted_count" | "play_policy"
>;

/** A single court inside a facility, as mapped in OpenStreetMap. */
export interface Court {
  id: number;
  osm_type: string;
  osm_id: number;
}

/** [west, south, east, north] in degrees. */
export type BBox = [number, number, number, number];

/** A city or ZIP code to center the map on. */
export interface PlaceResult {
  kind: "place";
  label: string;
  /** Extra context, e.g. the city a ZIP code is in. */
  sublabel?: string;
  lat: number;
  lng: number;
}

/** A facility plus its distance from the center of the search area. */
export type NearbyFacility = FacilitySummary & { miles: number };

/** Search radius choices, in miles. */
export const RADIUS_CHOICES = [1, 2, 5, 10, 25, 50] as const;
export type Radius = (typeof RADIUS_CHOICES)[number];
export const DEFAULT_RADIUS: Radius = 5;

export interface FacilityResult {
  kind: "facility";
  id: number;
  label: string;
  sublabel: string;
  slug: string;
  lat: number;
  lng: number;
}

export type SearchResult = PlaceResult | FacilityResult;
