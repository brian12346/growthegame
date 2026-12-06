# Court suggestions

Players can fix and add to the court data from the site:

- **Suggest an edit** on any court page (`/courts/<slug>/suggest`): name, number
  of courts, lights, surface, who can play, hours, how you get a court
  (walk-up, reserve online, by phone…), reservation link, booking details,
  cost, website and phone. Or flag the courts as gone.
- **Add a missing court** from the map: tap the button, tap the spot, fill in
  what you know (`/courts/add?lat=…&lng=…`).

Suggestions never change the court data directly. They land in a review queue,
the `court_suggestions` table, with status `pending`.

## Setup

Suggestions need player accounts (see [player-accounts.md](player-accounts.md))
and the `court_suggestions` migration:

```
supabase/migrations/20261206000000_court_suggestions.sql
```

Without accounts the pages still work: they point people to OpenStreetMap
instead.

## What the database enforces

- Only signed-in players can suggest, and each row records who did.
- Players can read only their own suggestions. Nobody can edit, delete or
  change the status of a suggestion through the API.
- `changes` holds only the fields the player changed, from a fixed list, at
  most 4 KB.
- At most 30 suggestions per player per day.

## Reviewing

For now, review in the Supabase dashboard (Table editor → `court_suggestions`,
filter `status = pending`). For each one:

1. Check it makes sense (look at the spot on a map, the court's website).
2. Apply it:
   - **Things OpenStreetMap tracks** (the court itself, name, number of courts,
     lights, surface, access, opening hours, website, phone): make the edit on
     [OpenStreetMap](https://www.openstreetmap.org) by hand, then put the
     changeset number in `osm_changeset`. The next data refresh brings it into
     `facilities`, and every other map that uses OSM gets the fix too. Only
     add what you can verify yourself or from the court's own website; OSM
     doesn't accept data copied from Google Maps or other maps, and its
     [automated edits policy](https://wiki.openstreetmap.org/wiki/Automated_Edits_code_of_conduct)
     rules out pushing suggestions to OSM by script.
   - **Things OSM doesn't track well** (how to book, reservation link, booking
     details): update `facilities` directly.
3. Set `status` to `accepted`, `rejected` or `duplicate`, and `reviewed_at`.

## Later

- A review page on the site for trusted volunteers, so nobody needs dashboard
  access.
- Keep site-only fields (booking, reservation link) in their own table so a
  data refresh from OSM can't overwrite them.
- Structured booking data (`booking`, `reservation_url`, `booking_notes`) is
  groundwork for booking courts through Grow the Game.
