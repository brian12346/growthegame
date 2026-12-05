import Link from "next/link";
import { Suspense } from "react";
import Logo from "@/components/brand/Logo";
import { getProfile, currentUserId } from "@/lib/players";
import { accountsEnabled } from "@/lib/supabase-server";
import { Avatar } from "./players/PlayerCard";

export default function SiteHeader() {
  const accounts = accountsEnabled();
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-court/10 bg-white px-4">
      <Link href="/" aria-label="Grow the Game home" className="text-lg">
        <Logo markClassName="h-10 w-10" />
      </Link>
      <nav className="flex items-center gap-4 text-sm font-medium text-ink/70">
        <Link href="/courts" className="hover:text-court">
          Find courts
        </Link>
        {accounts && (
          <Link href="/players" className="hover:text-court">
            Find players
          </Link>
        )}
        <Link href="/#mission" className="hidden hover:text-court md:inline">
          Our mission
        </Link>
        <a
          href="https://github.com/brian12346/growthegame"
          className="hidden hover:text-court sm:inline"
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
      <Link href="/signin" className="rounded-full bg-court px-3 py-1 font-semibold text-white hover:bg-court-700">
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
