import Link from "next/link";
import Logo from "@/components/brand/Logo";
import { accountsEnabled } from "@/lib/supabase-server";

export default function SiteFooter() {
  return (
    <footer className="bg-court text-white/70">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 text-sm md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo tone="dark" className="text-xl" markClassName="h-9 w-9" />
          <p className="mt-3 max-w-sm">
            One mission: get more people playing tennis. Free, open source, and built by the people who play.
          </p>
        </div>
        <div>
          <p className="font-semibold text-white">Play</p>
          <ul className="mt-2 space-y-1.5">
            <li><Link href="/courts" className="hover:text-optic">Find courts</Link></li>
            {accountsEnabled() && (
              <li><Link href="/players" className="hover:text-optic">Find players</Link></li>
            )}
            <li><Link href="/#mission" className="hover:text-optic">Our mission</Link></li>
            <li><Link href="/brand" className="hover:text-optic">Brand kit</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-white">Build</p>
          <ul className="mt-2 space-y-1.5">
            <li>
              <a href="https://github.com/brian12346/growthegame" className="hover:text-optic">
                Code on GitHub
              </a>
            </li>
            <li>
              <a href="https://www.openstreetmap.org" className="hover:text-optic">
                Fix a court on OpenStreetMap
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-4 text-xs text-white/50">
          <p>Open source under the Apache 2.0 license. Court data © OpenStreetMap contributors.</p>
          <nav className="flex gap-4">
            <Link href="/privacy" className="hover:text-optic">Privacy</Link>
            <Link href="/terms" className="hover:text-optic">Terms</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
