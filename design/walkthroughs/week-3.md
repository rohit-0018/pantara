# Walkthrough · Week 3 — Reputation, people and network

Run on the latest build. `npm run journeys` scripts steps 1–7 (`tests/journeys/week-3.spec.ts`).

## Script
1. **Record** (§A company record · 1, 2, 6; §How a record looks · 4, 7, 8): after a job is confirmed, the holder's record lists it with "counter-signed by"; the score moved and `/record/[handle]/history` shows the row. Settings → Record: set location to counterparties → a stranger sees no location, the counterparty does; "Seeing it as public" preview lowers what you see without signing out.
2. **Licence** (§A company record · 6, U2): declare a licence; your own confirmation is refused; a verified outsider confirms it and is named.
3. **Credential** (§A company record · 8, U4): make a credential link; open it in a private window: it reads the live record and says "valid"; revoke it and it says so.
4. **Vouch** (§Vouches · 1–5): offer a vouch on another record; nothing shows anywhere; the recipient sees one request; confirm → it lists on the record with the line "Vouches do not move the public score".
5. **Directory and shortlist** (§Finding a company · 1–4, 8, 9): search by name, narrow by field, sort by score; shortlist two and compare them; invite one to an open job from the shortlist.
6. **Shared page** (§Two companies together): `/with/[handle]` shows every job between you, who waits on whom, the concentration warning when it applies; a stranger gets 404 until you open it.
7. **Messages** (§Messages · 6–8): set "who may write to you" to nobody; a message from another company is held and they are told; set it to anyone → the message is released and lands in your inbox with an accurate unread count.
8. **Society** (§Societies · 2–6, 10, 11): open a room with a score bar; a low-score company is refused with "what would pass"; open the door; they join; post inside the room; post a job scoped to the room: it is invisible on the market to outsiders.
9. **Wire** (§The feed · 1–4): post, reply, like, quote; attach an open job and have another company offer to fill it: the offer is a request in your inbox.
10. **Network** (§The network · 1–6): the line to your counterparty, reach beyond it, a shortest path, the gaps, and an introduction request that lands as a request.
11. **Race**: opt in; appear on the height board only after a counterparty confirmation.

## Status 2026-10-14
Everything above is built and unit-tested (`records`, `vouches`, `directory`, `pairs`,
`messages`, `societies`, `feed`, `network`, `race` tests). The journey scripts steps 1, 4,
5, 7, 8 and 9 end to end on a production build.
