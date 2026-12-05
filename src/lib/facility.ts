import type { Access, Facility, FacilitySummary } from "./types";

export const ACCESS_LABELS: Record<Access, string> = {
  public: "Public",
  school: "School",
  club: "Club",
  residential: "Residential",
  private: "Private",
  unknown: "Unknown access",
};

/** Marker colors, one per access type. Shared by the map and the badges. */
export const ACCESS_COLORS: Record<Access, string> = {
  public: "#16a34a",
  school: "#2563eb",
  club: "#9333ea",
  residential: "#d97706",
  private: "#dc2626",
  unknown: "#6b7280",
};

export const ALL_ACCESS: Access[] = [
  "public",
  "school",
  "club",
  "unknown",
  "residential",
  "private",
];

/** Shown by default: places most people can actually play. */
export const DEFAULT_ACCESS: Access[] = ["public", "school", "club", "unknown"];

export function displayName(f: Pick<Facility, "name" | "city">): string {
  if (f.name) return f.name;
  return f.city ? `Tennis courts in ${f.city}` : "Tennis courts";
}

export function placeLine(f: Pick<Facility, "city" | "state">): string {
  return [f.city, f.state].filter(Boolean).join(", ");
}

export function courtCountLabel(n: number): string {
  return `${n} ${n === 1 ? "court" : "courts"}`;
}

/** Great-circle distance in miles. */
export function milesBetween(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatMiles(mi: number): string {
  if (mi < 0.1) return "< 0.1 mi";
  return `${mi < 10 ? mi.toFixed(1) : Math.round(mi)} mi`;
}

export function toSummary(f: Facility): FacilitySummary {
  return {
    id: f.id,
    slug: f.slug,
    name: f.name,
    access: f.access,
    city: f.city,
    state: f.state,
    lat: f.lat,
    lng: f.lng,
    court_count: f.court_count,
    lighted_count: f.lighted_count,
  };
}

export function directionsUrl(f: Pick<Facility, "lat" | "lng">): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lng}`;
}
