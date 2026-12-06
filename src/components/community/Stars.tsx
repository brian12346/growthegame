/** Star rating for display, e.g. ★★★★☆. */
export default function Stars({ rating, size = "sm" }: { rating: number; size?: "sm" | "lg" }) {
  const full = Math.round(rating);
  return (
    <span
      role="img"
      aria-label={`${rating} out of 5 stars`}
      className={`tracking-tight whitespace-nowrap text-amber-500 ${size === "lg" ? "text-xl" : "text-sm"}`}
    >
      {"★".repeat(full)}
      <span className="text-gray-300">{"★".repeat(5 - full)}</span>
    </span>
  );
}
