"use client";

import { useEffect, useState, useTransition } from "react";
import SearchBox from "@/components/SearchBox";
import { addHomeCourt } from "@/app/profile/actions";
import { COURT_ACCESS, type CourtAccess } from "@/lib/player-options";
import type { NearbyCourt } from "@/lib/data";

export interface Origin {
  lat: number;
  lng: number;
  label: string;
}

type Picked = { id: number; label: string; sublabel: string };

const ACCESS_HINTS: Record<CourtAccess, string> = {
  member: "I belong to this club or community",
  guest: "I play here as someone's guest or pay per visit",
  public: "Anyone can play here",
};

/**
 * Find a court near you (by name or just what's closest), then say whether
 * you're a member, a guest, or it's a public court. Built for phones: big
 * tap targets and results shown in the page, not in a dropdown.
 */
export default function HomeCourtPicker({
  disabled,
  origin: initialOrigin,
}: {
  disabled?: boolean;
  origin: Origin | null;
}) {
  const [origin, setOrigin] = useState<Origin | null>(initialOrigin);
  const [changingArea, setChangingArea] = useState(!initialOrigin);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NearbyCourt[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [listed, setListed] = useState(true);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!origin) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          lat: String(origin.lat),
          lng: String(origin.lng),
          q: query.trim(),
        });
        const res = await fetch(`/api/courts/near?${params}`, { signal: controller.signal });
        if (res.ok) setResults(((await res.json()) as { results: NearbyCourt[] }).results);
      } catch {
        /* aborted or offline */
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [origin, query]);

  if (disabled) {
    return <p className="text-sm text-gray-500">You have 5 home courts. Remove one to add another.</p>;
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) {
      setMessage("Your browser can't share your location. Type a city or ZIP instead.");
      return;
    }
    setLocating(true);
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: "your location" });
        setChangingArea(false);
      },
      () => {
        setLocating(false);
        setMessage("Couldn't get your location. Type a city or ZIP instead.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  function add(access: CourtAccess) {
    if (!picked) return;
    setMessage(null);
    start(async () => {
      const res = await addHomeCourt(picked.id, access, listed);
      if (res.error) setMessage(res.error);
      else {
        setMessage(`Added ${picked.label}.`);
        setPicked(null);
        setQuery("");
      }
    });
  }

  if (picked) {
    return (
      <div className="rounded-xl border border-green-700 bg-green-50/50 p-4">
        <p className="font-medium text-gray-900">{picked.label}</p>
        <p className="text-sm text-gray-500">{picked.sublabel}</p>
        <label className="mt-4 flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={listed}
            onChange={(e) => setListed(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-green-700"
          />
          <span>
            <span className="font-medium text-gray-900">Let other players find me here</span>
            <span className="block text-gray-500">Great for meeting people from your club. Turn off to keep it to yourself.</span>
          </span>
        </label>
        <p className="mt-4 text-sm font-medium text-gray-800">How do you play here?</p>
        <div className="mt-2 grid gap-2">
          {(Object.keys(COURT_ACCESS) as CourtAccess[]).map((a) => (
            <button
              key={a}
              type="button"
              disabled={pending}
              onClick={() => add(a)}
              className="rounded-lg border border-gray-300 bg-white px-4 py-3 text-left hover:border-green-700 disabled:opacity-50"
            >
              <span className="block font-semibold text-gray-900">{COURT_ACCESS[a]}</span>
              <span className="block text-sm text-gray-500">{ACCESS_HINTS[a]}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPicked(null)}
          className="mt-3 py-2 text-sm text-gray-600 hover:underline"
        >
          {pending ? "Adding…" : "Back"}
        </button>
        {message && <p className="mt-2 text-sm text-red-700" role="alert">{message}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {changingArea || !origin ? (
        <div className="space-y-2 rounded-xl border border-gray-200 p-4">
          <p className="text-sm font-medium text-gray-800">Where do you play?</p>
          <button
            type="button"
            onClick={useMyLocation}
            className="w-full rounded-full border border-green-700 px-4 py-2.5 font-semibold text-green-800 hover:bg-green-50"
          >
            {locating ? "Finding you…" : "📍 Use my location"}
          </button>
          <p className="text-center text-xs text-gray-400">or</p>
          <SearchBox
            onPick={(r) => {
              if (r.kind === "place") {
                setOrigin({ lat: r.lat, lng: r.lng, label: r.label });
                setChangingArea(false);
              } else {
                setPicked({ id: r.id, label: r.label, sublabel: r.sublabel });
              }
            }}
          />
          {origin && (
            <button type="button" onClick={() => setChangingArea(false)} className="text-sm text-gray-600 hover:underline">
              Cancel
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-600">
            Courts near <span className="font-medium text-gray-900">{origin.label}</span> ·{" "}
            <button type="button" onClick={() => setChangingArea(true)} className="text-green-700 underline">
              change
            </button>
          </p>
          <label className="block">
            <span className="sr-only">Court name</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by name (park, school, club)"
              autoComplete="off"
              enterKeyHint="search"
              className="w-full rounded-full border border-gray-300 bg-white px-4 py-2.5 text-base shadow-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-600/30"
            />
          </label>
          <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200" aria-busy={loading}>
            {results === null || (loading && results.length === 0) ? (
              <li className="px-4 py-3 text-sm text-gray-500">Looking for courts…</li>
            ) : results.length === 0 ? (
              <li className="px-4 py-3 text-sm text-gray-500">
                No courts{query.trim() ? ` named "${query.trim()}"` : ""} within 25 miles. Try another name or area.
              </li>
            ) : (
              results.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setPicked({ id: c.id, label: c.label, sublabel: c.sublabel })}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-green-50"
                  >
                    <span>
                      <span className="block font-medium text-gray-900">{c.label}</span>
                      <span className="block text-sm text-gray-500">
                        {c.sublabel}
                        {c.court_count > 0 && ` · ${c.court_count} ${c.court_count === 1 ? "court" : "courts"}`}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm text-gray-500">{c.miles} mi</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </>
      )}
      {message && (
        <p className="text-sm text-gray-600" aria-live="polite">
          {message}
        </p>
      )}
    </div>
  );
}
