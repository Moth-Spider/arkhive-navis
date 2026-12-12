# The shared sea: a first plan (draft, to push against)

Nothing here is decided. It is what Ady asked for, plus Claude's first idea of the simplest way to do it.

## What Ady asked for
- Free, open, accessible to everyone; never monetised. Owned by Moth and Spider.
- Asynchronous. You can feel traces of other people. No chat, no talking.
- Maybe the ghost outline of other ships that are online now.
- Small: about 10 people at each in-person session. Members are not under 18.
- The simplest solution.

## A simple shape (unconfirmed)
1. **No accounts.** Each browser makes a random anonymous id and keeps it in `localStorage`. Nothing personal is asked for or stored.
2. **A tiny shared store** holds only: a ship's position, heading and boat colours, plus a time. No free text anywhere, so there is nothing to moderate and nothing to leak. Polled every 10 to 30 seconds; positions are smoothed in the browser.
3. **Ghost ships** are drawn with the existing school-of-ships renderer (a faint, glassy clone with its own colours), fading out after the person leaves.
4. **Traces** (optional): a position left behind fades over minutes or hours, so you can feel that someone passed.
5. **Hosting:** the site on GitHub Pages (free). The store is the open question: it needs a free tier we can trust and that Moth and Spider own (not one person's personal account).
6. **Safety:** validate every message against a fixed schema, rate-limit writes, keep a short privacy note on the page saying exactly what is kept and for how long.

## To decide with Ady and Gabriel
- Which store, and who holds the account. (Not decided. Do not sign up for anything with a personal account without agreeing.)
- How long traces live, and whether ghosts show colours or only outlines.
- Whether people can choose to be invisible.
- What "GBrain" is, if it is part of this.
