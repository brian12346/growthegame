import Link from "next/link";
import { AVAILABILITY, PLAYS, ntrpLabel, type Availability, type Plays } from "@/lib/player-options";

interface Props {
  id: string;
  display_name: string;
  ntrp: number | null;
  plays: Plays[];
  availability: Availability[];
  avatar_url?: string | null;
  /** e.g. "Plays at Roger Williams Park · 2.1 mi" */
  where?: string;
}

export default function PlayerCard(p: Props) {
  return (
    <Link
      href={`/players/${p.id}`}
      className="flex gap-3 rounded-xl border border-gray-200 bg-white p-4 hover:border-green-600"
    >
      <Avatar name={p.display_name} url={p.avatar_url} />
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-semibold text-gray-900">{p.display_name}</span>
          <span className="text-sm text-green-800">{ntrpLabel(p.ntrp)}</span>
        </div>
        {p.where && <p className="truncate text-sm text-gray-600">{p.where}</p>}
        <p className="mt-1 text-xs text-gray-500">
          {[...p.plays.map((x) => PLAYS[x]), ...p.availability.map((x) => AVAILABILITY[x])].join(" · ") ||
            "No preferences yet"}
        </p>
      </div>
    </Link>
  );
}

export function Avatar({
  name,
  url,
  size = "md",
}: {
  name: string;
  url?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const dims = size === "lg" ? "h-16 w-16 text-2xl" : size === "sm" ? "h-8 w-8 text-sm" : "h-11 w-11 text-lg";
  if (url) {
    return (
      // Signed, short-lived URLs from private storage: next/image's optimizer can't cache them.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt="" className={`shrink-0 rounded-full object-cover ${dims}`} />
    );
  }
  const letter = name.trim().charAt(0).toUpperCase() || "?";
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${dims}`}
      style={{ background: `hsl(${hue} 45% 40%)` }}
    >
      {letter}
    </span>
  );
}
