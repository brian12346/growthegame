"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import SearchBox from "./SearchBox";
import type { SearchResult } from "@/lib/types";

/** The home page search: hands off to the court finder at /courts. */
export default function HeroSearch() {
  const router = useRouter();

  function onPick(r: SearchResult) {
    if (r.kind === "facility") {
      router.push(`/courts/${r.slug}`);
    } else {
      const q = new URLSearchParams({
        q: r.sublabel ? `${r.label} (${r.sublabel})` : r.label,
        lat: r.lat.toFixed(4),
        lng: r.lng.toFixed(4),
      });
      router.push(`/courts?${q}`);
    }
  }

  return (
    <div className="flex w-full max-w-xl flex-col gap-3 sm:flex-row">
      <SearchBox onPick={onPick} size="lg" />
      <Link
        href="/courts?near=me"
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-optic px-6 py-4 font-semibold text-court shadow-sm transition hover:bg-white"
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden fill="currentColor">
          <path d="M10 1.5a.75.75 0 0 1 .75.75v1.3a6.5 6.5 0 0 1 5.7 5.7h1.3a.75.75 0 0 1 0 1.5h-1.3a6.5 6.5 0 0 1-5.7 5.7v1.3a.75.75 0 0 1-1.5 0v-1.3a6.5 6.5 0 0 1-5.7-5.7h-1.3a.75.75 0 0 1 0-1.5h1.3a6.5 6.5 0 0 1 5.7-5.7v-1.3A.75.75 0 0 1 10 1.5Zm0 3.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z" />
        </svg>
        Courts near me
      </Link>
    </div>
  );
}
