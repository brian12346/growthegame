import Link from "next/link";
import type { CourtHighlights } from "@/lib/review-options";
import Stars from "./Stars";
import TagChips from "./TagChips";

/** Photos, condition tags and the latest review, inside the map popup. */
export default function PopupHighlights({ slug, data }: { slug: string; data: CourtHighlights }) {
  const { photos, summary, latest } = data;
  const empty = photos.length === 0 && summary.count === 0;
  if (empty) {
    return (
      <p className="mt-3 text-xs text-gray-600">
        No reviews yet.{" "}
        <Link href={`/courts/${slug}#reviews`} className="font-semibold text-sprout hover:underline">
          Played here? Rate it or add a photo
        </Link>
      </p>
    );
  }
  return (
    <div className="mt-3 space-y-2">
      {photos.length > 0 && (
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4">
          {photos.map((p) => (
            <li key={p.id} className="shrink-0">
              <Link href={`/courts/${slug}#reviews`}>
                {/* Straight from the storage CDN. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.url}
                  alt={p.caption ?? "Photo of the courts"}
                  loading="lazy"
                  className="h-20 w-28 rounded-lg bg-gray-100 object-cover"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <TagChips tags={summary.tags} max={4} />
      {latest?.body && (
        <Link href={`/courts/${slug}#reviews`} className="block rounded-lg bg-chalk px-3 py-2 text-xs text-gray-700 hover:bg-chalk/70">
          <Stars rating={latest.rating} />{" "}
          <span className="line-clamp-2">&ldquo;{latest.body}&rdquo;</span>
        </Link>
      )}
    </div>
  );
}
