"use client";

import { useEffect, useRef } from "react";
import { maplibregl } from "@/lib/maplibre";
import type { ExpressionSpecification, GeoJSONSource, Map as MapLibreMap, MapGeoJSONFeature, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ACCESS_COLORS } from "@/lib/facility";
import type { BBox, FacilitySummary } from "@/lib/types";

/** Free, keyless vector tiles from OpenFreeMap (https://openfreemap.org). */
export const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

export interface FlyTarget {
  lat: number;
  lng: number;
  zoom: number;
  /** Changes on every request so the same place can be flown to twice. */
  key: number;
}

interface Props {
  facilities: FacilitySummary[];
  initialView: { lat: number; lng: number; zoom: number };
  flyTo: FlyTarget | null;
  selectedId: number | null;
  userLocation: { lat: number; lng: number } | null;
  onViewChange: (bbox: BBox, center: { lat: number; lng: number }, zoom: number) => void;
  onSelect: (id: number) => void;
}

const SOURCE = "facilities";

const accessColor: ExpressionSpecification = [
  "match",
  ["get", "access"],
  ...Object.entries(ACCESS_COLORS).flat(),
  ACCESS_COLORS.unknown,
] as unknown as ExpressionSpecification;

function toGeoJSON(facilities: FacilitySummary[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: facilities.map((f) => ({
      type: "Feature",
      id: f.id,
      geometry: { type: "Point", coordinates: [f.lng, f.lat] },
      properties: { id: f.id, access: f.access, courts: f.court_count },
    })),
  };
}

export default function CourtMap({
  facilities,
  initialView,
  flyTo,
  selectedId,
  userLocation,
  onViewChange,
  onSelect,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const loaded = useRef(false);
  const pending = useRef<FacilitySummary[]>(facilities);
  const userMarker = useRef<Marker | null>(null);
  // Keep the latest callbacks without re-creating the map.
  const callbacks = useRef({ onViewChange, onSelect });
  useEffect(() => {
    callbacks.current = { onViewChange, onSelect };
  });

  // Create the map once.
  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({
      container: container.current,
      style: MAP_STYLE,
      center: [initialView.lng, initialView.lat],
      zoom: initialView.zoom,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    const reportView = () => {
      const b = map.getBounds();
      const c = map.getCenter();
      callbacks.current.onViewChange(
        [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()],
        { lat: c.lat, lng: c.lng },
        map.getZoom(),
      );
    };

    map.on("load", () => {
      map.addSource(SOURCE, {
        type: "geojson",
        data: toGeoJSON(pending.current),
        cluster: true,
        clusterRadius: 40,
        clusterMaxZoom: 12,
      });

      map.addLayer({
        id: "clusters",
        type: "circle",
        source: SOURCE,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#15803d",
          "circle-opacity": 0.85,
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 2,
          "circle-radius": ["step", ["get", "point_count"], 14, 10, 18, 50, 24, 200, 30],
        },
      });
      map.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: SOURCE,
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-size": 12,
          "text-font": ["Noto Sans Bold"],
        },
        paint: { "text-color": "#ffffff" },
      });
      map.addLayer({
        id: "points",
        type: "circle",
        source: SOURCE,
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": accessColor,
          "circle-radius": [
            "case",
            ["boolean", ["feature-state", "selected"], false],
            11,
            ["interpolate", ["linear"], ["get", "courts"], 1, 6, 10, 9],
          ],
          "circle-stroke-color": [
            "case",
            ["boolean", ["feature-state", "selected"], false],
            "#111827",
            "#ffffff",
          ],
          "circle-stroke-width": [
            "case",
            ["boolean", ["feature-state", "selected"], false],
            3,
            1.5,
          ],
        },
      });

      map.on("click", "clusters", async (e) => {
        const feature = e.features?.[0] as MapGeoJSONFeature | undefined;
        if (!feature) return;
        const source = map.getSource(SOURCE) as GeoJSONSource;
        const zoom = await source.getClusterExpansionZoom(
          feature.properties.cluster_id as number,
        );
        const [lng, lat] = (feature.geometry as GeoJSON.Point).coordinates;
        map.easeTo({ center: [lng, lat], zoom });
      });
      map.on("click", "points", (e) => {
        const id = e.features?.[0]?.properties?.id;
        if (typeof id === "number") callbacks.current.onSelect(id);
      });
      for (const layer of ["clusters", "points"]) {
        map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
      }

      loaded.current = true;
      reportView();
    });
    map.on("moveend", () => {
      if (loaded.current) reportView();
    });

    // Keep the canvas sized to its container (e.g. on layout changes).
    const resizer = new ResizeObserver(() => map.resize());
    resizer.observe(container.current);

    return () => {
      resizer.disconnect();
      loaded.current = false;
      map.remove();
      mapRef.current = null;
    };
    // The map is created once; later view changes go through flyTo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push new data into the map.
  useEffect(() => {
    pending.current = facilities;
    const map = mapRef.current;
    if (!map || !loaded.current) return;
    (map.getSource(SOURCE) as GeoJSONSource | undefined)?.setData(toGeoJSON(facilities));
  }, [facilities]);

  // Highlight the selected facility.
  const previousSelected = useRef<number | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded.current) return;
    if (previousSelected.current !== null) {
      map.setFeatureState({ source: SOURCE, id: previousSelected.current }, { selected: false });
    }
    if (selectedId !== null) {
      map.setFeatureState({ source: SOURCE, id: selectedId }, { selected: true });
    }
    previousSelected.current = selectedId;
  }, [selectedId, facilities]);

  useEffect(() => {
    if (!flyTo || !mapRef.current) return;
    mapRef.current.flyTo({ center: [flyTo.lng, flyTo.lat], zoom: flyTo.zoom, essential: true });
  }, [flyTo]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    userMarker.current?.remove();
    userMarker.current = null;
    if (userLocation) {
      const dot = document.createElement("div");
      dot.className =
        "h-4 w-4 rounded-full border-2 border-white bg-sky-500 shadow-[0_0_0_6px_rgba(14,165,233,0.25)]";
      dot.setAttribute("aria-label", "Your location");
      userMarker.current = new maplibregl.Marker({ element: dot })
        .setLngLat([userLocation.lng, userLocation.lat])
        .addTo(map);
    }
  }, [userLocation]);

  return (
    <div
      ref={container}
      className="h-full w-full"
      role="region"
      aria-label="Map of tennis courts"
    />
  );
}
