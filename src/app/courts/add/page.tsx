import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import MiniMap from "@/components/MiniMap";
import CourtFields, { NoteField } from "@/components/suggest/CourtFields";
import SignInToSuggest from "@/components/suggest/SignInToSuggest";
import { currentUserId } from "@/lib/players";
import { nearestPlace } from "@/lib/places";
import { accountsEnabled } from "@/lib/supabase-server";
import { suggestNewCourt } from "../suggest-actions";

export const metadata: Metadata = { title: "Add a missing court", robots: { index: false } };

export default function AddCourtPage(props: PageProps<"/courts/add">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-gray-100" />}>
        <AddCourt searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

const ERRORS: Record<string, string> = {
  courts: "Please tell us how many courts there are.",
  limit: "Thanks for all the help! You've hit today's limit. Please send more tomorrow.",
  save: "Sending didn't work. Please try again.",
};

async function AddCourt({ searchParams }: { searchParams: PageProps<"/courts/add">["searchParams"] }) {
  const sp = await searchParams;
  const lat = Number(sp.lat);
  const lng = Number(sp.lng);
  const hasPoint =
    typeof sp.lat === "string" &&
    typeof sp.lng === "string" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;

  if (!hasPoint) {
    return (
      <>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">Add a missing court</h1>
        <p className="mt-2 text-gray-600">
          Open the map, tap <span className="font-semibold">+ Add a missing court</span>, then tap the spot where
          the courts are.
        </p>
        <Link href="/courts" className="mt-4 inline-block rounded-full bg-court px-4 py-2 font-semibold text-white hover:bg-court-700">
          Open the map
        </Link>
      </>
    );
  }

  const here = `/courts/add?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}`;
  const osmEditUrl = `https://www.openstreetmap.org/edit#map=19/${lat}/${lng}`;
  const accounts = accountsEnabled();
  const me = accounts ? await currentUserId() : null;
  const near = nearestPlace(lat, lng);
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : undefined;

  return (
    <>
      <Link href={`/courts?lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}&r=2`} className="text-sm text-sprout hover:underline">
        ← Back to the map
      </Link>
      <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink">Add a missing court</h1>
      <p className="mt-1 text-gray-600">{near ? `Near ${near.label}` : "At the spot you picked"}</p>

      <div className="mt-4">
        <MiniMap lat={lat} lng={lng} color="#2fa66a" />
        <p className="mt-2 text-xs text-gray-500">
          Wrong spot?{" "}
          <Link href={`/courts?lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}&r=1`} className="underline">
            Go back and pick again
          </Link>
          .
        </p>
      </div>

      {sp.thanks ? (
        <div role="status" className="mt-6 rounded-xl bg-sprout/10 p-5 text-sm text-ink">
          <p className="font-semibold">Thanks! We&apos;ll check it and add it to the map.</p>
          <p className="mt-1 text-gray-700">New courts are reviewed by a volunteer, usually within a few days.</p>
          <Link href="/courts" className="mt-3 inline-block font-semibold text-sprout hover:underline">
            Back to the map
          </Link>
        </div>
      ) : !me ? (
        <div className="mt-6">
          <SignInToSuggest accounts={accounts} next={here} osmEditUrl={osmEditUrl} />
        </div>
      ) : (
        <form action={suggestNewCourt} className="mt-6 space-y-8">
          <input type="hidden" name="lat" value={lat} />
          <input type="hidden" name="lng" value={lng} />
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
          )}
          <CourtFields />
          <NoteField placeholder="Anything that helps us find it, e.g. behind the middle school, next to the pool." />
          <button type="submit" className="rounded-full bg-court px-5 py-2.5 font-semibold text-white hover:bg-court-700">
            Send for review
          </button>
        </form>
      )}
    </>
  );
}
