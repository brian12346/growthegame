import Link from "next/link";
import { AVAILABILITY, PLAYS, ntrpLabel, type Availability, type Plays } from "@/lib/player-options";

interface Props {
  id: string;
  display_name: string;
  ntrp: number | null;
  plays: Plays[];
  availability: Availability[];
  /** e.g. "Plays at Roger Williams Park · 2.1 mi" */
  where?: string;
}

export default function PlayerCard(p: Props) {
  return (
    <Link
      href={`/players/${p.id}`}
      className="flex gap-3 rounded-xl border border-gray-200 bg-white p-4 hover:border-green-600"
    >
      <Avatar name={p.display_name} />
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

export function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const letter = name.trim().charAt(0).toUpperCase() || "?";
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  const dims = size === "lg" ? "h-16 w-16 text-2xl" : "h-11 w-11 text-lg";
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
