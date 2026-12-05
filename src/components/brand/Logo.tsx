/**
 * The Grow the Game mark: a sprout whose bloom is a tennis ball.
 * `tone` sets the wordmark colour for light or dark backgrounds.
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden focusable="false">
      {/* A young plant whose bloom is a tennis ball */}
      <path d="M24 46.5C24 39 23 33 24 27" fill="none" stroke="#2fa66a" strokeWidth="2.8" strokeLinecap="round"/>
      <path d="M23.6 39.5C22.6 33.6 17.6 30.6 11 31.6c1.4 5.8 6.2 8.6 12.6 7.9Z" fill="#2fa66a"/>
      <path d="M24 34.2c1-4.6 5.2-7 10.8-6.2-1.2 4.8-5.2 7-10.8 6.2Z" fill="#2fa66a"/>
      <circle cx="24" cy="14.5" r="12.5" fill="#dcf34a"/>
      <path d="M14.6 6.6c3.9 3.4 3.9 12.4 0 15.8M33.4 6.6c-3.9 3.4-3.9 12.4 0 15.8" fill="none" stroke="#0e3b2e" strokeWidth="2.4" strokeLinecap="round"/>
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
