import Link from "next/link";
import { Suspense } from "react";
import { getProfile, currentUserId } from "@/lib/players";
import { accountsEnabled } from "@/lib/supabase-server";
import { Avatar } from "./players/PlayerCard";

export default function SiteHeader() {
  const accounts = accountsEnabled();
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4">
      <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-gray-900">
        <span aria-hidden className="text-xl">🎾</span>
        <span>Grow the Game</span>
      </Link>
      <nav className="flex items-center gap-4 text-sm text-gray-600">
        <Link href="/" className="hover:text-gray-900">
          Find courts
        </Link>
        {accounts && (
          <Link href="/players" className="hover:text-gray-900">
            Find players
          </Link>
        )}
        <a
          href="https://github.com/brian12346/growthegame"
          className="hidden hover:text-gray-900 sm:inline"
          target="_blank"
          rel="noreferrer"
        >
          Contribute
        </a>
        {accounts && (
          <Suspense fallback={<span className="w-8" />}>
            <Account />
          </Suspense>
        )}
      </nav>
    </header>
  );
}

async function Account() {
  const me = await currentUserId();
  if (!me) {
    return (
      <Link href="/signin" className="rounded-full bg-green-700 px-3 py-1 font-semibold text-white hover:bg-green-800">
        Sign in
      </Link>
    );
  }
  const profile = await getProfile(me).catch(() => null);
  return (
    <Link href="/profile" title="Your profile" className="flex items-center">
      <span className="sr-only">Your profile</span>
      <span className="scale-75">
        <Avatar name={profile?.display_name ?? "?"} />
      </span>
    </Link>
  );
}
