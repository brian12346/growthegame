// Builds data/us-places.json: US cities and ZIP codes with their centers, so
// people can search "Providence" or "02903" even where we have no courts yet.
//
// Sources (both free to reuse):
//   * Cities: GeoNames "cities1000" (CC BY 4.0, https://www.geonames.org),
//     via the all-the-cities npm package. Places with 1,000+ people.
//   * ZIP codes: US Census Bureau ZCTA centers (public domain), via us-zips.
//
// Run with `node scripts/build-places.mjs` after updating either package.
// The output is committed so the site needs neither package at runtime.
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const cities = require("all-the-cities");
const zips = require("us-zips/array");

const round = (n) => Math.round(n * 1e4) / 1e4;

// [name, state, lat, lng, population], biggest first.
const usCities = cities
  .filter((c) => c.country === "US" && /^[A-Z]{2}$/.test(c.adminCode))
  .map((c) => [c.name, c.adminCode, round(c.loc.coordinates[1]), round(c.loc.coordinates[0]), c.population])
  .sort((a, b) => b[4] - a[4]);

// Drop duplicates of the same name in the same state (keep the biggest).
const seen = new Set();
const dedupedCities = usCities.filter(([name, state]) => {
  const key = `${name}|${state}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

// Index cities on a 0.5 degree grid to find the nearest one to each ZIP.
const grid = new Map();
const cell = (lat, lng) => `${Math.floor(lat * 2)}|${Math.floor(lng * 2)}`;
dedupedCities.forEach((c, i) => {
  const k = cell(c[2], c[3]);
  grid.set(k, [...(grid.get(k) ?? []), i]);
});
function nearestCity(lat, lng) {
  let best = -1;
  let bestD = Infinity;
  const kLat = Math.floor(lat * 2);
  const kLng = Math.floor(lng * 2);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      for (const i of grid.get(`${kLat + dy}|${kLng + dx}`) ?? []) {
        const c = dedupedCities[i];
        const d = (c[2] - lat) ** 2 + ((c[3] - lng) * Math.cos((lat * Math.PI) / 180)) ** 2;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
    }
  }
  return best;
}

// [zip, lat, lng, index of the nearest city in `cities` or -1]
const usZips = zips
  .map((z) => [z.zipCode, round(z.latitude), round(z.longitude), nearestCity(z.latitude, z.longitude)])
  .sort((a, b) => a[0].localeCompare(b[0]));

const out = {
  attribution:
    "Cities: GeoNames (CC BY 4.0, geonames.org). ZIP codes: US Census Bureau ZCTAs (public domain).",
  cities: dedupedCities,
  zips: usZips,
};
const file = join(process.cwd(), "data", "us-places.json");
writeFileSync(file, JSON.stringify(out));
console.log(`Wrote ${dedupedCities.length} cities and ${usZips.length} ZIP codes to data/us-places.json`);
