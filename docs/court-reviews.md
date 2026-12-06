# Court reviews and photos

Signed-in players can add to any court page (`/courts/<slug>#reviews`):

- **A review**: 1 to 5 stars, what they saw (surface, nets, lights, how busy,
  restrooms, water, parking, windscreens, shade, practice wall, pickleball
  lines) and a few words. One review per player per court; they can edit or
  delete it.
- **Photos** of the courts, with an optional caption. They can delete their own.

The court page shows the average rating, the most mentioned conditions, photos
and reviews. The map popup shows the rating, up to 4 photos, the top 4
conditions and the latest written review
(`/api/facilities/<slug>/community`, cached for 5 minutes).

Code: `src/lib/court-content.ts` (reads), `src/app/courts/community-actions.ts`
(writes), `src/components/community/`, choices in `src/lib/review-options.ts`.

## Setup

Needs player accounts (see [player-accounts.md](player-accounts.md)) and this
migration, which also creates the public `court-photos` storage bucket:

```
supabase/migrations/20261206030000_court_reviews_photos.sql
```

Until it's applied, the reviews section simply doesn't show.

## What the database enforces

- Anyone can read visible reviews and approved photos. Logged-out visitors
  can't read `user_id`, and photo file names (`<facility id>/<uuid>.webp`)
  don't include it. Signed-in players see a reviewer's name only if they can
  see that profile, and never see posts from players they blocked or who
  blocked them.
- **Reviews go live right away. Photos start as `pending`** and only their
  uploader sees them until a reviewer approves them.
- Reports (`content_reports`): one per player per post, 30 per player per day,
  not on your own posts. Anything **reported by 3 different players is hidden**
  until a reviewer looks. Nobody can read reports through the API.
- Limits: 20 reviews and 20 photos per player per day, 10 photos per player
  per court, reviews up to 1,500 characters, no links in reviews or captions.
- A photo file can only be uploaded for a `court_photos` row the same player
  just created, so storage can't be used for anything else. Files are WebP or
  JPEG, at most 1 MB.

## Photo location data

Phone photos often carry the GPS position they were taken at. Two layers
remove it:

1. The browser redraws the photo on a canvas (longest side 1600px) and
   re-encodes it, which drops all metadata.
2. The server checks the file really is JPEG or WebP and strips any EXIF,
   XMP, IPTC and comment data that's left (`src/lib/image-metadata.ts`), so a
   script that skips the browser step still can't store location data.

## Moderating

For now, in the Supabase dashboard:

- **New photos**: Table editor → `court_photos`, filter `status = pending`.
  Open the photo at
  `<SUPABASE_URL>/storage/v1/object/public/court-photos/<path>`. Set `status`
  to `approved` (and `reviewed_at`), or `rejected` and delete the file from
  Storage → `court-photos`.
- **Reports**: `content_reports` where `status = open`. Hidden posts are
  `court_reviews.status = 'hidden'` and `court_photos.status = 'hidden'`. Put
  a post back (`visible` / `approved`) or take it down (`removed` /
  `rejected`), then mark the report `reviewed` or `actioned`.

Handy query:

```sql
select 'photo' kind, id, facility_id, status, report_count, created_at
from court_photos where status in ('pending', 'hidden')
union all
select 'review', id, facility_id, status, report_count, created_at
from court_reviews where status = 'hidden'
order by created_at;
```

## Later

- A moderation page on the site for trusted volunteers.
- Feed the condition tags back into the court data (for example, "lights out"
  from several recent reviews flags the court for a check).
