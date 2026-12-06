import type { Access, BBox, Facility, FacilitySummary } from "./types";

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
    play_policy: f.play_policy ?? null,
  };
}

export function directionsUrl(f: Pick<Facility, "lat" | "lng">): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lng}`;
}

/** The box around a circle of `miles` radius, rounded outward so nearby searches share a cache entry. */
export function bboxAround(c: { lat: number; lng: number }, miles: number): BBox {
  const dLat = miles / 69;
  const dLng = miles / (69 * Math.max(Math.cos((c.lat * Math.PI) / 180), 0.01));
  const down = (n: number) => Math.floor(n * 100) / 100;
  const up = (n: number) => Math.ceil(n * 100) / 100;
  return [down(c.lng - dLng), down(c.lat - dLat), up(c.lng + dLng), up(c.lat + dLat)];
}

/** A circle as a GeoJSON polygon, for drawing the search radius. */
export function circlePolygon(c: { lat: number; lng: number }, miles: number, steps = 96): GeoJSON.Feature<GeoJSON.Polygon> {
  const coords: [number, number][] = [];
  const dLat = miles / 69;
  const dLng = miles / (69 * Math.max(Math.cos((c.lat * Math.PI) / 180), 0.01));
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    coords.push([c.lng + dLng * Math.cos(a), c.lat + dLat * Math.sin(a)]);
  }
  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [coords] } };
}

/** How you get on a court, from play_policy (or a reservation link). */
export function playPolicyLabel(f: Pick<Facility, "play_policy" | "reservation_url">): string | null {
  const labels: Record<string, string> = {
    free: "Free, just show up",
    day_pass: "Day pass available",
    members_only: "Members only",
  };
  return labels[f.play_policy ?? ""] ?? (f.reservation_url ? "Reservations online" : null);
}

export function feeLabel(fee: string | null): string | null {
  if (fee == null) return null;
  if (fee === "no") return "Free";
  if (fee === "yes") return "Costs money";
  return fee;
}

export function surfaceLabel(surfaces: string[] | null): string | null {
  if (!surfaces?.length) return null;
  return surfaces.map((s) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ")).join(", ");
}

/** For the clubs view: how to get in. */
export function joinLabel(f: Pick<Facility, "access" | "play_policy">): string {
  if (f.play_policy === "day_pass") return "Day passes";
  if (f.play_policy === "members_only") return "Members only";
  if (f.play_policy === "free") return "Free to play";
  return "Ask about membership";
}
