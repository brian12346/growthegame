# Data files

`sample-facilities.json` holds every tennis facility in Rhode Island from the
Grow the Game database. The app uses it automatically when `SUPABASE_URL` and
`SUPABASE_PUBLISHABLE_KEY` aren't set, so contributors can run the site with no
accounts.

The data is derived from OpenStreetMap: © OpenStreetMap contributors, licensed
under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/).

## us-places.json

Every US city and town with 1,000+ people, and every ZIP code, with its center
point. The court map uses it to search "Providence" or "02903" even where we
have no courts yet. Rebuild it with `node scripts/build-places.mjs`.

- Cities: [GeoNames](https://www.geonames.org) `cities1000`, licensed under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- ZIP codes: US Census Bureau ZIP Code Tabulation Areas (public domain).
