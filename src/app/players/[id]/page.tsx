import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import AccountsOff from "@/components/players/AccountsOff";
import { Avatar } from "@/components/players/PlayerCard";
import { displayName } from "@/lib/facility";
import { AVAILABILITY, PLAYS, REPORT_REASONS, ntrpLabel } from "@/lib/player-options";
import { getHomeCourts, getProfile, requireUserId } from "@/lib/players";
import { accountsEnabled } from "@/lib/supabase-server";
import { blockPlayer, reportPlayer } from "../actions";

export const metadata: Metadata = { title: "Player", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PlayerPage(props: PageProps<"/players/[id]">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
      <Link href="/players" className="text-sm text-green-700 hover:underline">
        ← All players
      </Link>
      <Suspense fallback={<div className="mt-4 h-64 animate-pulse rounded-xl bg-gray-100" />}>
        <Player params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Player({
  params,
  searchParams,
}: {
  params: PageProps<"/players/[id]">["params"];
  searchParams: PageProps<"/players/[id]">["searchParams"];
}) {
  if (!accountsEnabled()) return <div className="mt-4"><AccountsOff /></div>;
  const { id } = await params;
  const me = await requireUserId(`/players/${id}`);
  if (!UUID.test(id)) notFound();
  const sp = await searchParams;

  // Hidden, blocked and missing profiles all look the same: not found.
  const [p, courts] = await Promise.all([getProfile(id), getHomeCourts(id)]);
  if (!p) notFound();
  const mine = id === me;

  return (
    <article className="mt-4">
      {sp.reported && (
        <p role="status" className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-900">
          Thanks, we got your report and will look into it.
        </p>
      )}
      {sp.error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          Something went wrong. Please try again.
        </p>
      )}
      <header className="flex items-center gap-4">
        <Avatar name={p.display_name} url={p.avatar_url} size="lg" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{p.display_name}</h1>
          <p className="text-green-800">{ntrpLabel(p.ntrp)}</p>
        </div>
      </header>

      {p.bio && <p className="mt-5 whitespace-pre-line text-gray-800">{p.bio}</p>}

      <dl className="mt-6 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white text-sm">
        <Row label="Likes to play" value={p.plays.map((x) => PLAYS[x]).join(", ")} />
        <Row label="Usually free" value={p.availability.map((x) => AVAILABILITY[x]).join(", ")} />
        <div className="flex justify-between gap-4 px-4 py-3">
          <dt className="text-gray-500">Home courts</dt>
          <dd className="text-right">
            {courts.length === 0 ? (
              <span className="text-gray-400">None yet</span>
            ) : (
              <ul className="space-y-1">
                {courts.map((c) => (
                  <li key={c.facility_id}>
                    <Link href={`/courts/${c.slug}`} className="font-medium text-gray-900 hover:underline">
                      {displayName(c)}
                    </Link>
                    <span className="text-gray-500"> · {c.city ?? c.state}</span>
                  </li>
                ))}
              </ul>
            )}
          </dd>
        </div>
      </dl>

      {mine ? (
        <p className="mt-6 text-sm text-gray-600">
          This is how other players see you.{" "}
          <Link href="/profile" className="font-semibold text-green-700 underline">Edit profile</Link>
        </p>
      ) : (
        <>
          <p className="mt-6 rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray-600">
            Messaging other players is coming soon. For now, look for {p.display_name} at
            their home courts.
          </p>

          <details className="mt-8 border-t border-gray-200 pt-4 text-sm">
            <summary className="cursor-pointer text-gray-500 hover:text-gray-800">Block or report</summary>
            <div className="mt-4 space-y-6">
              <form action={blockPlayer} className="space-y-2">
                <input type="hidden" name="player_id" value={id} />
                <p className="text-gray-600">
                  Blocking hides you from each other everywhere on Grow the Game. They
                  aren&apos;t told.
                </p>
                <button className="rounded-full border border-gray-300 px-4 py-1.5 font-semibold hover:bg-gray-50">
                  Block {p.display_name}
                </button>
              </form>

              <form action={reportPlayer} className="space-y-3">
                <input type="hidden" name="player_id" value={id} />
                <label htmlFor="reason" className="block font-medium text-gray-800">
                  Report this player
                </label>
                <select id="reason" name="reason" required defaultValue="" className="w-full rounded-lg border border-gray-300 px-3 py-2">
                  <option value="" disabled>Choose a reason</option>
                  {Object.entries(REPORT_REASONS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
                <textarea
                  name="details"
                  rows={3}
                  maxLength={1000}
                  placeholder="Anything that helps us understand (optional)"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="also_block" defaultChecked className="accent-green-700" />
                  Also block them
                </label>
                <button className="rounded-full bg-red-700 px-4 py-1.5 font-semibold text-white hover:bg-red-800">
                  Send report
                </button>
              </form>
            </div>
          </details>
        </>
      )}
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3">
      <dt className="text-gray-500">{label}</dt>
      <dd className={value ? "text-right font-medium text-gray-900" : "text-gray-400"}>{value || "Not set"}</dd>
    </div>
  );
}
