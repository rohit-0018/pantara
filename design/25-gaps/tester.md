# Round 25: tester pass

Date 2026-10-18. Run against the local dev server on http://localhost:3000 with my own headless Chromium (Playwright, driven from the scratchpad). Each user had a separate browser context: poster@ (Harbor Mint Labs), builder@ (Kestrel Audits), the operator, dev-solo (Sol Okafor), dev-owner (Dev Co), a new company made through /join (qa+r25t1@pantara.test, "R25 Close Me Co"), its invited colleague (qa+r25t2@pantara.test), and a logged-out context.
Screenshots are in `/tmp/claude-1000/-home-rohitp-Downloads-Telegram-Desktop-pantara-handover/8e94657e-7a4b-4e53-9194-23904191e7c0/scratchpad/r25t/shots/` (written `shots/` below). Downloads are in `.../r25t/dl/`. Spec line numbers refer to `design/23-gaps/spec.txt`.

Data created:
- Rooms R25 Open room and R25 Score room (Harbor Mint), R25 Field room and R25 Invite room (Sol Okafor; Invite was then handed to Kestrel), R25 Vote room (Dev Co).
- Room-only job J-SCAAACP (Kestrel, scoped to R25 Open room). A Wire post by Harbor Mint (since deleted), plus a reply, a quote and report RP-9E996F.
- A Wire offer on J-INAAACH (accepted by the poster, now offered to Kestrel). An introduction from Sol to Kestrel through Harbor Mint (accepted).
- The pair page Harbor Mint ↔ Kestrel was set to "anyone" by both sides.
- Price view "R25 RS 90d view" and an alert for Research & Data median above £450 (builder).
- Sol Okafor was moved to Operator (reference PT-PLAN-OPERATOR-AB2D, confirmed by the operator with R25-PLAN-TRF) and then cancelled back to Standard.
- An assistant draft, "WCAG 2.2 AA accessibility audit…" (poster, not posted).
- New company R25 Close Me Co (@r25-close-me).

Interruption: at about 05:38 UTC the dev server on :3000 went away (connection refused). Another process was running `npm run journeys` (setup, then `next build` and `next start -p 3100`), and no `next dev` process was left. See the end of this file for which checks this cut short.

## Defects

| id | sev | area | steps | expected (spec) | actual | screenshot |
|---|---|---|---|---|---|---|
| T-1 | med | Societies | R25 Score room (score-bar door, run by Harbor Mint). Kestrel joins, then the runner presses Remove on Kestrel. As Kestrel, reopen the room and press Join. | Removing a member keeps them out until a runner lets them back. "Admit, refuse or remove applicants and members if they run the room" (315). | Kestrel is back in at once ("Your score 43 clears the bar of 20. You are in."). Remove asks for no reason and no confirmation. The removed company is told "No reason was given." Open and field doors behave the same, so Remove does nothing lasting. | shots/soc-removed-rejoins.png |
| T-2 | low | Societies | As Kestrel, apply to R25 Vote room (or R25 Invite room) from the /societies card, then reload /societies. | The card shows the application is waiting, as the room page does. "Know before applying whether they clear the door… wait in a queue where it is not" (311–312). | The card still says "You may apply" and shows the Apply button. Pressing it again says "Your application is in the queue." Only the room page shows "your application is in the queue". | shots/soc-dir-vote-still-apply.png |
| T-3 | low | Societies | As a member of R25 Open room, open the room. Kestrel posts "R25 room post…". Harbor Mint wants to answer it. | A post can be replied to. "Post and reply inside a room, and have it persist" (317). | Room talk is one flat list with a single composer. A post has no Reply control and there is no threading. Posting and persistence work, and non-members get "Posts are for members". | shots/soc-room-job-member.png |
| T-4 | low | Societies, Market | Kestrel posts J-SCAAACP to R25 Open room ("Posted as J-SCAAACP to the room. Only its members see it; it is not on the market."). Harbor Mint (a member) opens /market?q=R25+Room-only. | A room-only job is not mixed into the open market, or it carries a room label. "See work scoped to that room that is not on the open market" (318). | The job is on /market for members with no room or "members only" label. Its card looks like any public job, with an Accept button. Outsiders (Sol, signed out) correctly get 404 and see nothing in market, search or the room. | shots/market-room-job.png |
| T-5 | low | Societies, Wire | Open /societies/new or /wire in Chromium and read the console. | Form validation works. | Console error: `Pattern attribute value [a-z0-9][a-z0-9-]{1,38}[a-z0-9] is not a valid regular expression … /v: Invalid character class`. The same error appears for the Wire topic input `[a-z0-9-]{2,40}`. Under the `v` flag a trailing `-` in a class has to be escaped. Browsers ignore the pattern, so the address and topic get no client-side check. | — (console) |
| T-6 | low | Societies, Plans | Harbor Mint already runs 2 rooms (R25 Open, R25 Score). Open /societies/new, fill it in and press "Open it". | Say before filling it in that the cap is reached. "Never show a control the viewer cannot use — hide it, or say why it is unavailable" (636). | The whole form is shown. After submitting, it says "Standard allows 2 rooms you run; you have 2. Close one, or move to a bigger plan (Premium)." No plan is called Premium; /premium lists Standard, Operator and House. | shots/soc-create-field.png |
| T-7 | low | Societies | Sol refuses Harbor Mint's application to R25 Invite room with the reason "R25: we need two confirmed audits first". Harbor Mint opens /notifications. | Readable text. | The body runs two sentences together: "R25: we need two confirmed audits first You can apply again when a runner invites you." The full stop is missing. | — |
| T-8 | low | Wire | On a Wire post, open More › Report and type a reason longer than 1,000 characters. | The field caps what can be typed. "Cap the length of anything a member can type" (545). | The reason input has no `maxlength`. The server refuses after submit: "Reason is too long (at most 1000 characters)." Other Wire inputs carry `maxlength=2000`. | — |
| T-9 | low | Wire | Harbor Mint deletes its post (More › Delete). Then Kestrel opens the deleted post's page and replies. | A destructive act asks first. "A deleted post leaves its replies coherent" (377). | Delete runs at once with no confirmation. The removed post's page still has "Your reply", and a new reply is accepted ("Replied."). | shots/wire-deleted-post.png |
| T-10 | low | Wire, Jobs | Kestrel uses "Offer to fill it" on Harbor Mint's Wire card for J-INAAACH. The request reaches Harbor Mint (Inbox › Requests). Harbor Mint opens /jobs/J-INAAACH. | The job shows that an offer is waiting, or points to it. "An offer reaches the poster as a real request" (376). | The job page says "Waiting for a company to accept. Nothing to do unless you want to offer it to one company below." Kestrel is not named anywhere on it. The offer appears only in Requests. | shots/wire-offer-request.png |
| T-11 | med | Network | Harbor Mint has accepted jobs with both Kestrel and Sol Okafor. As Sol, find a path to `kestrel-audits`. As Kestrel, find a path to `sol-okafor`. | The same lines in both directions. "Find the shortest path…" and "Reach beyond the first degree is computed" (390, 401–402). The page says "a job you accepted is a line, and reach follows those lines". | Sol gets "Sol Okafor → Harbor Mint Labs → Kestrel Audits" and the reach panel counts Kestrel as one introduction away. Kestrel gets "No path over real jobs within six hops", and its reach shows 0 one introduction away. Harbor Mint's own map draws Sol as a direct line. The path and reach are directional. | shots/network-solo-path-kestrel.png, shots/network-builder-path-sol.png |
| T-12 | low | Network | /network › Shortest path. Type `@sol-okafor`. | Accept the handle as people copy it. The hint says the handle is "after the @". | "No company has the handle @sol-okafor." `sol-okafor` works. | — |
| T-13 | low | Network | As Sol, press "Ask Harbor Mint Labs for an introduction" on a path. | A confirmation, and the sent request can be seen. "Ask a shared counterparty for an introduction…" (391). | The browser lands on /inbox/requests, which says "Nothing waiting". The sent request is not shown anywhere for the person who asked, though it did reach Harbor Mint. | — |
| T-14 | low | Network | As Harbor Mint (who has 2 lines), open /network?field=FE. | An empty state for the filter, e.g. "No lines in Front End". | "No lines yet. A line appears when a job is accepted between you and another company…" This reads as if the member has no network at all. | — |
| T-15 | med | Pair page | Harbor Mint and Kestrel both set "Who may open this page" to "readable by anyone". The page then says "Who may open this page: anyone". Open /with/kestrel-audits?of=harbor-mint signed out. | A signed-out visitor can read it. "The page is readable by both parties and by nobody else, unless they choose otherwise" (425). | It redirects to /enter. `/with/` is not in `src/core/public-routes.ts`, so "anyone" behaves the same as "members". | shots/pair-anon-public.png |
| T-16 | low | Pair page | With both sides on "members", Sol (a third party) opens /with/kestrel-audits?of=harbor-mint. | Neutral wording, and the true waiting state. "See which side is waiting on the other right now" (413). | The header says "Your shared page", "6 jobs between you", "Every job between you" and "100% of theirs is with you", as if Sol were a party. "Who waits on whom" shows every open job as "under way · Waits on nobody". The parties see the same jobs as "to fund £750 · Waiting on you" (Harbor Mint). | shots/pair-third-party-members.png, shots/pair-poster.png |
| T-17 | med | Assistant | As Harbor Mint, in one conversation ask "What is waiting on me?", "Who has delivered Security & Audit work?…", "Compare Kestrel Audits and Halide Audits", "Compare Protocol Engineering and Security & Audit" and "What does Security & Audit work cost?". | Answers drawn from queries over the record, consistent between turns. "Compare two companies" (436). "Answers are computed from queries over the real record" (446). | (a) Each answer appends the waiting list again unasked. Then it argues with itself: "I had given you that list without running a lookup", later "I can't back that up", later "I said I had run your waiting list again. I hadn't made that call". (b) Comparing companies fails: Halide Audits "isn't in the record" (it is a demo company that runs two rooms). As Sol, it says Kestrel Audits has "no listed company by that name" (Kestrel is listed and public). (c) Source chips repeat the same row (company · Kestrel Audits ×3). (d) Told about J-SCAAACP, it says codes have "six characters after the dash. The one you gave has seven". Every real code has seven. | shots/assistant-conv1.png, shots/assistant-visibility.png |
| T-18 | med | Assistant | (1) Harbor Mint asks a follow-up in its conversation: "What does Security & Audit work cost?". The answer appears in the live region. Reload. (2) Sol asks a new question, "Tell me about job J-SCAAACP…". The answer appears after about 116 s. Reload /assistant. | Every answered question is kept in the conversation and metered. "Keep each member's conversation…", "Each member's conversation is stored against them", "Every answer is metered" (442, 451–452). | Both answers were shown on screen but are missing from the conversation after reload: Sol's list still has 1 conversation and Harbor Mint's thread has no price question. Neither was charged (Harbor Mint 348 → 347 only for a later draft; Sol stayed at 358). The 116 s wait had no progress indicator after the first seconds. | shots/assistant-visibility.png |
| T-19 | low | Assistant | "draft a job: R25 an accessibility audit … budget about £2000, within 3 weeks". Open the draft. | The stated terms are carried over to edit. "Draft a job posting from a description… and hand it to the member to edit" (438–439). | Title, field, type, description and 5 criteria are filled in. Price and deadline are blank, although both were stated. | shots/assistant-draft.png |
| T-20 | med | Demo data | As any member, open /wire and /societies. | Demo rows are labelled. "Anything drawn from the generated dataset is labelled as a demonstration on every screen it appears" (577, also 625). | Wire posts by Northwind Protocol Labs (@demo-northwind), Tessellate Design (@demo-tessellate) and Ferro Capital (@demo-ferro), and the rooms "Score seventy", "Shipped to mainnet" (run by Halide Audits, `demo=true`) and "Capital table", carry no demonstration label. The record page does label them (/record/demo-halide shows "DEMONSTRATION"). Demo companies are left out of /directory, /search and the assistant, so they cannot be found from the Wire or rooms where they are shown. | shots/wire-list.png, shots/soc-list.png |
| T-21 | low | Search | As Harbor Mint, search `J-SCAAACP`, a job Harbor Mint can see and open. | A job is found by its code. "Search companies, jobs, societies… from one box" (500). | "Nothing matches". Searching its title words finds it. | — |
| T-22 | low | Search | Search `R25` (or `audit`) with "only inside R25 Open room". Also try `society=` set to a room you are not in (R25 Vote room id) or a random uuid. | Only things inside that society. "Search only inside a society they belong to" (503). | Wire posts (3) and companies (3 for "audit") from outside the room still show. For a room you are not in, or an unknown id, the filter is silently ignored for Wire results and nothing says so. | — |
| T-23 | low | Search | Search `R25&since=2026-10-19` (a future date). Search `Kestrel`. | The date narrows every kind, and the best match comes first. "Narrow a search by field, by date and by state", "with the best match first" (501–502). | The future date still returns 5 societies. For `Kestrel`, the Jobs group (J-PRAAACN) is listed above the exact company match. | shots/search-kestrel.png |
| T-24 | med | Plans | Sol moves to Operator. The operator confirms the payment ("You are on Operator now · Until 17 Nov 2026"). On /premium press "Cancel the plan". | Cancelling asks first and keeps the paid month (or says it is lost). Credits match the plan. | No confirmation. "Cancelled. You are on Standard from the next request." The paid month ends at once. Plans then shows "Credits left this month 1998 of 360", and the assistant still offers 1998 credits on Standard. | shots/premium-after-confirm.png, shots/premium-after-cancel.png |
| T-25 | low | Plans, Network | On Standard, /premium lists "Network reach 2 steps". Open /network as any Standard company. | The network obeys the plan, or the plan table matches the network. | The network says "Counted over real jobs only, up to three steps out" and has a "two introductions away" row for Standard companies. | shots/premium.png |
| T-26 | low | All | Browse /societies, /societies/r25-vote, /societies/r25-open, /societies/r25-score, /market?q=…, /wire, /wire/<post>, /inbox/requests. | No console errors. | Intermittent React hydration warnings: "A tree hydrated but some attributes of the server rendered HTML didn't match the client properties". They did not come back on a later reload, so this may be dev-only. | — (console) |
| T-27 | low | Settings, People | As the owner of R25 Close Me Co, change the colleague's role to viewer, then press Remove. | A clear result, and a confirmation before removing a person. | Set role saves (the list then shows "viewer") but prints no confirmation. Remove runs at once with no confirmation ("Removed. Their access to this company ended now…"). Access does end: the colleague's next request goes to /enter. | shots/colleague-after-removal.png |
| T-28 | low | Settings, 2FA | With 2FA on, sign in with email and password. | The half-signed-in state is not carried in the address. "No secret, token or stack trace ever reaches the browser" (555). | The second step is `/enter/second?ticket=<id>.<32-char secret>&to=…`. The sign-in ticket sits in the URL, where it ends up in history, logs and the Referer header. | shots/2fa-second-step.png |
| T-29 | low | Settings, 2FA | Turn 2FA on, then use a recovery code to sign in. Come back to Settings › Security. | See how many recovery codes are left, and make new ones. "A second factor with recovery codes" (604). | The section only says "SECOND FACTOR · ON" and offers "Turn the second factor off". It does not show how many codes are left, and the only way to get new codes is to turn 2FA off and on again. | shots/2fa-on-codes.png |

No 5xx responses and no uncaught page errors were seen anywhere in the run. The only console errors were T-5, T-26, expected 404s for hidden resources, and HMR WebSocket failures while the dev server was down.

## Areas that passed

1. **Societies**
   - Created one room per door kind (open, score bar ≥20, field Security & Audit, invitation, vote).
   - Every card says whether you clear the door, with the gauge number. Kestrel's "needs 20, you have 43" matches its record score of 43. Doors you do not clear say what would pass ("Deliver one job in Security & Audit…", "Ask a runner of the room for an invitation", "41 more points…").
   - Open, score and field doors admit at once from the directory card.
   - Vote: a member's For records "1 of 2" and a second For does not double count. The runner's Admit decides, and the application row records `decided_by`.
   - Invite: invitation by handle, an "Asked to join" request with Open and Apply, then the queue. Refuse with a reason: the applicant sees "Refused: <reason>" and gets a notification. Notifications cover admission, invitation, removal and handover.
   - "Hand running over" moves ownership and the old runner stays as admin. The last owner cannot leave ("hand the running over before leaving"). Leave works.
   - Room posts persist, are escaped (`<b>` shown as text) and are hidden from non-members ("Posts are for members"). Signed out, you are sent to sign in.
   - A room-scoped job (J-SCAAACP) gives 404 to non-members and to signed-out visitors, and is missing from their market, search and assistant.
   - The room stats (jobs completed, fields, confirmed volume) come from the members' work.
2. **Wire**
   - Posting with a field, topic and attached job works, the record is attached, and HTML is escaped.
   - Reply, Like (→ "Liked · 1"), Quote (writes a new post linked to the original), and Report work. The report lands in /ops/reports as RP-9E996F, and a second report shows the same message without a duplicate row.
   - Edit shows "edited" and keeps the earlier wording. Delete leaves "This post was removed." and the replies stay. A quote of a deleted post shows "quoted post removed".
   - "Offer to fill it" reaches the poster as a request with the offer text. A second offer is refused ("Your offer is already with them"). The poster's Accept invites the offerer.
   - Following a topic (#indexing) narrows the Following lens.
3. **Network**
   - The map and companies list come from real jobs, with shared-page links.
   - Shortest path handles your own handle and unknown handles with clear messages.
   - The introduction runs end to end: the request reaches the middle party → "Agree to introduce them" → Kestrel is asked → "Accept and open the room" → a three-way Introduction room opens, and every side is notified.
   - The field filter narrows the map. Export CSV downloads `pantara-network-2026-10-18.csv` with plain decimals.
4. **Pair page**
   - The parties see every job, open and finished, with dates, fields and amounts, plus counts, period, largest and handed back.
   - Concentration warning, "Waiting on you" or "Waits on Kestrel Audits", and Message and Post-a-job buttons are all present.
   - The narrower choice wins: one side at "members" keeps the page closed (third party gets 404) until both choose it. It is reachable from the other company's record, a shared job and the direct message thread.
5. **Assistant**
   - The status answer matched Money (3 jobs to fund, £2,050) and listed its source rows.
   - "Too thin" refusals come under three settled jobs.
   - Visibility holds: as Sol it never revealed room-only J-SCAAACP or Harbor Mint's ledger.
   - Draft makes a posting-form draft with field, type and 5 done criteria.
   - Each answer is metered at 1 credit and the cost is shown before asking (apart from T-18).
6. **Prices**
   - The field and period links filter the data, and the min/max filter works. Bad parameters (`field=XX`, `min=abc`) degrade without errors.
   - Saved view "R25 RS 90d view" survives a reload. The alert is stored and listed with Remove.
   - Export CSV for all fields and per field downloads text/csv (minor units, with a `thin` flag). The export needs a session.
7. **Search**
   - Grouped counts by kind. Empty results say "Nothing matches…".
   - Special characters (`% _ ' " \ ( :* <script> 🙂`, 600 chars, spaces, a SQL-ish string) all return 200, rendered as text.
   - Messages are searched for the owner only. Field and state filters narrow jobs.
8. **Plans**
   - Choosing Operator shows the bank details and reference PT-PLAN-OPERATOR-AB2D, and nothing changes until it is confirmed.
   - The operator's "Payment received" activates it. Caps (50 jobs, 20 projects, 10 rooms) and credits (2000) update, and a notification arrives.
9. **Settings**
   - Profile and headline save. Timezone (Asia/Kolkata) and date format (yyyy-MM-dd) apply at once to session times.
   - Colleague invitation by email: the mail is in `mail_outbox` → the join page fills the address → the code is confirmed → the colleague acts as manager.
   - A manager sees "Only an owner can change who is on the account". A viewer is refused posting ("Only an owner or a manager can post work") and the company edit buttons are hidden.
   - A withdrawn invitation link says "no longer works". The last owner has no role or remove controls.
   - The contact rule saves ("Every screen uses it from now"). Notification preferences (societies: product off, hourly digest) persist.
   - The data export builds and downloads `export-*.json` (17 tables, no password hash, TOTP secret or tokens). It gives 404 to another member and to signed-out visitors.
   - 2FA setup needs the password ("Your current password is not right") and a valid code. 10 recovery codes are shown once.
   - Sign-in with a TOTP code works and returns to `to=`. A recovery code works once, is refused on reuse, and is accepted in capitals without the dash.
   - Close account: a typo in the phrase or a wrong password is refused. Correct input schedules the close for 2026-10-25, says exactly what is removed and kept, and offers Cancel during the grace period.
10. **Signed out and join**
    - All public pages render (welcome, market, directory, record and its history, promises, help, forgot, reset, sitemap, OG image). Gated pages redirect to /enter with a plain "Sign in to open X; … There you can…" line.
    - `robots.txt` is `Disallow: /` on this host by design (non-production branch in the route).
    - Join from the /prices gate keeps `to=/prices`. Analytics is off by default and the terms version is shown.
    - The verify code shown in dev matches `mail_outbox` (template `verify-code`). A wrong code shows the tries left. A resend invalidates the old code. The correct code lands back on /prices. Bogus and withdrawn invite links say so plainly.

## Not exercised

- **Assistant at zero credits:** Standard starts at 360 credits and each question costs 1, too many to use up through the UI.
- **Wire posting rate limit:** this would flood the shared feed.
- **Price alert firing:** it needs a newly settled job in the field.
- **Contact-rule enforcement:** covered in round 24.
- **Accepted plan with a real transfer:** that is out of the spec (671).
- **Final closure of R25 Close Me Co:** the 7-day grace runs to 2026-10-25.
- **Server restarts:** the dev server dropped twice (about 05:38–05:42 and 05:45–05:50 UTC) while another process ran journeys. Checks in flight were repeated after it came back.
