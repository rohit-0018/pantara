# 42 · Contacts: the umbrella CRM and the daily view (2026-12-04)

> **Hidden (Rohit 2026-12-09):** built, tested and wired, but not shown while what exists is finished. `ui/nav-places` `HIDDEN_PLACES` leaves it out of the rail, the places grids, the guide and the tour; every `/contacts` page is not found (`contacts/layout.tsx`); a profile shows neither "Add to your contacts" nor "Where you fit". To show it, take `/contacts` out of `HIDDEN_PLACES` and add `contacts` to `core/features.ts` in a reviewed PR.

Source: Kirill's chat of 2026-12-03, 9:31 to 9:33 PM (pasted by the user 2026-12-04). He asks for it "within 7 days or so", as part of
"the big push towards the automation engine", "interconnected with Pantara Life".

## What he asked for, one requirement a line

| # | Requirement (his words, cut) | What is built (2026-12-04) | What waits, and on whom |
|---|---|---|---|
| C1 | An "umbrella" CRM that connects to X, Telegram, Granola, Plaid, WhatsApp, Instagram, LinkedIn, Substack, email | `/contacts`: one list of people per company. Every contact carries handles on any of those channels; **Channels** (`/contacts/channels`) lists each with its state | Live connections need each platform's API access (OPEN-ASKS C-1): a member asks for a channel and the request is kept (`crm_channel_asks`) |
| C2 | …enriches and reconciles contacts across them | Import from a **LinkedIn Connections.csv**, a **Google / Outlook CSV**, a **phone vCard** (.vcf, which is where WhatsApp and Telegram numbers live) or a pasted list. A row whose email, phone or handle is already known joins that contact (never a duplicate); **Merge** joins two by hand. An email at a company's domain, or a handle equal to a Pantara company's, links the contact to that company | — |
| C3 | Daily dashboard, the "central nerve portal" | `/contacts` opens on **Today**: what changed for the people you track since yesterday, newest first, with counts in one strip | — |
| C3a | Latest updates from priority founders and prospects the user told it to track | Mark **Priority**: their linked company's Wire posts, confirmed work, new jobs and every logged update reach Today | Updates from X/LinkedIn wait on C1 |
| C3b | Alerts when close friends have a major life announcement | Mark **Close friend** (only you see it; never shared with the team): their life updates sit in their own band at the top of Today | Their sources are Pantara Life (not built, DEVIATIONS 2026-10-13) and the channels (C1): until then, life updates are logged by hand or imported |
| C3c | Articles from favourite contacts on X on topics the user cares about | Mark **Favourite** and give yourself topics: their posts and logged articles whose words match a topic are listed under **Reading** | X articles wait on C1 |
| C4 | Search for a lead: scavenge across platforms for mutuals, continuously, for 2 weeks | **Watch for mutuals** on any contact or company: a watch runs every day for 14 days (`crm.watch` job), looking for the shortest path through companies you have worked with, teammates who already know them, and your own contacts at their company. Each new find is kept and notified once | Other platforms' graphs wait on C1 |
| C5 | Autonomously self-enriching from new interactions (Granola notes, email, messages, LinkedIn, X) | Every Pantara message from a linked company is added to that contact's timeline by itself (listener on `message.sent`). Paste a note (Granola, a call, an email): emails, phones, LinkedIn / X / Telegram / Instagram / Substack links and @handles in it are added to the contact as handles, said as "found in a note" | Granola and mail sync wait on C1 |
| C6 | One place to respond to any channel; the agent copies it to the channel it came in on | **Reply** on a contact picks the channel the last message came in on. Pantara sends through the inbox; every other channel opens with the words already in it (mailto, wa.me, t.me, LinkedIn, X) and the reply is logged on the timeline | Sending without opening the app waits on C1 |
| C7 | CPQ engine: recommend which contacts to engage and draft a customised DM | **Engage next** on Today: each contact scored by priority, how long since you last spoke, what their company needs that you do, new finds and fresh updates, with the reason in words. **Draft a message** writes one for the channel (Pantara AI; the rules write a plain one when no model is on) | Prices for the draft (credits): OPEN-ASKS A4 |
| C8 | Collaboration: cross-check contacts and collaborate with the team | Contacts are the company's: every member sees and adds to them, notes carry their author, **Who knows them** names each teammate who logged them or spoke with them. A contact can be kept private (yours alone) | — |
| C9 | Automated verticals on a profile: supply chain fit, joint venture through someone they know | A person's profile and a contact's page show **Where you fit**: they could supply you, you could supply them, the same field (overflow), and **through someone they know**: a company they confirmed work with whose field you need, or a company new on Pantara in the last 60 days that needs what you do | Supply chains richer than fields (parts, volumes) need the data Kirill wants matched (OPEN-ASKS C-2) |
| C10 | Interconnected with Pantara Life | Close friends and life updates are the first Life data; Life itself is still not built | Life (DEVIATIONS 2026-10-13) |

## The model (migration 0127)

- `crm_contacts`: company, owner person, `private`, name, headline, org, linked company and person, topics, last touch, `merged_into`,
  `demo`. Team contacts are seen by every member of the company; a private one by its owner alone (`modules/crm/queries` `seen`, in SQL on every read).
- `crm_handles`: contact, channel (`email phone x telegram whatsapp linkedin instagram substack granola pantara`), the value normalised
  (lowercase, no @, digits only for a phone), source. One value a channel within a company's team contacts (unique index), so an import can
  only join, never duplicate.
- `crm_marks`: a person's own marks on a contact (`priority close favourite`). Marks are never shared.
- `crm_events`: the timeline. `kind` (`note message update life article reply`), channel, direction, body, url, at, who logged it, and
  `message_id` for a Pantara message so the listener never adds one twice.
- `crm_watches` and `crm_finds`: a watch for mutuals, 14 days long, and each thing it found (unique per watch and key).
- `crm_topics`: a person's topics for Reading. `crm_channel_asks`: who asked for which channel to be connected.

## Rules

- Every write is an act in `modules/crm/acts`, calling `may(actor, "crm.keep")` (a member of a company, any role: a viewer keeps
  contacts too, they are people, not company money). A private contact is changed by its owner alone.
- Nothing is sent outside Pantara by Pantara. A reply on another channel opens that channel with the words in it; the member presses send.
- A person's data export holds the contacts they added (team and private), what they logged, their marks, topics, watches and channel asks; contacts leave with the company when it is deleted (cascade).
- Engage next and Where you fit are computed from rows in the database every time; nothing is generated and stored.

## Where it lives

- Pages: `/contacts` (Today), `/contacts/all`, `/contacts/<id>`, `/contacts/watches`, `/contacts/channels`; Where you fit and Add to contacts on
  `/record/<company>/people/<id>`. Rail place Contacts after Inbox (DEVIATIONS 2026-12-04).
- Module `src/modules/crm`: `schema.ts`, `handles.ts` (normalise, find in a note, parse imports, reply links), `engage.ts` (Engage next),
  `verticals.ts` (Where you fit), `queries.ts`, `today.ts`, `draft.ts`, `acts/` (contacts, timeline, import, watch), `events.ts` (`message.sent`
  → timeline), `jobs.ts` (`crm.watch` daily at 07:00 London, `crm.watchOne` when a watch starts), `ui/`.
- AI: `core/engine/draft-outreach.ts` (`draftOutreach` on the engine port, cheap model), metered as `crm_draft`; the rules draft when no model.
- Rate limits: `crm.import` 20 an hour, `crm.draft` 60 an hour, per person.
- Demo data: `npm run seed:contacts` (after seed:local and seed:demo; every row `demo=true`).
- Tests: `src/modules/crm/__tests__/crm.test.ts` (acts, refusals, visibility with an outsider, a teammate and the owner, import, the inbox
  listener, the watch, Today, Engage next, Where you fit), `handles.test.ts` (the pure parts), journey `tests/journeys/contacts.spec.ts`.

## The look

Today opens on **Engage next**, the one loud thing on the page: index cards on a persimmon-tinted room, each with a tab that names the reason
in a word (Waiting on you, Priority, Has news, A way in, Good fit, Gone quiet), dealt in once on load and still under reduced motion. The rest
is hairline lists in plain cards; Close friends is the one block tinted, as it is the viewer's alone. Tokens only, so night and light hold.
