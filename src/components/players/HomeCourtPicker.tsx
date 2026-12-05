"use client";

import { useState, useTransition } from "react";
import SearchBox from "@/components/SearchBox";
import { addHomeCourt } from "@/app/profile/actions";

/** Search for a court by name and add it as a home court. */
export default function HomeCourtPicker({ disabled }: { disabled?: boolean }) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [key, setKey] = useState(0);

  if (disabled) {
    return <p className="text-sm text-gray-500">You have 5 home courts. Remove one to add another.</p>;
  }

  return (
    <div className="space-y-2">
      <SearchBox
        key={key}
        onPick={(r) => {
          if (r.kind !== "facility") {
            setMessage("Pick a specific court from the list (the 🎾 rows), not a city.");
            return;
          }
          setMessage(null);
          start(async () => {
            const res = await addHomeCourt(r.id);
            if (res.error) setMessage(res.error);
            else setKey((k) => k + 1); // clear the box
          });
        }}
      />
      <p className="text-xs text-gray-500" aria-live="polite">
        {pending ? "Adding…" : message ?? "Type the name of a park, school or club."}
      </p>
    </div>
  );
}
