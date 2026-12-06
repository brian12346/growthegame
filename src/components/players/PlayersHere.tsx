import Link from "next/link";
import { addHomeCourtFromCourtPage, removeHomeCourt } from "@/app/profile/actions";
import { COURT_ACCESS } from "@/lib/player-options";
import { currentUserId, getHomeCourts, getPlayersAtFacility, getProfile } from "@/lib/players";
import { accountsEnabled } from "@/lib/supabase-server";
import PlayerCard from "./PlayerCard";

/** "Players who play here" on a court page. Reads the session, so render it inside <Suspense>. */
export default async function PlayersHere({ facilityId, slug }: { facilityId: number; slug: string }) {
  if (!accountsEnabled()) return null;
  const me = await currentUserId();

  if (!me) {
    return (
      <Section>
        <p className="text-sm text-gray-600">
          Looking for someone to hit with here?{" "}
          <Link href={`/signin?next=/courts/${slug}`} className="font-semibold text-green-700 underline">
            Sign in
          </Link>{" "}
          to see players who call this court home.
        </p>
      </Section>
    );
  }

  const [profile, players, mine] = await Promise.all([
    getProfile(me),
    getPlayersAtFacility(facilityId, me),
    getHomeCourts(me),
  ]);
  const myCourt = mine.find((c) => c.facility_id === facilityId);
  const isHome = !!myCourt;

  return (
    <Section>
      {players.length === 0 ? (
        <p className="text-sm text-gray-600">Nobody has picked this as their home court yet.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {players.map((p) => (
            <li key={p.id}>
              <PlayerCard {...p} />
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 text-sm">
        {!profile ? (
          <Link href="/profile" className="font-semibold text-green-700 underline">
            Set up your player profile
          </Link>
        ) : isHome ? (
          <form action={removeHomeCourt} className="flex items-center gap-3 text-gray-600">
            <span>✓ This is one of your home courts{myCourt?.listed === false ? " (hidden from other players)" : ""}.</span>
            <input type="hidden" name="facility_id" value={facilityId} />
            <button className="hover:text-red-700 hover:underline">Remove</button>
          </form>
        ) : mine.length < 5 ? (
          <form action={addHomeCourtFromCourtPage}>
            <input type="hidden" name="facility_id" value={facilityId} />
            <input type="hidden" name="slug" value={slug} />
            <p className="font-medium text-gray-800">Play here? Add it as a home court. How do you play here?</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {Object.entries(COURT_ACCESS).map(([value, label]) => (
                <button
                  key={value}
                  name="access"
                  value={value}
                  className="rounded-full border border-green-700 px-4 py-2 font-semibold text-green-800 hover:bg-green-50"
                >
                  {label}
                </button>
              ))}
            </div>
          </form>
        ) : null}
      </div>
    </Section>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  return (
    <section id="players" className="mt-10 scroll-mt-20">
      <h2 className="text-lg font-semibold">Players who play here</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}
