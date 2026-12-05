/** A top-down tennis court (78 × 36 ft, doubles), drawn as lines only. */
export default function CourtLines({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="-2 -2 82 40"
      className={className}
      aria-hidden
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="0.35"
    >
      <rect x="0" y="0" width="78" height="36" />
      <line x1="0" y1="4.5" x2="78" y2="4.5" />
      <line x1="0" y1="31.5" x2="78" y2="31.5" />
      <line x1="18" y1="4.5" x2="18" y2="31.5" />
      <line x1="60" y1="4.5" x2="60" y2="31.5" />
      <line x1="18" y1="18" x2="60" y2="18" />
      <line x1="0" y1="18" x2="0.8" y2="18" />
      <line x1="77.2" y1="18" x2="78" y2="18" />
      <line x1="39" y1="-1.5" x2="39" y2="37.5" strokeWidth="0.6" strokeDasharray="0.6 0.4" />
    </svg>
  );
}
