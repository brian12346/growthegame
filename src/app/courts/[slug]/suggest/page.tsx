import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CourtFields, { NoteField } from "@/components/suggest/CourtFields";
import SignInToSuggest from "@/components/suggest/SignInToSuggest";
import { getCourtsForFacility, getFacilityBySlug } from "@/lib/data";
import { displayName, placeLine } from "@/lib/facility";
import { currentUserId } from "@/lib/players";
import { SURFACES, type SuggestedChanges } from "@/lib/suggestion-options";
import { myPendingCount } from "@/lib/suggestions";
import { accountsEnabled } from "@/lib/supabase-server";
import type { Facility } from "@/lib/types";
import { suggestEdit } from "../../suggest-actions";

export const metadata: Metadata = { title: "Suggest an edit", robots: { index: false } };

export default function SuggestPage(props: PageProps<"/courts/[slug]/suggest">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-gray-100" />}>
        <Suggest params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

const ERRORS: Record<string, string> = {
  empty: "Change at least one detail, or tell us what's wrong in the note.",
  limit: "Thanks for all the help! You've hit today's limit. Please send more tomorrow.",
  save: "Sending didn't work. Please try again.",
};

/** What we know now, in the form's terms. */
function currentValues(f: Facility): SuggestedChanges {
  const surface = f.surfaces?.find((s) => s in SURFACES) as keyof typeof SURFACES | undefined;
  return {
    name: f.name ?? undefined,
    access: f.access === "unknown" ? undefined : f.access,
    court_count: f.court_count,
    lighted_count: f.lighted_count ?? undefined,
    surface,
    fee: f.fee === "no" ? "free" : f.fee === "yes" ? "paid" : undefined,
    hours: f.hours ?? undefined,
    booking: f.play_policy === "members_only" ? "members_only" : undefined,
    reservation_url: f.reservation_url ?? undefined,
    website: f.website ?? undefined,
    phone: f.phone ?? undefined,
  };
}

async function Suggest({
  params,
  searchParams,
}: {
  params: PageProps<"/courts/[slug]/suggest">["params"];
  searchParams: PageProps<"/courts/[slug]/suggest">["searchParams"];
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const f = await getFacilityBySlug(slug);
  if (!f) notFound();
  const here = `/courts/${f.slug}/suggest`;
  const osm = (await getCourtsForFacility(f.id))[0];
  const osmEditUrl = osm
    ? `https://www.openstreetmap.org/edit?${osm.osm_type}=${osm.osm_id}`
    : `https://www.openstreetmap.org/edit#map=19/${f.lat}/${f.lng}`;

  const accounts = accountsEnabled();
  const me = accounts ? await currentUserId() : null;
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : undefined;

  return (
    <>
      <Link href={`/courts/${f.slug}`} className="text-sm text-sprout hover:underline">
        ← Back to {displayName(f)}
      </Link>
      <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink">Suggest an edit</h1>
      <p className="mt-1 text-gray-600">
        {displayName(f)}
        {placeLine(f) ? ` · ${placeLine(f)}` : ""}
      </p>
      <p className="mt-3 text-sm text-gray-600">
        Our court map is open data, built by players. Fix anything that&apos;s wrong or missing and a
        volunteer will check it before it goes live.
      </p>

      {sp.thanks ? (
        <div role="status" className="mt-6 rounded-xl bg-sprout/10 p-5 text-sm text-ink">
          <p className="font-semibold">Thanks! Your suggestion is in the review queue.</p>
          <p className="mt-1 text-gray-700">
            We check each one before it goes on the map, usually within a few days.
          </p>
          <div className="mt-3 flex gap-4">
            <Link href={`/courts/${f.slug}`} className="font-semibold text-sprout hover:underline">
              Back to the court
            </Link>
            <Link href="/courts" className="font-semibold text-sprout hover:underline">
              Back to the map
            </Link>
          </div>
        </div>
      ) : !me ? (
        <div className="mt-6">
          <SignInToSuggest accounts={accounts} next={here} osmEditUrl={osmEditUrl} />
        </div>
      ) : (
        <SuggestForm f={f} error={error} pending={await myPendingCount(f.id)} />
      )}
    </>
  );
}

function SuggestForm({ f, error, pending }: { f: Facility; error?: string; pending: number }) {
  return (
    <form action={suggestEdit} className="mt-6 space-y-8">
      <input type="hidden" name="slug" value={f.slug} />
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
      )}
      {pending > 0 && (
        <p className="rounded-lg bg-chalk px-4 py-3 text-sm text-gray-700">
          You already have {pending} {pending === 1 ? "suggestion" : "suggestions"} for this court waiting for
          review. Thanks!
        </p>
      )}

      <CourtFields current={currentValues(f)} />

      <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-4 text-sm has-[:checked]:border-clay has-[:checked]:bg-clay/5">
        <input type="checkbox" name="closed" className="mt-0.5 h-4 w-4 accent-clay" />
        <span>
          <span className="font-semibold text-ink">These courts are gone or permanently closed</span>
          <span className="block text-gray-600">
            Torn out, converted to something else, or never were tennis courts. Tell us what you saw below.
          </span>
        </span>
      </label>

      <NoteField placeholder="Anything we should know, or how you know (e.g. I play here every week; sign at the gate)." />

      <div className="flex items-center gap-4">
        <button type="submit" className="rounded-full bg-court px-5 py-2.5 font-semibold text-white hover:bg-court-700">
          Send suggestion
        </button>
        <Link href={`/courts/${f.slug}`} className="text-sm text-gray-600 hover:underline">Cancel</Link>
      </div>
      <p className="text-xs text-gray-500">
        Suggestions are reviewed before they appear and become part of our open court data. Please share
        what you know firsthand or from the court&apos;s own website, not copied from other maps.
      </p>
    </form>
  );
}
