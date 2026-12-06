"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CourtMap, { type FlyTarget, type SearchArea } from "./CourtMap";
import FacilityPopup from "./FacilityPopup";
import SearchBox from "./SearchBox";
import {
  ACCESS_COLORS,
  ACCESS_LABELS,
  ALL_ACCESS,
  DEFAULT_ACCESS,
  courtCountLabel,
  displayName,
  formatMiles,
  joinLabel,
  milesBetween,
  placeLine,
} from "@/lib/facility";
import {
  RADIUS_CHOICES,
  type Access,
  type NearbyFacility,
  type Radius,
  type SearchResult,
} from "@/lib/types";

type LatLng = { lat: number; lng: number };

/** The place the map searches around, as the server worked it out. */
export interface StartArea extends LatLng {
  label: string;
  /** True when it's a guess from the visitor's IP address. */
  approximate: boolean;
}

interface Props {
  start: StartArea | null;
  radius: Radius;
  /** Where the map sits while it waits for a place. */
  fallbackView: LatLng & { zoom: number };
  sampleMode: boolean;
  locateOnLoad?: boolean;
  /** "clubs" opens the "Clubs to join" view. */
  view?: View;
}

export type View = "courts" | "clubs";

/** Quick picks for the clubs view, where most of our club data is so far. */
const CLUB_CITIES = [{ label: "San Diego, CA", lat: 32.7157, lng: -117.1611 }];

interface Place extends LatLng {
  label: string;
  source: "search" | "me" | "ip" | "map";
}

const LIST_LIMIT = 100;

export default function CourtFinder({
  start,
  radius: startRadius,
  fallbackView,
  sampleMode,
  locateOnLoad = false,
  view: startView = "courts",
}: Props) {
  const router = useRouter();
  const [place, setPlace] = useState<Place | null>(
    start ? { ...start, source: start.approximate ? "ip" : "search" } : null,
  );
  const [radius, setRadius] = useState<Radius>(startRadius);
  // Changes whenever the map should refit to the search circle.
  const [fitKey, setFitKey] = useState(0);
  const [facilities, setFacilities] = useState<NearbyFacility[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(Boolean(start));
  const [error, setError] = useState<string | null>(null);
  const [access, setAccess] = useState<Access[]>(DEFAULT_ACCESS);
  const [view, setView] = useState<View>(startView);
  const clubs = view === "clubs";
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [flyTo, setFlyTo] = useState<FlyTarget | null>(null);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [mapCenter, setMapCenter] = useState<LatLng | null>(null);
  const [picking, setPicking] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);

  const area: SearchArea | null = useMemo(
    () => (place ? { lat: place.lat, lng: place.lng, radius, key: fitKey } : null),
    [place, radius, fitKey],
  );

  // Load the courts in the circle whenever the place, radius or filters change.
  useEffect(() => {
    if (!place) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const q = new URLSearchParams({
          lat: place.lat.toFixed(4),
          lng: place.lng.toFixed(4),
          r: String(radius),
          access: access.join(","),
        });
        if (clubs) q.set("view", "clubs");
        const res = await fetch(`/api/facilities?${q}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = (await res.json()) as {
          facilities: NearbyFacility[];
          truncated: boolean;
        };
        // Distances from the exact center (the server rounds it for caching).
        setFacilities(
          body.facilities
            .map((f) => ({ ...f, miles: milesBetween(place, f) }))
            .sort((a, b) => a.miles - b.miles),
        );
        setTruncated(body.truncated);
        setError(null);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Couldn't load courts. Please try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [place, radius, access, clubs]);

  // Keep the address bar in step, so the search can be shared or bookmarked.
  useEffect(() => {
    if (!place || place.source === "ip") return;
    const q = new URLSearchParams({
      q: place.label,
      lat: place.lat.toFixed(4),
      lng: place.lng.toFixed(4),
      r: String(radius),
    });
    if (clubs) q.set("view", "clubs");
    window.history.replaceState(null, "", `/courts?${q}`);
  }, [place, radius, clubs]);

  const selected = facilities.find((f) => f.id === selectedId) ?? null;
  const totalCourts = facilities.reduce((n, f) => n + f.court_count, 0);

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

  function goTo(next: Place) {
    setPlace(next);
    setSelectedId(null);
    setMapCenter(null);
    setFitKey((k) => k + 1);
  }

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
        goTo({ ...here, label: "you", source: "me" });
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
    if (r.kind === "place") {
      setUserLocation(null);
      goTo({ lat: r.lat, lng: r.lng, label: placeLabel(r), source: "search" });
    } else {
      router.push(`/courts/${r.slug}`);
    }
  }

  const onMove = useCallback((center: LatLng) => setMapCenter(center), []);
  const closePopup = useCallback(() => setSelectedId(null), []);

  async function searchHere() {
    if (!mapCenter) return;
    const center = mapCenter;
    goTo({ ...center, label: "this area", source: "map" });
    try {
      const res = await fetch(`/api/search?near=${center.lat.toFixed(4)},${center.lng.toFixed(4)}`);
      const body = (await res.json()) as { results: SearchResult[] };
      const label = body.results[0]?.label;
      if (label) {
        setPlace((p) => (p && p.lat === center.lat && p.lng === center.lng ? { ...p, label } : p));
      }
    } catch {
      /* keep "this area" */
    }
  }

  function switchView(next: View) {
    if (next === view) return;
    setView(next);
    setSelectedId(null);
    // Clubs are fewer and farther between, so look a bit wider for them.
    if (next === "clubs" && radius < 10) {
      setRadius(10);
      setFitKey((k) => k + 1);
    }
  }

  function toggleAccess(a: Access) {
    setAccess((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]));
  }

  // Offer to search again once the map has moved well away from the circle.
  const movedAway =
    place && mapCenter ? milesBetween(place, mapCenter) > Math.max(radius * 0.35, 0.5) : false;

  const where = place ? (place.source === "me" ? "you" : place.label) : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      {/* Sidebar: search, radius, filters, list */}
      <aside className="order-2 flex min-h-0 flex-1 flex-col border-gray-200 bg-white md:order-1 md:w-[420px] md:flex-none md:border-r">
        <div className="space-y-3 border-b border-gray-200 p-3 md:p-4">
          <div className="flex gap-2">
            <SearchBox
              key={place?.source === "search" ? place.label : "search"}
              onPick={onPick}
              initialQuery={place?.source === "search" ? place.label : ""}
            />
            <button
              type="button"
              onClick={locate}
              disabled={locating}
              className="shrink-0 rounded-full bg-court px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-court-700 disabled:opacity-60"
            >
              {locating ? "Locating…" : "Near me"}
            </button>
          </div>

          <ViewToggle value={view} onChange={switchView} />

          <RadiusPicker value={radius} onChange={setRadius} />

          {clubs ? (
            <p className="text-xs text-gray-600">
              Clubs and courts you can join, buy a day pass for, or play as a member.
            </p>
          ) : (
            <fieldset className="min-w-0">
              <legend className="sr-only">Show courts by access</legend>
              <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
                {ALL_ACCESS.map((a) => {
                  const on = access.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleAccess(a)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                        on
                          ? "border-ink bg-ink text-white"
                          : "border-gray-300 bg-white text-gray-600 hover:border-gray-400"
                      }`}
                    >
                      <span
                        aria-hidden
                        className="inline-block h-2.5 w-2.5 rounded-full ring-1 ring-white/60"
                        style={{ background: ACCESS_COLORS[a] }}
                      />
                      {ACCESS_LABELS[a]}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}
        </div>

        <div className="border-b border-gray-100 px-4 py-2.5" aria-live="polite">
          {!place ? (
            <p className="text-sm text-gray-600">Search a city or zip to see courts nearby.</p>
          ) : loading ? (
            <p className="text-sm text-gray-500">
              Finding {clubs ? "clubs" : "courts"} within {radius} mi of {where}…
            </p>
          ) : error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : (
            <>
              <p className="text-sm text-ink">
                <span className="font-semibold">
                  {facilities.length}{" "}
                  {clubs
                    ? facilities.length === 1
                      ? "club"
                      : "clubs"
                    : facilities.length === 1
                      ? "place"
                      : "places"}
                </span>
                {facilities.length > 0 && <> with {courtCountLabel(totalCourts)}</>} within {radius}{" "}
                mi of <span className="font-semibold">{where}</span>
              </p>
              {place.source === "ip" && (
                <p className="mt-0.5 text-xs text-gray-500">
                  Based on your connection. Not right? Search your city or zip above.
                </p>
              )}
              {truncated && (
                <p className="mt-0.5 text-xs text-gray-500">
                  Lots of courts here, so we&apos;re showing the biggest. Pick a smaller radius to
                  see them all.
                </p>
              )}
            </>
          )}
        </div>

        {place && !loading && !error && facilities.length === 0 && (
          <div className="px-4 py-6 text-sm text-gray-600">
            <p>
              No {clubs ? "clubs" : "courts"} on our map within {radius} miles yet.
              {clubs && " We're adding clubs city by city, starting with San Diego."}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {clubs &&
                CLUB_CITIES.filter((c) => milesBetween(place, c) > radius).map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => goTo({ ...c, source: "search" })}
                    className="rounded-full border border-gray-300 px-3 py-1.5 font-medium hover:bg-gray-50"
                  >
                    See clubs in {c.label.split(",")[0]}
                  </button>
                ))}
              {radius < 50 && (
                <button
                  type="button"
                  onClick={() => setRadius(RADIUS_CHOICES.find((r) => r > radius) ?? 50)}
                  className="rounded-full border border-gray-300 px-3 py-1.5 font-medium hover:bg-gray-50"
                >
                  Search wider
                </button>
              )}
              <button
                type="button"
                onClick={() => setPicking(true)}
                className="rounded-full border border-gray-300 px-3 py-1.5 font-medium hover:bg-gray-50"
              >
                Know a court? Add it
              </button>
            </div>
          </div>
        )}

        <ol ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          {facilities.slice(0, LIST_LIMIT).map((f) => (
            <li key={f.id} data-id={f.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedId(f.id);
                  setFlyTo({ lat: f.lat, lng: f.lng, key: Date.now() });
                }}
                onMouseEnter={() => setHoveredId(f.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(f.id)}
                onBlur={() => setHoveredId(null)}
                className={`flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-chalk ${
                  f.id === selectedId ? "bg-chalk ring-1 ring-court/30" : ""
                }`}
              >
                <CourtBadge f={f} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">
                    {displayName(f)}
                  </span>
                  <span className="block text-xs text-gray-600">
                    {clubs ? joinLabel(f) : ACCESS_LABELS[f.access]}
                    {f.lighted_count ? ` · ${f.lighted_count} lighted` : ""}
                    {f.city ? ` · ${placeLine(f)}` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-medium text-gray-500">
                  {formatMiles(f.miles)}
                </span>
              </button>
            </li>
          ))}
          {facilities.length > LIST_LIMIT && (
            <li className="px-2 py-3 text-xs text-gray-500">
              Showing the nearest {LIST_LIMIT}. Pick a smaller radius to narrow it down.
            </li>
          )}
        </ol>

        <div className="flex items-center justify-between gap-3 border-t border-gray-200 px-4 py-2.5 text-xs text-gray-600">
          <span className="hidden sm:inline">Court data is open and built by players.</span>
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="shrink-0 font-semibold text-sprout hover:underline"
          >
            + Add a missing court
          </button>
        </div>

        {sampleMode && (
          <p className="border-t border-gray-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
            Running with sample data (Rhode Island only). See the README to connect the full
            database.
          </p>
        )}
      </aside>

      {/* Map */}
      <div className="relative order-1 h-[40dvh] shrink-0 md:order-2 md:h-auto md:flex-1 md:shrink">
        <CourtMap
          facilities={facilities}
          initialView={fallbackView}
          area={area}
          flyTo={flyTo}
          selectedId={selectedId}
          hoveredId={hoveredId}
          userLocation={userLocation}
          picking={picking}
          onSelect={setSelectedId}
          onHover={setHoveredId}
          onMove={onMove}
          onPick={(p) => {
            setPicking(false);
            router.push(`/courts/add?lat=${p.lat.toFixed(6)}&lng=${p.lng.toFixed(6)}`);
          }}
        />

        {!place && !locating && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-court/30 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl">
              <p className="font-display text-xl font-bold text-ink">Where do you want to play?</p>
              <p className="mt-1 text-sm text-gray-600">
                Search a city or zip code, or use your location, and we&apos;ll show every{" "}
                {clubs ? "club" : "court"} nearby.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <SearchBox onPick={onPick} />
                <button
                  type="button"
                  onClick={locate}
                  className="shrink-0 rounded-full bg-court px-4 py-2 text-sm font-semibold text-white hover:bg-court-700"
                >
                  Near me
                </button>
              </div>
              {clubs && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-gray-500">Popular:</span>
                  {CLUB_CITIES.map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => goTo({ ...c, source: "search" })}
                      className="rounded-full border border-gray-300 px-3 py-1 font-medium hover:bg-gray-50"
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {picking && (
          <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-3 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-lg md:left-1/2 md:right-auto md:w-[420px] md:-translate-x-1/2">
            <span>Tap the map where the courts are.</span>
            <button
              type="button"
              onClick={() => setPicking(false)}
              className="shrink-0 rounded-full bg-white/15 px-3 py-1 font-semibold hover:bg-white/25"
            >
              Cancel
            </button>
          </div>
        )}

        {!picking && movedAway && (
          <button
            type="button"
            onClick={searchHere}
            className="absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-court shadow-lg ring-1 ring-court/10 hover:bg-chalk"
          >
            Search this area
          </button>
        )}

        <Legend />

        {selected && <FacilityPopup key={selected.id} summary={selected} onClose={closePopup} />}
      </div>
    </div>
  );
}

/** Switch between every court and just the places you can join. */
function ViewToggle({ value, onChange }: { value: View; onChange: (v: View) => void }) {
  const options: { v: View; label: string }[] = [
    { v: "courts", label: "All courts" },
    { v: "clubs", label: "Clubs to join" },
  ];
  return (
    <div role="radiogroup" aria-label="What to show" className="flex rounded-full bg-gray-100 p-1">
      {options.map(({ v, label }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={`flex-1 rounded-full px-3 py-1.5 text-sm font-semibold transition ${
            value === v ? "bg-white text-ink shadow-sm" : "text-gray-600 hover:text-ink"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** The number of courts in a dot of the access color, matching the map. */
function CourtBadge({ f }: { f: Pick<NearbyFacility, "access" | "court_count"> }) {
  return (
    <span
      className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-full text-white shadow-sm ring-2 ring-white"
      style={{ background: ACCESS_COLORS[f.access] }}
      title={courtCountLabel(f.court_count)}
    >
      <span className="text-sm leading-none font-bold">{f.court_count}</span>
      <span className="sr-only"> {f.court_count === 1 ? "court" : "courts"}</span>
    </span>
  );
}

function RadiusPicker({ value, onChange }: { value: Radius; onChange: (r: Radius) => void }) {
  return (
    <fieldset className="flex items-center gap-2">
      <legend className="sr-only">How far will you travel?</legend>
      <span aria-hidden className="shrink-0 text-xs font-medium text-gray-600">
        Within
      </span>
      <div className="flex flex-1 rounded-full bg-gray-100 p-0.5">
        {RADIUS_CHOICES.map((r) => (
          <label
            key={r}
            className="flex-1 cursor-pointer rounded-full py-1 text-center text-xs font-semibold text-gray-600 transition has-[:checked]:bg-white has-[:checked]:text-court has-[:checked]:shadow-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-sprout"
          >
            <input
              type="radio"
              name="radius"
              value={r}
              checked={value === r}
              onChange={() => onChange(r)}
              className="sr-only"
            />
            {r} mi
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Legend() {
  return (
    <details className="absolute right-3 bottom-8 z-[5] hidden rounded-xl bg-white/95 text-xs shadow-md md:block">
      <summary className="cursor-pointer px-3 py-2 font-semibold text-ink">Key</summary>
      <ul className="space-y-1 px-3 pb-3">
        {ALL_ACCESS.map((a) => (
          <li key={a} className="flex items-center gap-2">
            <span
              aria-hidden
              className="inline-block h-3 w-3 rounded-full"
              style={{ background: ACCESS_COLORS[a] }}
            />
            {ACCESS_LABELS[a]}
          </li>
        ))}
        <li className="pt-1 text-gray-500">Number = courts at that spot</li>
      </ul>
    </details>
  );
}

/** "Providence, RI", or "02903 (Providence, RI)" for a ZIP code. */
function placeLabel(r: { label: string; sublabel?: string }): string {
  return r.sublabel ? `${r.label} (${r.sublabel})` : r.label;
}
