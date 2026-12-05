"use client";

import { useEffect, useRef } from "react";
import { maplibregl } from "@/lib/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { MAP_STYLE } from "./CourtMap";

export default function MiniMap({ lat, lng, color }: { lat: number; lng: number; color: string }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({
      container: container.current,
      style: MAP_STYLE,
      center: [lng, lat],
      zoom: 15.5,
      attributionControl: { compact: true },
      cooperativeGestures: true,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    new maplibregl.Marker({ color }).setLngLat([lng, lat]).addTo(map);
    const resizer = new ResizeObserver(() => map.resize());
    resizer.observe(container.current);
    return () => {
      resizer.disconnect();
      map.remove();
    };
  }, [lat, lng, color]);

  return (
    <div
      ref={container}
      className="h-64 w-full overflow-hidden rounded-xl border border-gray-200"
      role="region"
      aria-label="Map showing the court location"
    />
  );
}
