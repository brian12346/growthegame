# Player accounts

Players can sign in, make a profile (name, NTRP level, what they like to play,
when they're free), pick up to 5 home courts, and find hitting partners whose
home courts are near them.

## How it works

| Piece | Where |
| --- | --- |
| Sign in (email link, Google) | Supabase Auth, `src/app/signin`, `src/app/auth/callback` |
| Session refresh | `src/proxy.ts` |
| Player data access | `src/lib/players.ts` (runs as the signed-in player) |
| Profile editor | `src/app/profile` |
| Partner search, player pages, block and report | `src/app/players` |
| Hit requests and messages | `src/app/requests`, `src/lib/requests.ts` |
| "Players who play here" on court pages | `src/components/players/PlayersHere.tsx` |
| Tables, security rules, search function | `supabase/migrations/*_player_profiles.sql`, `*_home_court_details.sql` |
| Home court picker (courts near you by name) | `src/components/players/HomeCourtPicker.tsx`, `/api/courts/near` |

### Privacy and safety rules (enforced in the database)

- Only signed-in players can see other players. Search engines and anonymous
  visitors see nothing.
- Players pick home courts (and say if they're a member, guest, or it's a
  public court). Each can be shown or hidden (`home_courts.listed`); hidden
  courts are visible only to their owner, so they never match in partner
  search or "Players who play here". Partner search means "players whose home courts are near here".
- A street address is optional and readable only by its owner
  (`player_addresses`). It's geocoded once with the free US Census geocoder
  (`src/lib/geocode.ts`). If the player ticks "I have a court at home, or I
  play near home", `players_near_home()` counts it in partner search, but it
  returns only the player id, their city and whole miles, never the address
  or coordinates.
- Emails stay in Supabase Auth and are never exposed by the API.
- Blocking hides both players from each other everywhere, and the blocked
  player isn't told.
- Reports are write-only: players can file them, nobody can read them through
  the API. Review them in the Supabase dashboard (`public.reports`).
- Players can hide their profile from search at any time.
- Hit requests and their messages are visible only to the two players, and a
  block either way hides them. Messages open only after a request is accepted.
  Limits: one open request per pair, 10 new requests a day, 60 messages an hour.

Row level security does the enforcing, so a bug in the site can't leak
profiles that the database wouldn't hand out.

## Running locally

Accounts are off unless `ACCOUNTS_ENABLED=true` and the Supabase variables are
set, so contributors without database access can work on everything else.
With them off, the account pages explain that they're off and the header has no
sign in button.

## Turning accounts on (maintainers)

### 1. Apply the migration

Run `supabase/migrations/20261205215229_player_profiles.sql` and
`supabase/migrations/20261206000634_profile_photos.sql` against the
database (Supabase dashboard → SQL editor, or `supabase db push`).

### 2. Supabase auth settings

In the Supabase dashboard for the project:

1. **Authentication → URL Configuration**
   - Site URL: `https://growthegame.tennis`
   - Redirect URLs:
     - `https://growthegame.tennis/**`
     - `https://deploy-preview-*--growthegame.netlify.app/**`
     - `http://localhost:3000/**`
2. **Authentication → Emails → Templates**, for both **Magic link** and
   **Confirm signup**, change the link to:
   ```html
   <a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Sign in to Grow the Game</a>
   ```
   With this link, the email works even when it's opened in a different
   browser or app from the one that asked for it (common on phones).
3. **Authentication → Emails → SMTP Settings**: Supabase's built-in email
   only sends a few emails an hour and is meant for testing. Before launch,
   connect a real email service (for example Resend, Postmark or Amazon SES).

### 3. Google sign in

In [Google Cloud Console](https://console.cloud.google.com):

1. Create a project (for example "Grow the Game").
2. Open **Google Auth Platform → Get started**. App name "Grow the Game",
   your support email, audience **External**.
3. **Branding**: add `growthegame.tennis` and `supabase.co` as authorized
   domains, plus links to the home page.
4. **Data access**: keep the default `openid`, `email` and `profile` scopes.
   Those don't need Google's review.
5. **Clients → Create client → Web application**:
   - Authorized JavaScript origins: `https://growthegame.tennis`
   - Authorized redirect URIs: `https://<project-ref>.supabase.co/auth/v1/callback`
     (Supabase shows the exact URL on its Google provider page)
6. Copy the client ID and client secret.
7. **Audience → Publish app**, so anyone (not only test users) can sign in.
8. Optional but recommended: to make Google's sign in screen say "Grow the
   Game" instead of the Supabase address, fill in **Branding** with the home
   page, `https://growthegame.tennis/privacy` and `https://growthegame.tennis/terms`,
   verify `growthegame.tennis` in [Google Search Console](https://search.google.com/search-console),
   then click **Verify branding**. (A Supabase custom domain such as
   `auth.growthegame.tennis` also fixes it, on a paid plan.)

Then in Supabase: **Authentication → Sign In / Providers → Google**, turn it
on and paste the client ID and secret.

### 4. Netlify environment variables

Add these alongside `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`, then
redeploy:

| Variable | Value |
| --- | --- |
| `ACCOUNTS_ENABLED` | `true` |
| `AUTH_GOOGLE_ENABLED` | `true` once step 3 is done (hides the Google button until then) |

## Not built yet

- Deleting your account from the site (for now, ask a maintainer)
- A moderation screen for reports
- Email notifications for new requests and messages (needs Resend set up)
