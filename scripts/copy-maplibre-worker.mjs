// MapLibre runs map rendering work in a Web Worker that ships as its own file.
// Bundlers don't copy that file, so we copy it into public/ before dev/build
// and point MapLibre at it (see src/lib/maplibre.ts).
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const pkgPath = require.resolve("maplibre-gl/package.json");
const { version } = JSON.parse(readFileSync(pkgPath, "utf8"));
const src = join(dirname(pkgPath), "dist", "maplibre-gl-worker.mjs");
const outDir = join(process.cwd(), "public", "maplibre");
mkdirSync(outDir, { recursive: true });
copyFileSync(src, join(outDir, `worker-${version}.mjs`));
console.log(`Copied MapLibre worker ${version} to public/maplibre/`);
