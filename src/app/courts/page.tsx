import type { Metadata } from "next";
import { Suspense } from "react";
import CourtFinder, { type StartArea, type View } from "@/components/CourtFinder";
import { usingSampleData } from "@/lib/data";
import { ipLocation } from "@/lib/geo-ip";
import { nearestPlace } from "@/lib/places";
import { DEFAULT_RADIUS, RADIUS_CHOICES, type Radius } from "@/lib/types";

export const metadata: Metadata = {
  title: "Find tennis courts near you",
  description:
    "A free map of public tennis courts across the USA. Search a city or zip, pick how far you'll travel, and see every court nearby.",
  alternates: { canonical: "/courts" },
};

const USA = { lat: 39.5, lng: -98.35, zoom: 3.6 };
const PROVIDENCE = { lat: 41.824, lng: -71.4128, label: "Providence, RI" };

export default function CourtsPage(props: PageProps<"/courts">) {
  return (
    <main className="flex h-[calc(100dvh-3.5rem)] flex-col">
      <h1 className="sr-only">Find tennis courts near you</h1>
      <Suspense fallback={<div className="flex-1 animate-pulse bg-gray-100" />}>
        <Finder searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/**
 * The map always searches a circle around one place. It comes from the link:
 *   /courts?q=Providence%2C+RI&lat=41.82&lng=-71.41&r=5   a place and radius
 *   /courts?near=me                                         ask for location
 *   add view=clubs to show only clubs and places you can join
 * and otherwise from the visitor's approximate (IP) location, if the host
 * provides one. With neither, the map asks where you play.
 */
async function Finder({ searchParams }: { searchParams: PageProps<"/courts">["searchParams"] }) {
  const params = await searchParams;
  const sampleMode = usingSampleData();
  const view: View = one(params.view) === "clubs" ? "clubs" : "courts";

  const r = Number(one(params.r));
  const radius: Radius = (RADIUS_CHOICES as readonly number[]).includes(r)
    ? (r as Radius)
    : view === "clubs"
      ? 10
      : DEFAULT_RADIUS;

  let start: StartArea | null = null;
  const lat = Number(one(params.lat));
  const lng = Number(one(params.lng));
  if (
    one(params.lat) &&
    one(params.lng) &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  ) {
    const label = one(params.q)?.slice(0, 80) || nearestPlace(lat, lng)?.label || "this spot";
    start = { lat, lng, label, approximate: false };
  } else if (one(params.near) !== "me") {
    if (sampleMode) {
      // The sample data only covers Rhode Island.
      start = { ...PROVIDENCE, approximate: false };
    } else {
      const ip = await ipLocation();
      if (ip) {
        const label =
          ip.city && ip.region ? `${ip.city}, ${ip.region}` : nearestPlace(ip.lat, ip.lng)?.label;
        start = {
          lat: ip.lat,
          lng: ip.lng,
          label: label ?? "you",
          approximate: true,
        };
      }
    }
  }

  return (
    <CourtFinder
      start={start}
      radius={radius}
      fallbackView={USA}
      sampleMode={sampleMode}
      locateOnLoad={one(params.near) === "me"}
      view={view}
    />
  );
}
