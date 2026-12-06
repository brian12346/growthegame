import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import MiniMap from "@/components/MiniMap";
import PlayersHere from "@/components/players/PlayersHere";
import {
  getCourtsForFacility,
  getFacilityBySlug,
  getFeaturedSlugs,
  getNearbyFacilities,
} from "@/lib/data";
import {
  ACCESS_COLORS,
  ACCESS_LABELS,
  courtCountLabel,
  directionsUrl,
  displayName,
  formatMiles,
  placeLine,
} from "@/lib/facility";
import type { Facility } from "@/lib/types";

// Prerender the biggest facilities at build time. Every other court page is
// rendered on its first visit and then cached.
export async function generateStaticParams() {
  const slugs = await getFeaturedSlugs();
  return (slugs.length ? slugs : ["placeholder"]).map((slug) => ({ slug }));
}

export async function generateMetadata(props: PageProps<"/courts/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const f = await getFacilityBySlug(slug);
  if (!f) return { title: "Court not found" };
  const name = displayName(f);
  const where = placeLine(f);
  return {
    title: where && f.name ? `${name}, ${where}` : name,
    description: `${courtCountLabel(f.court_count)} at ${name}${where ? ` in ${where}` : ""}. Hours, surfaces, lights and directions.`,
    alternates: { canonical: `/courts/${f.slug}` },
  };
}

export default function CourtPage(props: PageProps<"/courts/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 md:py-10">
      <Link href="/courts" className="text-sm text-sprout hover:underline">
        ← Back to the map
      </Link>
      <Suspense fallback={<CourtSkeleton />}>
        <CourtDetails params={props.params} />
      </Suspense>
    </main>
  );
}

async function CourtDetails({ params }: { params: PageProps<"/courts/[slug]">["params"] }) {
  const { slug } = await params;
  const f = await getFacilityBySlug(slug);
  if (!f) notFound();

  return (
    <article className="mt-4">
      <header>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
          style={{ background: ACCESS_COLORS[f.access] }}
        >
          {ACCESS_LABELS[f.access]}
        </span>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">{displayName(f)}</h1>
        <p className="mt-1 text-gray-600">
          {[f.address, placeLine(f), f.zip].filter(Boolean).join(" · ")}
        </p>
      </header>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <MiniMap lat={f.lat} lng={f.lng} color={ACCESS_COLORS[f.access]} />
          <div className="flex flex-wrap gap-2">
            <a
              href={directionsUrl(f)}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800"
            >
              Get directions
            </a>
            {f.reservation_url && (
              <a
                href={f.reservation_url}
                target="_blank"
                rel="noreferrer nofollow"
                className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
              >
                Reserve a court
              </a>
            )}
            {f.website && (
              <a
                href={f.website}
                target="_blank"
                rel="noreferrer nofollow"
                className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
              >
                Website
              </a>
            )}
          </div>
        </div>

        <Facts f={f} />
      </div>

      <Suspense fallback={null}>
        <PlayersHere facilityId={f.id} slug={f.slug} />
      </Suspense>

      <Suspense fallback={null}>
        <Nearby f={f} />
      </Suspense>

      <Suspense fallback={null}>
        <SourceNote f={f} />
      </Suspense>
    </article>
  );
}

function Facts({ f }: { f: Facility }) {
  const rows: [string, string | null][] = [
    ["Courts", String(f.court_count)],
    ["Hours", f.hours ?? null],
    ["Lighted", f.lighted_count == null ? null : `${f.lighted_count} of ${f.court_count}`],
    ["Indoor", f.indoor_count == null ? null : `${f.indoor_count} of ${f.court_count}`],
    ["Surface", f.surfaces?.length ? f.surfaces.map(capitalize).join(", ") : null],
    ["Fee", f.fee == null ? null : f.fee === "no" ? "Free" : f.fee === "yes" ? "Yes" : f.fee],
    ["Getting a court", PLAY_POLICY[f.play_policy ?? ""] ?? (f.reservation_url ? "Reservations online" : null)],
    ["Run by", f.operator],
    ["Phone", f.phone],
  ];
  return (
    <div>
    <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 px-4 py-3 text-sm">
          <dt className="text-gray-500">{label}</dt>
          <dd className={value ? "text-right font-medium text-gray-900" : "text-gray-400"}>
            {value ?? "Unknown"}
          </dd>
        </div>
      ))}
    </dl>
    <p className="mt-3 text-sm text-gray-600">
      Know something we don&apos;t?{" "}
      <Link href={`/courts/${f.slug}/suggest`} className="font-semibold text-sprout hover:underline">
        Suggest an edit
      </Link>
    </p>
    </div>
  );
}

const PLAY_POLICY: Record<string, string> = {
  free: "Free, just show up",
  day_pass: "Day pass available",
  members_only: "Members only",
};

async function Nearby({ f }: { f: Facility }) {
  const nearby = await getNearbyFacilities(f);
  if (nearby.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">Other courts nearby</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {nearby.map((n) => (
          <li key={n.id}>
            <Link
              href={`/courts/${n.slug}`}
              className="block rounded-xl border border-gray-200 p-3 hover:border-green-600"
            >
              <span className="block font-medium text-gray-900">{displayName(n)}</span>
              <span className="block text-sm text-gray-600">
                {courtCountLabel(n.court_count)} · {ACCESS_LABELS[n.access]} ·{" "}
                {formatMiles(n.miles)} away
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function SourceNote({ f }: { f: Facility }) {
  const courts = await getCourtsForFacility(f.id);
  const osm = courts[0];
  return (
    <p className="mt-10 border-t border-gray-200 pt-4 text-xs text-gray-500">
      Court data from{" "}
      <a href="https://www.openstreetmap.org/copyright" className="underline" target="_blank" rel="noreferrer">
        OpenStreetMap contributors
      </a>
      .{" "}
      {osm ? (
        <>
          Something wrong or missing?{" "}
          <Link href={`/courts/${f.slug}/suggest`} className="underline">
            Suggest an edit
          </Link>
          , or{" "}
          <a
            href={`https://www.openstreetmap.org/edit?${osm.osm_type}=${osm.osm_id}`}
            className="underline"
            target="_blank"
            rel="noreferrer"
          >
            fix it on OpenStreetMap
          </a>{" "}
          and it will show up here after the next data refresh.
        </>
      ) : (
        <>
          Something wrong or missing?{" "}
          <Link href={`/courts/${f.slug}/suggest`} className="underline">
            Suggest an edit
          </Link>
          , or{" "}
          <a
            href={`https://www.openstreetmap.org/edit#map=18/${f.lat}/${f.lng}`}
            className="underline"
            target="_blank"
            rel="noreferrer"
          >
            fix it on OpenStreetMap
          </a>
          .
        </>
      )}
    </p>
  );
}

function CourtSkeleton() {
  return (
    <div className="mt-4 animate-pulse space-y-4" aria-hidden>
      <div className="h-5 w-20 rounded-full bg-gray-200" />
      <div className="h-8 w-2/3 rounded bg-gray-200" />
      <div className="h-4 w-1/2 rounded bg-gray-200" />
      <div className="h-64 rounded-xl bg-gray-100" />
    </div>
  );
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");
}
