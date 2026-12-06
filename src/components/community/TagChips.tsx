import { TAG_LABELS, WARNING_TAGS } from "@/lib/review-options";

/** Condition tags from reviews, with how many players said so. */
export default function TagChips({ tags, max }: { tags: { tag: string; count?: number }[]; max?: number }) {
  const shown = max ? tags.slice(0, max) : tags;
  if (shown.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {shown.map(({ tag, count }) => (
        <li
          key={tag}
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
            WARNING_TAGS.has(tag) ? "bg-clay/15 text-clay" : "bg-sprout/10 text-court"
          }`}
        >
          {TAG_LABELS[tag] ?? tag}
          {count && count > 1 ? <span className="ml-1 opacity-70">×{count}</span> : null}
        </li>
      ))}
    </ul>
  );
}
