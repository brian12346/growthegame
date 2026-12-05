/**
 * The Grow the Game mark: a tennis ball with a sprout growing from its seam.
 * `tone` sets the wordmark colour for light or dark backgrounds.
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden focusable="false">
      {/* sprout */}
      <path d="M20 9.5c0-4 2.6-7 7.8-7.5.3 4.9-2.5 7.6-7.8 7.5Z" fill="#2fa66a" />
      <path d="M20 9.6c-.2-3-2-5-5.4-5.4-.2 3.4 1.7 5.2 5.4 5.4Z" fill="#2fa66a" />
      {/* ball */}
      <circle cx="20" cy="24" r="14" fill="#dcf34a" />
      {/* seams */}
      <path
        d="M8.4 16.4c4.6 4 4.6 11.2 0 15.2M31.6 16.4c-4.6 4-4.6 11.2 0 15.2"
        fill="none"
        stroke="#0e3b2e"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Wordmark({
  tone = "light",
  className = "",
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const main = tone === "dark" ? "text-white" : "text-court";
  const the = tone === "dark" ? "text-optic" : "text-sprout";
  return (
    <span className={`font-display font-extrabold tracking-tight ${main} ${className}`}>
      Grow <span className={`font-medium italic ${the}`}>the</span> Game
    </span>
  );
}

export default function Logo({
  tone = "light",
  className = "",
  markClassName,
}: {
  tone?: "light" | "dark";
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className={markClassName} />
      <Wordmark tone={tone} />
    </span>
  );
}
