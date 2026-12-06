import Link from "next/link";
import { deleteCourtPhoto, deleteReview } from "@/app/courts/community-actions";
import { courtContentEnabled, getCourtCommunity } from "@/lib/court-content";
import { currentUserId } from "@/lib/players";
import { TAG_LABELS, WARNING_TAGS, type CourtPhoto, type CourtReview } from "@/lib/review-options";
import PhotoUpload from "./PhotoUpload";
import ReportButton from "./ReportButton";
import ReviewForm from "./ReviewForm";
import Stars from "./Stars";
import TagChips from "./TagChips";

/**
 * "Reviews and photos" on a court page: what players say about the courts
 * and what they look like. Reads the session, so render it inside <Suspense>.
 */
export default async function CourtCommunity({ facilityId, slug }: { facilityId: number; slug: string }) {
  if (!courtContentEnabled()) return null;
  const me = await currentUserId();
  const data = await getCourtCommunity(facilityId, me);
  if (!data) return null;
  const { summary, reviews, photos, myReview } = data;
  const others = reviews.filter((r) => !r.mine && r.status === "visible");

  return (
    <section id="reviews" className="mt-10 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-lg font-semibold">Reviews and photos</h2>
        {summary.count > 0 && summary.average != null && (
          <p className="flex items-center gap-2 text-sm text-gray-700">
            <Stars rating={summary.average} size="lg" />
            <span className="font-semibold text-ink">{summary.average.toFixed(1)}</span>
            <span className="text-gray-500">
              from {summary.count} {summary.count === 1 ? "player" : "players"}
            </span>
          </p>
        )}
      </div>

      {summary.tags.length > 0 && (
        <div className="mt-3">
          <TagChips tags={summary.tags} max={10} />
        </div>
      )}

      <Photos photos={photos} slug={slug} signedIn={!!me} />

      <div className="mt-6 space-y-4">
        {me ? (
          <>
            {myReview ? (
              <MyReview review={myReview} facilityId={facilityId} slug={slug} />
            ) : (
              <ReviewForm facilityId={facilityId} slug={slug} existing={null} />
            )}
            <PhotoUpload facilityId={facilityId} slug={slug} />
          </>
        ) : (
          <p className="rounded-xl bg-chalk px-4 py-3 text-sm text-gray-700">
            Played here?{" "}
            <Link href={`/signin?next=/courts/${slug}%23reviews`} className="font-semibold text-sprout hover:underline">
              Sign in
            </Link>{" "}
            to rate these courts, say how the nets and lights are, and add photos.
          </p>
        )}
      </div>

      {others.length > 0 && (
        <ul className="mt-6 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {others.map((r) => (
            <li key={r.id} className="p-4">
              <ReviewBody review={r} />
              {me && (
                <div className="mt-2 flex justify-end">
                  <ReportButton kind="review" id={r.id} slug={slug} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {summary.count === 0 && photos.length === 0 && (
        <p className="mt-4 text-sm text-gray-500">No reviews yet. Be the first to say how these courts are.</p>
      )}
    </section>
  );
}

function when(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

function ReviewBody({ review: r }: { review: CourtReview }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-2 text-sm">
        <Stars rating={r.rating} />
        {r.author ? (
          <Link href={`/players/${r.author.id}`} className="font-semibold text-ink hover:underline">
            {r.author.name}
          </Link>
        ) : (
          <span className="font-semibold text-ink">{r.mine ? "You" : "A player"}</span>
        )}
        <span className="text-gray-500">· {when(r.updated_at)}</span>
      </div>
      {r.tags.length > 0 && (
        <p className="mt-1 text-xs text-gray-600">
          {r.tags.map((t, i) => (
            <span key={t} className={WARNING_TAGS.has(t) ? "text-clay" : undefined}>
              {i > 0 && " · "}
              {TAG_LABELS[t] ?? t}
            </span>
          ))}
        </p>
      )}
      {r.body && <p className="mt-2 text-sm whitespace-pre-line text-gray-800">{r.body}</p>}
    </div>
  );
}

function MyReview({ review, facilityId, slug }: { review: CourtReview; facilityId: number; slug: string }) {
  return (
    <div className="rounded-xl border border-court/30 bg-court/5 p-4">
      <p className="mb-2 text-xs font-semibold tracking-wide text-court uppercase">Your review</p>
      {review.status !== "visible" && (
        <p className="mb-2 rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">
          Other players reported this review, so it&apos;s hidden until we check it.
        </p>
      )}
      <ReviewBody review={review} />
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-semibold text-sprout hover:underline">Edit your review</summary>
        <div className="mt-3">
          <ReviewForm facilityId={facilityId} slug={slug} existing={review} />
        </div>
      </details>
      <form action={deleteReview} className="mt-2">
        <input type="hidden" name="review_id" value={review.id} />
        <input type="hidden" name="slug" value={slug} />
        <button className="text-xs text-gray-500 hover:text-red-700 hover:underline">Delete your review</button>
      </form>
    </div>
  );
}

function Photos({ photos, slug, signedIn }: { photos: CourtPhoto[]; slug: string; signedIn: boolean }) {
  const shown = photos.filter((p) => p.status === "approved" || p.mine);
  if (shown.length === 0) return null;
  return (
    <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {shown.map((p) => (
        <li key={p.id} className="space-y-1">
          <a href={p.url} target="_blank" rel="noreferrer" className="relative block">
            {/* Served from the storage CDN at a fixed size; next/image would only add a hop. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.url}
              alt={p.caption ?? "Photo of the courts"}
              loading="lazy"
              width={p.width ?? undefined}
              height={p.height ?? undefined}
              className="aspect-[4/3] w-full rounded-lg bg-gray-100 object-cover"
            />
            {p.status !== "approved" && (
              <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-gray-700">
                {p.status === "pending" ? "Waiting for review" : p.status === "hidden" ? "Hidden after reports" : "Not approved"}
              </span>
            )}
          </a>
          {p.caption && <p className="text-xs text-gray-600">{p.caption}</p>}
          {p.mine ? (
            <form action={deleteCourtPhoto}>
              <input type="hidden" name="photo_id" value={p.id} />
              <input type="hidden" name="slug" value={slug} />
              <button className="text-xs text-gray-500 hover:text-red-700 hover:underline">Delete</button>
            </form>
          ) : (
            signedIn && <ReportButton kind="photo" id={p.id} slug={slug} />
          )}
        </li>
      ))}
    </ul>
  );
}
