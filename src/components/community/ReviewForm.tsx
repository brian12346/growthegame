"use client";

import { useActionState, useState } from "react";
import { saveReview, type ActionResult } from "@/app/courts/community-actions";
import { LIMITS, RATING_WORDS, TAG_GROUPS, type CourtReview } from "@/lib/review-options";

/** Write or edit your review: stars, what you saw, and a few words. */
export default function ReviewForm({
  facilityId,
  slug,
  existing,
  onDone,
}: {
  facilityId: number;
  slug: string;
  existing: CourtReview | null;
  onDone?: () => void;
}) {
  const [state, action, pending] = useActionState(async (prev: ActionResult, data: FormData) => {
    const res = await saveReview(prev, data);
    if (res.ok) onDone?.();
    return res;
  }, {});
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [picked, setPicked] = useState<Set<string>>(new Set(existing?.tags ?? []));
  const shown = hover || rating;

  function toggle(tag: string, group: (typeof TAG_GROUPS)[number]) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else {
        if (group.pick === "one") for (const t of Object.keys(group.tags)) next.delete(t);
        next.add(tag);
      }
      return next;
    });
  }

  return (
    <form action={action} className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
      <input type="hidden" name="facility_id" value={facilityId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="rating" value={rating || ""} />
      {[...picked].map((t) => (
        <input key={t} type="hidden" name="tags" value={t} />
      ))}

      <fieldset>
        <legend className="text-sm font-semibold text-ink">How are these courts?</legend>
        <div className="mt-1 flex items-center gap-2" onMouseLeave={() => setHover(0)}>
          <div role="radiogroup" aria-label="Rating" className="flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n > 1 ? "s" : ""}: ${RATING_WORDS[n]}`}
                onClick={() => setRating(n)}
                onMouseEnter={() => setHover(n)}
                className={`px-0.5 text-3xl leading-none ${n <= shown ? "text-amber-500" : "text-gray-300"} hover:scale-110`}
              >
                ★
              </button>
            ))}
          </div>
          <span className="text-sm text-gray-600">{shown ? RATING_WORDS[shown] : "Tap to rate"}</span>
        </div>
      </fieldset>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-ink">
          What did you see? <span className="font-normal text-gray-500">(optional)</span>
        </p>
        {TAG_GROUPS.map((g) => (
          <div key={g.label} className="flex flex-wrap items-center gap-1.5">
            <span className="w-28 shrink-0 text-xs text-gray-500">{g.label}</span>
            {Object.entries(g.tags).map(([tag, label]) => (
              <button
                key={tag}
                type="button"
                aria-pressed={picked.has(tag)}
                onClick={() => toggle(tag, g)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                  picked.has(tag)
                    ? "border-court bg-court text-white"
                    : "border-gray-300 text-gray-700 hover:border-court"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        ))}
      </div>

      <label className="block">
        <span className="text-sm font-semibold text-ink">
          Anything else? <span className="font-normal text-gray-500">(optional)</span>
        </span>
        <textarea
          name="body"
          defaultValue={existing?.body ?? ""}
          maxLength={LIMITS.body}
          rows={3}
          placeholder="Best times to play, parking tips, how the courts play…"
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-court focus:outline-none"
        />
      </label>

      <div className="flex items-center gap-3">
        <button
          disabled={pending || !rating}
          className="rounded-full bg-court px-4 py-2 text-sm font-semibold text-white hover:bg-court-700 disabled:opacity-50"
        >
          {pending ? "Saving…" : existing ? "Update review" : "Post review"}
        </button>
        <p className="text-xs text-gray-500" aria-live="polite">
          {state.error ? <span className="text-red-700">{state.error}</span> : "Anyone can read reviews. Your name shows only to signed-in players."}
        </p>
      </div>
    </form>
  );
}
