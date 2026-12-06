import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AccountsOff from "@/components/players/AccountsOff";
import PlayerCard from "@/components/players/PlayerCard";
import PlayerSearch from "@/components/players/PlayerSearch";
import { displayName, formatMiles } from "@/lib/facility";
import { RADIUS_MILES } from "@/lib/player-options";
import { currentUserId, getHomeCourts, getPlayersNear, getProfile } from "@/lib/players";
import { accountsEnabled } from "@/lib/supabase-server";

export const metadata: Metadata = {
  title: "Find hitting partners",
  description: "Find tennis players near you at your level to hit with.",
};

export default function PlayersPage(props: PageProps<"/players">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight">Find hitting partners</h1>
      <p className="mt-1 text-gray-600">Players who call courts near you home, closest first.</p>
      <Suspense fallback={<div className="mt-6 h-64 animate-pulse rounded-xl bg-gray-100" />}>
        <Results searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

function num(v: string | string[] | undefined): number | null {
  const n = typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

async function Results({ searchParams }: { searchParams: PageProps<"/players">["searchParams"] }) {
  if (!accountsEnabled()) return <div className="mt-6"><AccountsOff /></div>;

  const me = await currentUserId();
  if (!me) {
    return (
      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="font-semibold">Sign in to see players near you</h2>
        <p className="mt-1 text-sm text-gray-600">
          Player profiles are only visible to other signed-in players. It&apos;s free,
          takes a minute, and your email stays private.
        </p>
        <Link
          href="/signin?next=/players"
          className="mt-4 inline-block rounded-full bg-green-700 px-5 py-2 font-semibold text-white hover:bg-green-800"
        >
          Sign in or create an account
        </Link>
      </div>
    );
  }

  const sp = await searchParams;
  const [profile, homeCourts] = await Promise.all([getProfile(me), getHomeCourts(me)]);
  if (!profile) {
    return (
      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="font-semibold">Set up your profile first</h2>
        <p className="mt-1 text-sm text-gray-600">Other players need to know a bit about you too.</p>
        <Link href="/profile" className="mt-4 inline-block rounded-full bg-green-700 px-5 py-2 font-semibold text-white">
          Set up my profile
        </Link>
      </div>
    );
  }

  const radius = RADIUS_MILES.find((r) => r === num(sp.r)) ?? 15;
  let lat = num(sp.lat);
  let lng = num(sp.lng);
  let near = typeof sp.near === "string" ? sp.near.slice(0, 80) : null;
  if ((lat == null || lng == null) && homeCourts[0]) {
    ({ lat, lng } = homeCourts[0]);
    near = displayName(homeCourts[0]);
  }
  const sameLevel = sp.level === "near" && profile.ntrp != null;

  const notices = (
    <>
      {sp.blocked && (
        <p role="status" className="mt-4 rounded-lg bg-gray-100 px-4 py-3 text-sm text-gray-800">
          {sp.reported ? "Thanks for the report. We'll review it. " : ""}
          That player is blocked. You won&apos;t see each other anymore.
        </p>
      )}
      {homeCourts.length === 0 && (
        <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Other players can&apos;t find you yet.{" "}
          <Link href="/profile" className="font-semibold underline">Add your home courts</Link>.
        </p>
      )}
    </>
  );

  if (lat == null || lng == null) {
    return (
      <div className="mt-6">
        <PlayerSearch radius={radius} />
        {notices}
        <p className="mt-6 text-gray-600">Search for your city, zip code or a court to see players nearby.</p>
      </div>
    );
  }

  let players = await getPlayersNear(lat, lng, radius);
  if (sameLevel) {
    players = players.filter((p) => p.ntrp != null && Math.abs(p.ntrp - profile.ntrp!) <= 0.5);
  }
  const levelLink = new URLSearchParams(
    Object.entries({ lat: String(lat), lng: String(lng), near: near ?? "", r: String(radius) }),
  );
  if (!sameLevel) levelLink.set("level", "near");

  return (
    <div className="mt-6">
      <PlayerSearch radius={radius} />
      {notices}
      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">
          {players.length === 0 ? "No players" : `${players.length} ${players.length === 1 ? "player" : "players"}`} within{" "}
          {radius} miles of {near ?? "here"}
        </h2>
        {profile.ntrp != null && (
          <Link href={`/players?${levelLink}`} className="text-sm text-green-700 hover:underline">
            {sameLevel ? "Show all levels" : `Only my level (${(profile.ntrp - 0.5).toFixed(1)} to ${(profile.ntrp + 0.5).toFixed(1)})`}
          </Link>
        )}
      </div>
      {players.length === 0 ? (
        <p className="mt-3 text-sm text-gray-600">
          Nobody here yet. Try a wider distance, or share growthegame.tennis with
          people you play with. Every new player makes this better.
        </p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {players.map((p) => (
            <li key={p.id}>
              <PlayerCard
                {...p}
                where={`${p.near_home ? `Plays near home${p.court_city ? ` in ${p.court_city}` : ""}` : `Plays at ${p.court_name ?? `courts in ${p.court_city ?? "the area"}`}`} · ${formatMiles(p.miles)}`}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
