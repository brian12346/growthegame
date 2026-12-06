# Grow the Game 🎾

**One mission: get more people playing tennis.** That means helping people find a
partner, find a court, get (or give) a lesson, and get gear. Grow the Game is free,
open source and community built, live at [growthegame.tennis](https://growthegame.tennis).
Court finding is live first; the other pieces are on the way.

Logo, colors, type and voice live at [/brand](https://growthegame.tennis/brand).

- **Find courts near me:** pick a city, zip code or your location and how far you'll go
  (1 to 50 miles), and see every court in that circle on a map and a list, nearest first.
- **Court pages:** number of courts, lights, surface, fees, booking links and directions.
- **Hitting partners:** sign in, make a player profile, pick home courts and
  find players near you at your level. See [docs/player-accounts.md](docs/player-accounts.md).
- **Open data:** court locations come from [OpenStreetMap](https://www.openstreetmap.org),
  so anyone can fix a mistake at the source. Signed-in players can also suggest
  edits (hours, how to book, lights…) or add missing courts for review.
  See [docs/court-suggestions.md](docs/court-suggestions.md).

Contributions are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Run it locally

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
git clone https://github.com/brian12346/growthegame.git
cd growthegame
npm install
npm run dev
```

Open <http://localhost:3000>. With no configuration the site uses a bundled
sample of real data (every court in Rhode Island), so you can work on
everything without a database account.

### Using the full database (optional)

Copy `.env.example` to `.env.local` and fill in the Supabase URL and
publishable key. Maintainers can share these; they only grant read access.

## How it's built

| Piece | Choice |
| --- | --- |
| Framework | [Next.js](https://nextjs.org) (App Router, Cache Components) + TypeScript |
| Styling | [Tailwind CSS](https://tailwindcss.com) |
| Map | [MapLibre GL JS](https://maplibre.org) with free [OpenFreeMap](https://openfreemap.org) tiles (no API key) |
| Data | [Supabase](https://supabase.com) Postgres + PostGIS, read through `src/lib/data.ts` |
| Hosting | [Netlify](https://www.netlify.com) (Next.js runtime, zero config) |

```
src/
  app/
    page.tsx                 "Find courts near me" (map + list)
    courts/[slug]/page.tsx   Court detail page
    players/                 Partner search, player pages, block and report
    profile/                 Edit your player profile and home courts
    signin/, auth/callback/  Sign in with email link or Google
    api/facilities/route.ts  Courts inside a map area (bbox)
    api/search/route.ts      City / zip / name search
  components/                Map, search box, list
  lib/
    data.ts                  All data access (Supabase or sample data)
    facility.ts              Shared helpers (labels, colors, distance)
    types.ts                 Data types
data/sample-facilities.json  Sample data used when no database is configured
```

### Data model

- **facilities**: a place with tennis courts (a park, school, club…), with
  location, `access` (public, school, club, residential, private, unknown),
  court counts, lights, surfaces, fees and links.
- **courts**: individual courts from OpenStreetMap, linked to a facility.

## Deploying

The site is hosted on Netlify, which detects Next.js and sets up its
[Next.js runtime](https://docs.netlify.com/frameworks/next-js/overview/)
`netlify.toml` sets the build command and Node version, and enables the
Next.js runtime plugin explicitly (without it every page is a 404).

1. In Netlify, choose **Add new project → Import an existing project → GitHub**
   and pick this repository. Netlify reads the settings from `netlify.toml`.
2. Under **Project configuration → Environment variables**, add
   `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (scopes: Builds and Functions).
   Without them the deployed site shows the Rhode Island sample data.
3. Deploy. Every pull request then gets a deploy preview link, posted on the
   PR as a comment and a check. A PR opened before the site was connected gets
   its first preview on its next push.
4. Custom domain: **Domain management → Add a domain** → `growthegame.tennis`,
   then follow Netlify's DNS instructions at your registrar.

## License

Code: [Apache 2.0](LICENSE).
Court data: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
available under the [Open Database License](https://opendatacommons.org/licenses/odbl/).
Map tiles: [OpenFreeMap](https://openfreemap.org), © OpenMapTiles, data from OpenStreetMap.
