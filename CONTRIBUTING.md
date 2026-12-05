# Contributing to Grow the Game

Thanks for helping more people find a place to play! 🎾

## Ways to help

- **Fix court data.** Wrong location, missing lights, closed courts? Edit it on
  [OpenStreetMap](https://www.openstreetmap.org) (every court page links to the
  right spot). Fixes flow into the site on the next data refresh.
- **Report bugs or ideas.** Open an [issue](https://github.com/brian12346/growthegame/issues).
- **Write code.** Pick an issue, or open one first for bigger changes so we can agree on the approach.

## Development

```bash
npm install
npm run dev        # http://localhost:3000, uses sample data
npm run lint
npm run typecheck
npm run build
```

No accounts or keys are needed: without a `.env.local` the app runs on
`data/sample-facilities.json` (Rhode Island). Please make sure your change
works in sample mode.

## Pull requests

1. Fork the repo and create a branch from `main`.
2. Keep PRs focused: one feature or fix per PR.
3. Run `npm run lint`, `npm run typecheck` and `npm run build` before pushing (CI runs them too).
4. For UI changes, add a screenshot (desktop and mobile) to the PR description.
   Netlify also posts a deploy preview link on each PR.
5. Never commit secrets. `.env*` files are git-ignored except `.env.example`.

## Code guidelines

- All data access goes through `src/lib/data.ts`. Add new queries there, and
  give them a sample-data fallback.
- Server components by default; add `"use client"` only for interactive pieces
  (the map, the search box).
- This project uses a recent Next.js with Cache Components. Read the docs in
  `node_modules/next/dist/docs/` before relying on older Next.js habits.
- Keep the site accessible: real buttons and links, labels on inputs, good contrast.

## License

By contributing, you agree that your contributions are licensed under the
[Apache 2.0 License](LICENSE).
