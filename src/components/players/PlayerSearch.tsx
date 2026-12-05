"use client";

import { useRouter } from "next/navigation";
import SearchBox from "@/components/SearchBox";
import { RADIUS_MILES } from "@/lib/player-options";

/** Pick a place (city, zip or court) and a distance; updates the URL. */
export default function PlayerSearch({ radius }: { radius: number }) {
  const router = useRouter();
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="flex-1">
        <SearchBox
          onPick={(r) => {
            const params = new URLSearchParams({
              lat: r.lat.toFixed(4),
              lng: r.lng.toFixed(4),
              near: r.label,
              r: String(radius),
            });
            router.push(`/players?${params}`);
          }}
        />
      </div>
      <label className="flex items-center gap-2 text-sm text-gray-600">
        Within
        <select
          defaultValue={radius}
          onChange={(e) => {
            const params = new URLSearchParams(window.location.search);
            params.set("r", e.target.value);
            router.push(`/players?${params}`);
          }}
          className="rounded-full border border-gray-300 bg-white px-3 py-2 text-sm"
        >
          {RADIUS_MILES.map((m) => (
            <option key={m} value={m}>
              {m} miles
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
