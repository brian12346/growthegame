import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AccountsOff from "@/components/players/AccountsOff";
import HomeCourtPicker from "@/components/players/HomeCourtPicker";
import PhotoPicker from "@/components/players/PhotoPicker";
import { displayName } from "@/lib/facility";
import { AVAILABILITY, COURT_ACCESS, NTRP_HINTS, NTRP_LEVELS, PLAYS } from "@/lib/player-options";
import { getBlockedPlayers, getHomeCourts, getMyAddress, getProfile, requireUserId } from "@/lib/players";
import { safeNext } from "@/lib/safe-next";
import { accountsEnabled } from "@/lib/supabase-server";
import { signOut } from "../signin/actions";
import { removeHomeCourt, saveAddress, saveProfile, setCourtAccess, setCourtListed, unblockEveryone } from "./actions";
import AutoSubmitSelect from "@/components/players/AutoSubmitSelect";

export const metadata: Metadata = { title: "Your player profile", robots: { index: false } };

export default function ProfilePage(props: PageProps<"/profile">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-gray-100" />}>
        <ProfileEditor searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

const input =
  "w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-600/30";
const chip =
  "flex cursor-pointer items-center gap-2 rounded-full border border-gray-300 px-3 py-1.5 text-sm has-[:checked]:border-green-700 has-[:checked]:bg-green-50 has-[:checked]:text-green-900";

async function ProfileEditor({ searchParams }: { searchParams: PageProps<"/profile">["searchParams"] }) {
  if (!accountsEnabled()) return <AccountsOff />;
  const me = await requireUserId("/profile");
  const sp = await searchParams;
  const [profile, courts, blocked, address] = await Promise.all([
    getProfile(me),
    getHomeCourts(me),
    getBlockedPlayers(me),
    getMyAddress(me),
  ]);
  // Where the court picker starts looking: your address, else your courts.
  const origin = address
    ? { lat: address.lat, lng: address.lng, label: "your address" }
    : courts.length
      ? {
          lat: courts.reduce((s, c) => s + c.lat, 0) / courts.length,
          lng: courts.reduce((s, c) => s + c.lng, 0) / courts.length,
          label: "your home courts",
        }
      : null;
  const welcome = !profile;
  const next = safeNext(sp.next, "");

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {welcome ? "Welcome! Set up your player profile" : "Your player profile"}
          </h1>
          <p className="mt-1 text-gray-600">
            Other signed-in players see your name, level, what you like to play,
            when you&apos;re free and your home courts. Never your email.
          </p>
        </div>
        {profile && (
          <Link href={`/players/${me}`} className="shrink-0 text-sm text-green-700 hover:underline">
            View as others see it
          </Link>
        )}
      </div>

      {sp.saved && (
        <p role="status" className="mt-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-900">
          Saved. <Link href="/players" className="font-semibold underline">Find hitting partners</Link>
        </p>
      )}
      {sp.error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {sp.error === "name" ? "Please add a name." : "Saving didn't work. Please try again."}
        </p>
      )}

      {profile && (
        <div className="mt-6">
          <PhotoPicker name={profile.display_name} url={profile.avatar_url ?? null} />
        </div>
      )}

      <form action={saveProfile} className="mt-6 space-y-6">
        <input type="hidden" name="next" value={welcome ? "" : next} />
        <div>
          <label htmlFor="display_name" className="block text-sm font-medium text-gray-700">
            Name
          </label>
          <input
            id="display_name"
            name="display_name"
            required
            maxLength={40}
            defaultValue={profile?.display_name ?? ""}
            placeholder="First name, or a nickname"
            className={`mt-1 ${input}`}
          />
        </div>

        <div>
          <label htmlFor="ntrp" className="block text-sm font-medium text-gray-700">
            Level (NTRP)
          </label>
          <select id="ntrp" name="ntrp" defaultValue={profile?.ntrp?.toFixed(1) ?? ""} className={`mt-1 ${input}`}>
            <option value="">Not sure yet</option>
            {NTRP_LEVELS.map((l) => (
              <option key={l} value={l.toFixed(1)}>
                {l.toFixed(1)} · {NTRP_HINTS[l.toFixed(1)]}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-gray-500">
            Your best guess is fine.{" "}
            <a
              href="https://www.usta.com/en/home/coach-organize/tennis-tool-center/run-usta-programs/national/understanding-ntrp-ratings.html"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              What do the levels mean?
            </a>
          </p>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-gray-700">I like to play</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {Object.entries(PLAYS).map(([value, label]) => (
              <label key={value} className={chip}>
                <input
                  type="checkbox"
                  name="plays"
                  value={value}
                  defaultChecked={profile?.plays.includes(value as never)}
                  className="accent-green-700"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-medium text-gray-700">Usually free</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {Object.entries(AVAILABILITY).map(([value, label]) => (
              <label key={value} className={chip}>
                <input
                  type="checkbox"
                  name="availability"
                  value={value}
                  defaultChecked={profile?.availability.includes(value as never)}
                  className="accent-green-700"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="bio" className="block text-sm font-medium text-gray-700">
            About you <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <textarea
            id="bio"
            name="bio"
            rows={3}
            maxLength={300}
            defaultValue={profile?.bio ?? ""}
            placeholder="Played in high school, getting back into it. Happy to rally or play sets."
            className={`mt-1 ${input}`}
          />
          <p className="mt-1 text-xs text-gray-500">Please don&apos;t put your phone number or email here.</p>
        </div>

        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="discoverable"
            defaultChecked={profile?.discoverable ?? true}
            className="mt-0.5 accent-green-700"
          />
          <span>
            <span className="font-medium text-gray-900">Show me in partner search</span>
            <span className="block text-gray-500">Turn off to hide your profile from everyone.</span>
          </span>
        </label>

        <button className="rounded-full bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800">
          {welcome ? "Create profile" : "Save profile"}
        </button>
      </form>

      <section className="mt-10 border-t border-gray-200 pt-6">
        <h2 className="text-lg font-semibold">Home courts</h2>
        <p className="mt-1 text-sm text-gray-600">
          Where you like to play, up to 5. Shown courts let other players (like
          people from your club) find you there. Hidden ones are just for you.
          Nobody ever sees your address.
        </p>
        {courts.length > 0 && (
          <ul className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200">
            {courts.map((c) => (
              <li key={c.facility_id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 text-sm">
                <Link href={`/courts/${c.slug}`} className="min-w-0 flex-1 hover:underline">
                  <span className="font-medium text-gray-900">{displayName(c)}</span>
                  <span className="text-gray-500"> · {[c.city, c.state].filter(Boolean).join(", ")}</span>
                </Link>
                <div className="flex items-center gap-3">
                  <form action={setCourtAccess}>
                    <input type="hidden" name="facility_id" value={c.facility_id} />
                    <AutoSubmitSelect
                      name="access"
                      defaultValue={c.access ?? ""}
                      aria-label={`How you play at ${displayName(c)}`}
                      className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm"
                    >
                      <option value="">Member or guest?</option>
                      {Object.entries(COURT_ACCESS).map(([v, l]) => (
                        <option key={v} value={v}>{l}</option>
                      ))}
                    </AutoSubmitSelect>
                  </form>
                  <form action={setCourtListed}>
                    <input type="hidden" name="facility_id" value={c.facility_id} />
                    <input type="hidden" name="listed" value={c.listed ? "false" : "true"} />
                    <button
                      title={c.listed ? "Other players can see you here. Tap to hide." : "Only you can see this. Tap to show."}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${c.listed ? "bg-green-100 text-green-900" : "bg-gray-100 text-gray-600"}`}
                    >
                      {c.listed ? "Shown" : "Hidden"}
                    </button>
                  </form>
                  <form action={removeHomeCourt}>
                    <input type="hidden" name="facility_id" value={c.facility_id} />
                    <button className="py-1.5 text-gray-500 hover:text-red-700">Remove</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4">
          {profile ? (
            <HomeCourtPicker disabled={courts.length >= 5} origin={origin} />
          ) : (
            <p className="text-sm text-gray-500">Create your profile first, then add courts.</p>
          )}
        </div>
      </section>

      {profile && (
        <section id="address" className="mt-10 scroll-mt-20 border-t border-gray-200 pt-6">
          <h2 className="text-lg font-semibold">
            Your address <span className="text-sm font-normal text-gray-400">(optional)</span>
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Only you can see it. We use it to show courts and players near you.
          </p>
          {sp.address === "saved" && (
            <p role="status" className="mt-3 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-900">
              Address saved{address?.area ? ` (${address.area})` : ""}.
            </p>
          )}
          {sp.address === "removed" && (
            <p role="status" className="mt-3 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-900">
              Address removed.
            </p>
          )}
          {sp.address_error && (
            <p role="alert" className="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
              {sp.address_error === "notfound"
                ? "We couldn't find that address. Try the full street address with city and state (US only for now)."
                : "Saving didn't work. Please try again."}
            </p>
          )}
          <form action={saveAddress} className="mt-4 space-y-3">
            <label htmlFor="address-input" className="sr-only">Street address</label>
            <input
              id="address-input"
              name="address"
              maxLength={200}
              defaultValue={address?.address ?? ""}
              autoComplete="street-address"
              placeholder="123 Main St, San Diego, CA 92101"
              className={`${input} text-base`}
            />
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                name="use_as_home"
                defaultChecked={address?.use_as_home ?? false}
                className="mt-0.5 accent-green-700"
              />
              <span>
                <span className="font-medium text-gray-900">I have a court at home, or I play near home</span>
                <span className="block text-gray-500">
                  Partner search will count your home as one of your spots. Players
                  only see your area{address?.area ? ` (${address.area})` : ""} and
                  a rough distance, never the address.
                </span>
              </span>
            </label>
            <div className="flex items-center gap-4">
              <button className="rounded-full bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800">
                Save address
              </button>
              {address && (
                <span className="text-xs text-gray-500">Clear the box and save to remove it.</span>
              )}
            </div>
          </form>
        </section>
      )}

      <section className="mt-10 space-y-3 border-t border-gray-200 pt-6 text-sm text-gray-600">
        {blocked.length > 0 && (
          <form action={unblockEveryone} className="flex items-center gap-3">
            <span>
              You&apos;ve blocked {blocked.length} {blocked.length === 1 ? "player" : "players"}.
            </span>
            <button className="text-green-700 hover:underline">Unblock all</button>
          </form>
        )}
        <form action={signOut}>
          <button className="text-gray-600 hover:text-gray-900 hover:underline">Sign out</button>
        </form>
      </section>
    </>
  );
}
