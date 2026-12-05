import type { Metadata } from "next";
import { Suspense } from "react";
import CourtFinder from "@/components/CourtFinder";
import { usingSampleData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Find tennis courts near you",
  description:
    "A free map of public tennis courts across the USA. Search by city or zip, or find the courts nearest you.",
  alternates: { canonical: "/courts" },
};

const USA = { lat: 39.5, lng: -98.35, zoom: 3.6 };
const RHODE_ISLAND = { lat: 41.7, lng: -71.5, zoom: 9 };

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
 * Reads links from the home page search:
 *   /courts?near=me              ask for the user's location
 *   /courts?lat=..&lng=..&z=..   open the map on a place
 */
async function Finder({ searchParams }: { searchParams: PageProps<"/courts">["searchParams"] }) {
  const params = await searchParams;
  const sampleMode = usingSampleData();
  let initialView = sampleMode ? RHODE_ISLAND : USA;

  const lat = Number(one(params.lat));
  const lng = Number(one(params.lng));
  const zoom = Number(one(params.z));
  if (
    one(params.lat) &&
    one(params.lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  ) {
    initialView = { lat, lng, zoom: zoom >= 2 && zoom <= 18 ? zoom : 12 };
  }

  return (
    <CourtFinder
      initialView={initialView}
      sampleMode={sampleMode}
      locateOnLoad={one(params.near) === "me"}
    />
  );
}
