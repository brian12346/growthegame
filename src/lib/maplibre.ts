import * as maplibregl from "maplibre-gl";
import { version } from "maplibre-gl/package.json";

// The worker file is copied into public/ by scripts/copy-maplibre-worker.mjs.
maplibregl.setWorkerUrl(`/maplibre/worker-${version}.mjs`);

export { maplibregl };
