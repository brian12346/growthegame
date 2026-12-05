"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CourtMap, { type FlyTarget } from "./CourtMap";
import SearchBox from "./SearchBox";
import {
  ACCESS_COLORS,
  ACCESS_LABELS,
  ALL_ACCESS,
  DEFAULT_ACCESS,
  courtCountLabel,
  displayName,
  formatMiles,
  milesBetween,
  placeLine,
} from "@/lib/facility";
import type { Access, BBox, FacilitySummary, SearchResult } from "@/lib/types";

interface Props {
  initialView: { lat: number; lng: number; zoom: number };
  sampleMode: boolean;
  locateOnLoad?: boolean;
}

type LatLng = { lat: number; lng: number };

const LIST_LIMIT = 50;

export default function CourtFinder({ initialView, sampleMode, locateOnLoad = false }: Props) {
  const [facilities, setFacilities] = useState<FacilitySummary[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<{ bbox: BBox; center: LatLng; zoom: number } | null>(null);
  const [access, setAccess] = useState<Access[]>(DEFAULT_ACCESS);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [flyTo, setFlyTo] = useState<FlyTarget | null>(null);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);

  const onViewChange = useCallback((bbox: BBox, center: LatLng, zoom: number) => {
    setView({ bbox, center, zoom });
  }, []);

  // Load the facilities in view whenever the map moves or filters change.
  useEffect(() => {
    if (!view) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/facilities?bbox=${view.bbox.map((n) => n.toFixed(4)).join(",")}&access=${access.join(",")}`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = (await res.json()) as { facilities: FacilitySummary[]; truncated: boolean };
        setFacilities(body.facilities);
        setTruncated(body.truncated);
        setError(null);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Couldn't load courts. Try moving the map.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [view, access]);

  const origin = userLocation ?? view?.center ?? initialView;
  const sorted = useMemo(
    () =>
      facilities
        .map((f) => ({ ...f, miles: milesBetween(origin, f) }))
        .sort((a, b) => a.miles - b.miles),
    [facilities, origin],
  );
  const selected = facilities.find((f) => f.id === selectedId) ?? null;

  useEffect(() => {
    if (selectedId === null) return;
    listRef.current
      ?.querySelector(`[data-id="${selectedId}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedId]);

  // /courts?near=me (from the home page) asks for the user's location on load.
  useEffect(() => {
    if (locateOnLoad) locate();
    // Run once on load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function locate() {
    if (!navigator.geolocation) {
      setError("Your browser can't share your location. Try searching instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(here);
        setFlyTo({ ...here, zoom: 12, key: Date.now() });
        setLocating(false);
      },
      () => {
        setError("We couldn't get your location. Try searching for your city or zip.");
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  function onPick(r: SearchResult) {
    setUserLocation(null);
    if (r.kind === "place") {
      setSelectedId(null);
      setFlyTo({ lat: r.lat, lng: r.lng, zoom: 12, key: Date.now() });
    } else {
      setFlyTo({ lat: r.lat, lng: r.lng, zoom: 15, key: Date.now() });
    }
  }

  function toggleAccess(a: Access) {
    setAccess((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]));
  }

  const zoomedOut = (view?.zoom ?? initialView.zoom) < 8;

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      {/* Sidebar: search, filters, list */}
      <aside className="order-2 flex min-h-0 flex-1 flex-col md:flex-none border-gray-200 bg-white md:order-1 md:w-[400px] md:border-r">
        <div className="space-y-3 border-b border-gray-200 p-4">
          <div className="flex gap-2">
            <SearchBox onPick={onPick} />
            <button
              type="button"
              onClick={locate}
              disabled={locating}
              className="shrink-0 rounded-full bg-green-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-800 disabled:opacity-60"
            >
              {locating ? "Locating…" : "Near me"}
            </button>
          </div>
          <fieldset>
            <legend className="sr-only">Show courts by access</legend>
            <div className="flex flex-wrap gap-1.5">
              {ALL_ACCESS.map((a) => {
                const on = access.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleAccess(a)}
                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      on
                        ? "border-gray-800 bg-gray-900 text-white"
                        : "border-gray-300 bg-white text-gray-600 hover:border-gray-400"
                    }`}
                  >
                    <span
                      aria-hidden
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ background: ACCESS_COLORS[a] }}
                    />
                    {ACCESS_LABELS[a]}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="px-4 pt-3 pb-1 text-xs text-gray-500" aria-live="polite">
          {loading
            ? "Loading courts…"
            : error
              ? <span className="text-red-600">{error}</span>
              : facilities.length === 0
                ? "No courts in this area yet. Try zooming out or searching another city."
                : `${truncated ? "Showing the largest " : ""}${facilities.length} ${
                    facilities.length === 1 ? "place" : "places"
                  } in view${userLocation ? ", nearest to you first" : ""}`}
          {zoomedOut && !loading && facilities.length > 0 && (
            <span> · Zoom in or search to see courts near you</span>
          )}
        </div>

        <ol ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {sorted.slice(0, LIST_LIMIT).map((f) => (
            <li key={f.id} data-id={f.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedId(f.id);
                  setFlyTo({ lat: f.lat, lng: f.lng, zoom: Math.max(view?.zoom ?? 13, 13), key: Date.now() });
                }}
                className={`flex w-full items-start gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-gray-50 ${
                  f.id === selectedId ? "bg-green-50 ring-1 ring-green-600/40" : ""
                }`}
              >
                <span
                  aria-hidden
                  className="mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: ACCESS_COLORS[f.access] }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-gray-900">
                    {displayName(f)}
                  </span>
                  <span className="block text-xs text-gray-600">
                    {courtCountLabel(f.court_count)}
                    {f.lighted_count ? ` · ${f.lighted_count} lighted` : ""} ·{" "}
                    {ACCESS_LABELS[f.access]}
                  </span>
                  <span className="block text-xs text-gray-500">{placeLine(f)}</span>
                </span>
                <span className="shrink-0 text-xs text-gray-500">{formatMiles(f.miles)}</span>
              </button>
            </li>
          ))}
        </ol>

        {sampleMode && (
          <p className="border-t border-gray-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
            Running with sample data (Rhode Island only). See the README to connect the full database.
          </p>
        )}
      </aside>

      {/* Map */}
      <div className="relative order-1 h-[45dvh] shrink-0 md:order-2 md:h-auto md:flex-1 md:shrink">
        <CourtMap
          facilities={facilities}
          initialView={initialView}
          flyTo={flyTo}
          selectedId={selectedId}
          userLocation={userLocation}
          onViewChange={onViewChange}
          onSelect={setSelectedId}
        />
        {selected && (
          <div className="absolute inset-x-3 bottom-3 z-10 rounded-xl bg-white p-4 shadow-lg md:inset-x-auto md:left-3 md:w-80">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Close"
              className="absolute top-2 right-3 text-lg leading-none text-gray-400 hover:text-gray-700"
            >
              ×
            </button>
            <p className="pr-6 font-semibold text-gray-900">{displayName(selected)}</p>
            <p className="text-sm text-gray-600">
              {courtCountLabel(selected.court_count)} · {ACCESS_LABELS[selected.access]}
            </p>
            <p className="text-sm text-gray-500">{placeLine(selected)}</p>
            <Link
              href={`/courts/${selected.slug}`}
              className="mt-3 inline-block rounded-full bg-green-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-green-800"
            >
              View details
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
