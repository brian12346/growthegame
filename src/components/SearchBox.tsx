"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { SearchResult } from "@/lib/types";

interface Props {
  onPick: (result: SearchResult) => void;
  /** "lg" is the big hero version on the home page. */
  size?: "md" | "lg";
  /** Text to start with, e.g. the place being shown. */
  initialQuery?: string;
}

export default function SearchBox({ onPick, size = "md", initialQuery = "" }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  // The text we put in the box after a pick; don't search for it again.
  const picked = useRef<string | null>(initialQuery || null);
  const shown = query.trim().length >= 2 ? results : [];

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2 || query === picked.current) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const body = (await res.json()) as { results: SearchResult[] };
        setResults(body.results);
        setActive(-1);
        setOpen(true);
      } catch {
        /* aborted or offline: keep the old results */
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function pick(r: SearchResult) {
    picked.current = r.label;
    setQuery(r.label);
    setOpen(false);
    onPick(r);
  }

  return (
    <div ref={wrapper} className="relative w-full">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const r = shown[active >= 0 ? active : 0];
          if (r) pick(r);
        }}
      >
        <label htmlFor={`${listId}-input`} className="sr-only">
          Search by city, zip code or court name
        </label>
        <input
          id={`${listId}-input`}
          type="search"
          value={query}
          placeholder="City, zip code or court name"
          autoComplete="off"
          role="combobox"
          aria-expanded={open && shown.length > 0}
          aria-controls={listId}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => shown.length > 0 && setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.min(i + 1, shown.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, -1));
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className={`w-full rounded-full border border-gray-300 bg-white shadow-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-600/30 ${
            size === "lg"
              ? "border-transparent px-6 py-4 text-base text-ink focus:ring-4 focus:ring-optic/60"
              : "px-4 py-2 text-sm"
          }`}
        />
      </form>
      {open && query.trim().length >= 2 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-80 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1 text-left text-sm text-ink shadow-lg"
        >
          {shown.length === 0 && (
            <li className="px-4 py-2 text-gray-500">No matches yet. Try a nearby city.</li>
          )}
          {shown.map((r, i) => (
            <li
              key={`${r.kind}-${r.label}-${i}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(r);
              }}
              onMouseEnter={() => setActive(i)}
              className={`cursor-pointer px-4 py-2 ${i === active ? "bg-green-50" : ""}`}
            >
              {r.kind === "place" ? (
                <span>
                  <span aria-hidden>📍 </span>
                  {r.label}
                  {r.sublabel && <span className="text-gray-500"> · {r.sublabel}</span>}
                </span>
              ) : (
                <span>
                  <span aria-hidden>🎾 </span>
                  {r.label}
                  <span className="text-gray-500"> · {r.sublabel}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
