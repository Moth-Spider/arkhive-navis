# The session islands, live (draft)

The islands and their boxes (`src/11-session-islands.js`) are built straight away from `data/sessions.js`, the hand-made copy of the club's sheet. Then `src/15-live-sessions.js` asks the database behind the MANGO website for the same sessions and items. If anything differs, the islands are rebuilt with the live data: a new session gets its own island and new items go into their box. The sheet stays the place where things are written. MANGO copies the sheet into the database every morning (05:17 UK time), the same way the MANGO site gets them.

## What is read, and what is not
- One read-only view, `sea_sessions`: for each London session, its number, date, themes and place, plus each item's title, media, author, library status, what it responds to, and the cover a curator added in MANGO (a path in the public `covers` bucket). Apart from the cover, that's the same as `data/sessions.js`.
- There are no people in it: nobody who brought, borrowed or read anything, no Ark IDs, no names. Nothing is written, and nothing about the person sailing is sent.
- It uses a plain `fetch`, not the Supabase library, so no extra script is loaded.
- The key in the file is Supabase's *publishable* key, which is public by design: it can only read what the database already lets anyone read. Ady agreed on 13 Dec 2026 that it stays: the rule now allows public, read-only browser keys (see `CLAUDE.md`). Never put the service-role key or any write key here. Without it, the islands simply stay as `data/sessions.js` has them.

## If the read fails
Nothing changes: the islands stay as `data/sessions.js` has them. The sea never depends on the MANGO website, only on its database, and not even on that.

## Covers
An item in focus shows a real cover when there is one, drawn over the typeset cover once it loads. That's the cover a curator added in MANGO, or else Open Library's cover for the title, the same way MANGO does it. Open Library is only asked for book-like media (book, poem, essay, script, manga, magazine, play), because it matches on title and would give films and songs the wrong picture. If an image fails, the typeset cover stays. Covers are only shown on box-shaped items, because the other forms have no face for one. Open Library is one more outside site the page calls.

## Item order
The database doesn't keep the sheet's row order. To make sure the ledger's item ids (`session:index`) keep pointing at the same items, items found in `data/sessions.js` keep its order and new ones go last.

## The view (Gabriel runs it once in the Supabase SQL editor)
Until it exists, the page logs one 404 for the live read and keeps the sheet copy.

```sql
create or replace view public.sea_sessions with (security_invoker = true) as
select s.number, s.date, s.themes, s.location, s.is_next,
       coalesce((select jsonb_agg(jsonb_build_array(r.title, r.media, r.author, r.status,
                                                   nullif(r.responding_to_title, ''), r.cover_path)
                                  order by r.title)
                 from public.records r where r.session_id = s.id), '[]'::jsonb) as items
from public.sessions s
join public.harbours h on h.id = s.harbour_id
where h.slug = 'london' and s.kind = 'standard' and s.number is not null and s.date is not null;
revoke all on public.sea_sessions from public, anon, authenticated;
grant select on public.sea_sessions to anon, authenticated;
```

## Open questions
- The dev panel's "go to session" list is made once at load, so a session that arrives live isn't in it until the page is reloaded.
- The island layout depends on how many items each session has. If a session gains items, its island grows and the ones after it can shift a little.
