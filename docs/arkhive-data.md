# The Arkhive's isles: data from the MANGO site (draft)

`src/11-arkhive-isles.js` puts one small glass islet on the sea for each session of the London Arkhive, labelled with its number and date. The data comes from the database behind the MANGO website (Supabase project `mncjlfcnpnpwbrxfozsa`). Nothing is decided; it is a first shape to push against.

## What is read, and what is not
- One read-only view, `sea_isles`: each session's number, date, kind, themes, chart position (`pos_x`, `pos_z`), whether it is next, and how many records it holds.
- No names, no Ark IDs, no boat colours, no record titles. Nothing is written, and nothing about the person sailing is sent.
- It uses plain `fetch`, not the Supabase library, so no extra third-party script is loaded.
- The key in the file is Supabase's *publishable* key. It is public by design: it can only read what the database already lets anyone read. It is still a key in the repo, which the working rules say no to, so **Ady decides** whether it stays.

## If the read fails
The page falls back to `assets/arkhive-isles.json`, a snapshot taken on 13 Dec 2026. The sea never depends on the MANGO website itself, only on its database, and not even on that if the snapshot is there.
To refresh the snapshot, save the output of
`https://mncjlfcnpnpwbrxfozsa.supabase.co/rest/v1/sea_isles?select=number,date,date_label,kind,themes,pos_x,pos_z,is_next,record_count`
(with the header `apikey: <the key in the script>`) as the `isles` list in that file.

## Where the isles go
MANGO's chart has its own Yanartas. The script turns and scales MANGO's chart so that MANGO's origin is the boat's start and MANGO's Yanartas lands on our Yanartas (`ISL`). Today that is a scale of about 0.93. If `ISL.z` goes back to 27420, the isles spread out with it (about 10 times wider). A session that would land on the island is moved to its shore. The islets have no collisions yet: the boat passes through them.

## The view (run once in the Supabase SQL editor, by Gabriel)
Until it exists, the page logs a 404 for the live read and uses the snapshot.

```sql
create or replace view public.sea_isles with (security_invoker = true) as
select s.id, h.slug as harbour, s.number, s.date, s.date_label, s.kind::text as kind, s.themes,
       s.pos_x, s.pos_z, s.is_next,
       (select count(*) from public.records r where r.session_id = s.id)::int as record_count
from public.sessions s join public.harbours h on h.id = s.harbour_id
where s.pos_x is not null and s.pos_z is not null;
revoke all on public.sea_isles from public, anon, authenticated;
grant select on public.sea_isles to anon, authenticated;
```

## Open questions
- Ady: the look of the islets and labels (placeholder glass mounds now), and whether the key may stay.
- Should the isles be solid (collisions), and should the next session look different?
- Later, maybe: record titles as cargo on each isle. People's names only if the group wants them.
