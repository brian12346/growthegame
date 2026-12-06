"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ACCESS_COLORS,
  ACCESS_LABELS,
  directionsUrl,
  displayName,
  feeLabel,
  formatMiles,
  placeLine,
  playPolicyLabel,
  surfaceLabel,
} from "@/lib/facility";
import type { CourtHighlights } from "@/lib/review-options";
import type { Facility, NearbyFacility } from "@/lib/types";
import PopupHighlights from "./community/PopupHighlights";
import Stars from "./community/Stars";

/**
 * The details for a facility, shown on the map as soon as it's clicked.
 * Shows what the map already knows right away, then fills in hours, surface,
 * booking and contact details as they load.
 */
export default function FacilityPopup({
  summary,
  onClose,
}: {
  summary: NearbyFacility;
  onClose: () => void;
}) {
  const [details, setDetails] = useState<{ slug: string; facility: Facility | null } | null>(null);
  const f = details?.slug === summary.slug ? details.facility : null;
  const loading = details?.slug !== summary.slug;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/facilities/${encodeURIComponent(summary.slug)}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : { facility: null }))
      .then((body: { facility: Facility | null }) =>
        setDetails({ slug: summary.slug, facility: body.facility }),
      )
      .catch((e: Error) => {
        if (e.name !== "AbortError") setDetails({ slug: summary.slug, facility: null });
      });
    return () => controller.abort();
  }, [summary.slug]);

  // Reviews and photos load separately: they change more often than the
  // court details and aren't needed to show the popup.
  const [highlights, setHighlights] = useState<{ slug: string; data: CourtHighlights | null } | null>(null);
  const community = highlights?.slug === summary.slug ? highlights.data : null;
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/facilities/${encodeURIComponent(summary.slug)}/community`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CourtHighlights | null) => setHighlights({ slug: summary.slug, data }))
      .catch(() => {});
    return () => controller.abort();
  }, [summary.slug]);

  // Escape closes the popup.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const facts: [string, string | null][] = f
    ? [
        ["Hours", f.hours ?? null],
        ["Getting a court", playPolicyLabel(f)],
        ["Cost", feeLabel(f.fee)],
        ["Surface", surfaceLabel(f.surfaces)],
        ["Lights", f.lighted_count == null ? null : f.lighted_count ? `${f.lighted_count} of ${f.court_count} courts` : "No lights"],
        ["Indoor", f.indoor_count ? `${f.indoor_count} of ${f.court_count} courts` : null],
        ["Run by", f.operator],
        ["Phone", f.phone],
      ]
    : [];
  const known = facts.filter(([, v]) => v);
  const missing = facts.filter(([, v]) => !v).map(([k]) => k.toLowerCase());
  const address = f ? [f.address, placeLine(f), f.zip].filter(Boolean).join(", ") : placeLine(summary);

  return (
    <div
      role="dialog"
      aria-label={displayName(summary)}
      className="fixed inset-x-0 bottom-0 z-30 flex max-h-[75dvh] flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl md:absolute md:inset-x-auto md:top-3 md:bottom-auto md:left-3 md:max-h-[calc(100%-1.5rem)] md:w-96 md:rounded-2xl"
    >
      <div className="flex items-start gap-3 border-b border-gray-100 p-4">
        <span
          className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-full text-white shadow-sm"
          style={{ background: ACCESS_COLORS[summary.access] }}
        >
          <span className="text-base leading-none font-bold">{summary.court_count}</span>
          <span className="text-[9px] leading-tight uppercase">{summary.court_count === 1 ? "court" : "courts"}</span>
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg leading-snug font-bold text-ink">{displayName(summary)}</h2>
          <p className="text-sm text-gray-600">
            {ACCESS_LABELS[summary.access]} · {formatMiles(summary.miles)} away
          </p>
          {community && community.summary.average != null && (
            <Link href={`/courts/${summary.slug}#reviews`} className="mt-0.5 flex items-center gap-1.5 text-sm hover:underline">
              <Stars rating={community.summary.average} />
              <span className="font-semibold text-ink">{community.summary.average.toFixed(1)}</span>
              <span className="text-gray-500">
                ({community.summary.count} {community.summary.count === 1 ? "review" : "reviews"})
              </span>
            </Link>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mt-1 -mr-1 rounded-full p-1.5 text-xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        >
          ×
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {address && <p className="text-sm text-gray-700">{address}</p>}

        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={directionsUrl(summary)}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-court px-4 py-1.5 text-sm font-semibold text-white hover:bg-court-700"
          >
            Directions
          </a>
          {f?.reservation_url && (
            <a
              href={f.reservation_url}
              target="_blank"
              rel="noreferrer nofollow"
              className="rounded-full bg-optic px-4 py-1.5 text-sm font-semibold text-court hover:brightness-95"
            >
              Reserve a court
            </a>
          )}
          {f?.website && (
            <a
              href={f.website}
              target="_blank"
              rel="noreferrer nofollow"
              className="rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
            >
              Website
            </a>
          )}
        </div>

        {community && <PopupHighlights slug={summary.slug} data={community} />}

        {loading ? (
          <div className="mt-4 animate-pulse space-y-2" aria-hidden>
            <div className="h-4 w-3/4 rounded bg-gray-100" />
            <div className="h-4 w-1/2 rounded bg-gray-100" />
            <div className="h-4 w-2/3 rounded bg-gray-100" />
          </div>
        ) : (
          <>
            {known.length > 0 && (
              <dl className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200 text-sm">
                {known.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 px-3 py-2">
                    <dt className="shrink-0 text-gray-500">{label}</dt>
                    <dd className="text-right font-medium text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {missing.length > 0 && (
              <p className="mt-3 rounded-lg bg-chalk px-3 py-2 text-xs text-gray-700">
                We don&apos;t know the {listOf(missing.slice(0, 3))} yet.{" "}
                <Link href={`/courts/${summary.slug}/suggest`} className="font-semibold text-sprout hover:underline">
                  Know them? Add them
                </Link>
              </p>
            )}
          </>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-gray-100 px-4 py-2.5 text-sm">
        <span className="flex items-center gap-4">
          <Link href={`/courts/${summary.slug}`} className="font-medium text-gray-600 hover:text-ink hover:underline">
            Full page
          </Link>
          {/* The court page asks member, guest or public before adding it. */}
          <Link
            href={`/courts/${summary.slug}#players`}
            className="font-medium text-gray-600 hover:text-ink hover:underline"
          >
            Add to my courts
          </Link>
        </span>
        <Link href={`/courts/${summary.slug}/suggest`} className="font-semibold text-sprout hover:underline">
          Suggest an edit
        </Link>
      </div>
    </div>
  );
}

function listOf(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`;
}
