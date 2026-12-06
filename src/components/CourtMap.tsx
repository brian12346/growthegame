"use client";

import { useEffect, useRef } from "react";
import { maplibregl } from "@/lib/maplibre";
import type {
  ExpressionSpecification,
  GeoJSONSource,
  Map as MapLibreMap,
  MapGeoJSONFeature,
  Marker,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ACCESS_COLORS, bboxAround, circlePolygon } from "@/lib/facility";
import type { FacilitySummary } from "@/lib/types";

/** Free, keyless vector tiles from OpenFreeMap (https://openfreemap.org). */
export const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

type LatLng = { lat: number; lng: number };

export interface FlyTarget extends LatLng {
  zoom?: number;
  /** Changes on every request so the same place can be flown to twice. */
  key: number;
}

/** The circle being searched. `key` changes when the map should refit to it. */
export interface SearchArea extends LatLng {
  radius: number;
  key: number;
}

interface Props {
  facilities: FacilitySummary[];
  /** Where the map starts before there is a search area. */
  initialView: LatLng & { zoom: number };
  area: SearchArea | null;
  flyTo: FlyTarget | null;
  selectedId: number | null;
  hoveredId: number | null;
  userLocation: LatLng | null;
  /** When true, a click on the map picks a point instead of a court. */
  picking: boolean;
  onSelect: (id: number | null) => void;
  onHover: (id: number | null) => void;
  /** Called after the person pans or zooms the map themselves. */
  onMove: (center: LatLng, zoom: number) => void;
  onPick: (point: LatLng) => void;
}

const SOURCE = "facilities";
const AREA = "search-area";

const accessColor: ExpressionSpecification = [
  "match",
  ["get", "access"],
  ...Object.entries(ACCESS_COLORS).flat(),
  ACCESS_COLORS.unknown,
] as unknown as ExpressionSpecification;

const isSelected: ExpressionSpecification = ["boolean", ["feature-state", "selected"], false];
const isHovered: ExpressionSpecification = ["boolean", ["feature-state", "hover"], false];

function toGeoJSON(facilities: FacilitySummary[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: facilities.map((f) => ({
      type: "Feature",
      id: f.id,
      geometry: { type: "Point", coordinates: [f.lng, f.lat] },
      properties: {
        id: f.id,
        access: f.access,
        courts: f.court_count,
        name: f.name ?? "",
        lit: (f.lighted_count ?? 0) > 0,
      },
    })),
  };
}

function areaGeoJSON(area: SearchArea | null): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: area ? [circlePolygon(area, area.radius)] : [],
  };
}

export default function CourtMap({
  facilities,
  initialView,
  area,
  flyTo,
  selectedId,
  hoveredId,
  userLocation,
  picking,
  onSelect,
  onHover,
  onMove,
  onPick,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const loaded = useRef(false);
  const latest = useRef({ facilities, area });
  const userMarker = useRef<Marker | null>(null);
  const centerMarker = useRef<Marker | null>(null);
  // Keep the latest callbacks and mode without re-creating the map.
  const callbacks = useRef({ onSelect, onHover, onMove, onPick, picking });
  useEffect(() => {
    callbacks.current = { onSelect, onHover, onMove, onPick, picking };
  });

  // Create the map once.
  useEffect(() => {
    if (!container.current) return;
    const start = latest.current.area;
    const map = new maplibregl.Map({
      container: container.current,
      style: MAP_STYLE,
      center: [initialView.lng, initialView.lat],
      zoom: initialView.zoom,
      attributionControl: { compact: true },
      ...(start
        ? { bounds: bboxAround(start, start.radius), fitBoundsOptions: { padding: 24 } }
        : {}),
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    map.on("load", () => {
      // The search circle: a soft fill and a dashed ring.
      map.addSource(AREA, { type: "geojson", data: areaGeoJSON(latest.current.area) });
      map.addLayer({
        id: "area-fill",
        type: "fill",
        source: AREA,
        paint: { "fill-color": "#2fa66a", "fill-opacity": 0.06 },
      });
      map.addLayer({
        id: "area-line",
        type: "line",
        source: AREA,
        paint: {
          "line-color": "#0e3b2e",
          "line-width": 2,
          "line-opacity": 0.6,
          "line-dasharray": [2, 2],
        },
      });

      map.addSource(SOURCE, {
        type: "geojson",
        data: toGeoJSON(latest.current.facilities),
        cluster: true,
        clusterRadius: 36,
        // Only cluster when zoomed out past a ~25 mile radius.
        clusterMaxZoom: 8,
      });

      map.addLayer({
        id: "clusters",
        type: "circle",
        source: SOURCE,
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#0e3b2e",
          "circle-opacity": 0.9,
          "circle-stroke-color": "#dcf34a",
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

      // Each facility: a dot colored by access with its number of courts inside.
      map.addLayer({
        id: "points",
        type: "circle",
        source: SOURCE,
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": accessColor,
          // Zoom must be the outermost expression, so the highlight sits in each stop.
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            8,
            ["case", isSelected, 10, isHovered, 9, 7],
            10,
            ["case", isSelected, 13, isHovered, 12, 10],
            12,
            ["case", isSelected, 15, isHovered, 14, 11],
            15,
            ["case", isSelected, 16, isHovered, 15, 12],
          ],
          "circle-stroke-color": ["case", isSelected, "#10201a", isHovered, "#10201a", "#ffffff"],
          "circle-stroke-width": ["case", isSelected, 3, isHovered, 2.5, 2],
        },
      });
      map.addLayer({
        id: "point-count",
        type: "symbol",
        source: SOURCE,
        filter: ["!", ["has", "point_count"]],
        minzoom: 9.5,
        layout: {
          "text-field": ["to-string", ["get", "courts"]],
          "text-size": 11,
          "text-font": ["Noto Sans Bold"],
          "text-allow-overlap": true,
          "text-ignore-placement": true,
        },
        paint: { "text-color": "#ffffff" },
      });
      // Names appear once zoomed in enough to read them.
      map.addLayer({
        id: "point-name",
        type: "symbol",
        source: SOURCE,
        filter: ["all", ["!", ["has", "point_count"]], ["!=", ["get", "name"], ""]],
        minzoom: 13,
        layout: {
          "text-field": ["get", "name"],
          "text-size": 12,
          "text-font": ["Noto Sans Regular"],
          "text-anchor": "left",
          "text-offset": [1.3, 0],
          "text-max-width": 10,
          "text-optional": true,
        },
        paint: {
          "text-color": "#10201a",
          "text-halo-color": "#ffffff",
          "text-halo-width": 1.5,
        },
      });

      map.on("click", "clusters", async (e) => {
        if (callbacks.current.picking) return;
        const feature = e.features?.[0] as MapGeoJSONFeature | undefined;
        if (!feature) return;
        const source = map.getSource(SOURCE) as GeoJSONSource;
        const zoom = await source.getClusterExpansionZoom(feature.properties.cluster_id as number);
        const [lng, lat] = (feature.geometry as GeoJSON.Point).coordinates;
        map.easeTo({ center: [lng, lat], zoom });
      });
      map.on("click", (e) => {
        if (callbacks.current.picking) {
          callbacks.current.onPick({ lat: e.lngLat.lat, lng: e.lngLat.lng });
          return;
        }
        const hit = map.queryRenderedFeatures(e.point, { layers: ["points", "clusters"] })[0];
        const id = hit?.properties?.id;
        if (typeof id === "number") callbacks.current.onSelect(id);
        else if (!hit) callbacks.current.onSelect(null);
      });
      map.on("mousemove", "points", (e) => {
        if (callbacks.current.picking) return;
        const id = e.features?.[0]?.properties?.id;
        if (typeof id === "number") callbacks.current.onHover(id);
      });
      map.on("mouseleave", "points", () => callbacks.current.onHover(null));
      for (const layer of ["clusters", "points"]) {
        map.on("mouseenter", layer, () => {
          if (!callbacks.current.picking) map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", layer, () => {
          if (!callbacks.current.picking) map.getCanvas().style.cursor = "";
        });
      }

      loaded.current = true;
    });

    // Only moves the person made (not our own fitBounds/flyTo) carry originalEvent.
    map.on("moveend", (e) => {
      if (!("originalEvent" in e) || !e.originalEvent) return;
      const c = map.getCenter();
      callbacks.current.onMove({ lat: c.lat, lng: c.lng }, map.getZoom());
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
    // The map is created once; later view changes go through area and flyTo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push new courts into the map.
  useEffect(() => {
    latest.current.facilities = facilities;
    const map = mapRef.current;
    if (!map || !loaded.current) return;
    (map.getSource(SOURCE) as GeoJSONSource | undefined)?.setData(toGeoJSON(facilities));
  }, [facilities]);

  // Draw the search circle and fit the map to it.
  const fittedKey = useRef<string | null>(area ? `${area.key}:${area.radius}` : null);
  useEffect(() => {
    latest.current.area = area;
    const map = mapRef.current;
    if (!map) return;
    const draw = () =>
      (map.getSource(AREA) as GeoJSONSource | undefined)?.setData(areaGeoJSON(area));
    if (loaded.current) draw();
    else map.once("load", draw);

    centerMarker.current?.remove();
    centerMarker.current = null;
    if (area) {
      const dot = document.createElement("div");
      dot.className = "h-3 w-3 rounded-full border-2 border-white bg-court shadow";
      dot.setAttribute("aria-hidden", "true");
      centerMarker.current = new maplibregl.Marker({ element: dot })
        .setLngLat([area.lng, area.lat])
        .addTo(map);
      if (fittedKey.current !== `${area.key}:${area.radius}`) {
        fittedKey.current = `${area.key}:${area.radius}`;
        const [w, s, e, n] = bboxAround(area, area.radius);
        map.fitBounds(
          [
            [w, s],
            [e, n],
          ],
          { padding: 24, duration: 800 },
        );
      }
    }
  }, [area]);

  // Highlight the selected and hovered facility.
  const previous = useRef<{ selected: number | null; hover: number | null }>({
    selected: null,
    hover: null,
  });
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded.current) return;
    const set = (id: number | null, state: Record<string, boolean>) => {
      if (id !== null) map.setFeatureState({ source: SOURCE, id }, state);
    };
    set(previous.current.selected, { selected: false });
    set(previous.current.hover, { hover: false });
    set(selectedId, { selected: true });
    set(hoveredId, { hover: true });
    previous.current = { selected: selectedId, hover: hoveredId };
  }, [selectedId, hoveredId, facilities]);

  useEffect(() => {
    if (!flyTo || !mapRef.current) return;
    const map = mapRef.current;
    map.easeTo({
      center: [flyTo.lng, flyTo.lat],
      zoom: flyTo.zoom ?? Math.max(map.getZoom(), 14),
      duration: 600,
    });
  }, [flyTo]);

  useEffect(() => {
    const map = mapRef.current;
    if (map) map.getCanvas().style.cursor = picking ? "crosshair" : "";
  }, [picking]);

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
