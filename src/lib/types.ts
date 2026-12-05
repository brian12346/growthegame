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
  source: string;
  verified_at: string | null;
}

/** The slim shape sent to the map. Keep it small: thousands of these load at once. */
export type FacilitySummary = Pick<
  Facility,
  "id" | "slug" | "name" | "access" | "city" | "state" | "lat" | "lng" | "court_count" | "lighted_count"
>;

/** A single court inside a facility, as mapped in OpenStreetMap. */
export interface Court {
  id: number;
  osm_type: string;
  osm_id: number;
}

/** [west, south, east, north] in degrees. */
export type BBox = [number, number, number, number];

export interface PlaceResult {
  kind: "place";
  label: string;
  lat: number;
  lng: number;
  count: number;
}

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
