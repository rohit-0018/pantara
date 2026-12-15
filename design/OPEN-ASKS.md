# Open asks: what the client (or Rohit) must provide, and what is still incomplete

Kept current after every build, deploy and demo prep. Client decisions in detail live in `DEVIATIONS.md`; this is the short list of
what blocks what, and by when. State of the host checked 2026-10-19 (Render env + settings).

## Needed now (staging works around it, but the client will notice)

| Item | Why it matters | Today on the host | From |
|---|---|---|---|
| Email: Resend account + API key + a sending domain the client owns (e.g. `mail.<domain>`) | No email reaches anyone: sign-up codes, invitations, resets, notices | `MAIL_ADAPTER=console`; codes shown on screen on staging only; invitations and export-ready mail can go out from a Gmail account meanwhile (`MAIL_ADAPTER=gmail`, `GMAIL_PSW`, `MAIL_ONLY=member-invite,export-ready`, design/10); Resend later is `MAIL_ADAPTER=resend` + `RESEND_API_KEY` | Client (domain), Rohit (account) |
| **Gmail on Render (done 2026-10-25)** · PR #12 (the invitation as a proper email) is merged and live; `MAIL_ADAPTER=gmail`, `GMAIL_PSW` and `MAIL_FROM` are set, and `MAIL_ONLY` was removed and the web service redeployed | Nothing blocked: every mail goes out by Gmail now (sign-up codes, password resets, email-change codes, invitations, exports, notices). Codes no longer show on screen, so testers need real addresses | Check: sign up or reset a password with a real address (look in Spam the first time). Gmail caps sending at about 500 a day; move to Resend before real launch | Rohit (watch the first mails land) |
| Own domain for the product | Email above, and a real address instead of `pantara.onrender.com` | Render subdomain | Client |
| Speech to text for the Studio mic (Brave, Arc, Firefox have no built-in dictation): an API key from a provider with an OpenAI-compatible `/audio/transcriptions`, and a credit price per use | Without it the mic works only in browsers with their own recognition | Beta on Groq's free tier (`whisper-large-v3-turbo`, shared limits 20 requests a minute and 2,000 a day) via `STT_BASE_URL`, `STT_API_KEY`, `STT_MODEL`; launch is the client's paid key (OpenAI `whisper-1` or `gpt-4o-transcribe`, paid Groq or similar, same API shape: swap = change the three settings); transcription is free until the client sets the credit price | Client (provider and key, credit price per use) |
| Web search in the Studio (2026-11-01): web search enabled in the client's Anthropic Console organisation, and a credit price for a reply that searches | Without the Console setting every search fails (the reply still answers, without the web); searches cost $10 per 1,000 on top of tokens | Built, off: `ENGINE_WEB_SEARCH` unset; a searching reply costs the turn's 1 credit | Client (Console setting, credit price) |

## Connectors in the Studio (client 2026-12-12: "all connectors")

| Item | Why it matters | Today on the host | From |
|---|---|---|---|
| Telegram: a bot made in @BotFather in Pantara's own Telegram account, named Pantara, with Business Mode on; its token and username sent to Rohit privately | The Studio reads a member's Telegram chats and drafts replies (design/29 §Telegram connector) | Built, hidden: "telegram" off in core/features.ts, no TELEGRAM_* values | Client |
| Google: OAuth verification for the Gmail read and send scopes, with the CASA security assessment Google asks for restricted scopes | Gmail and Drive in the Studio for anyone, not only test users | Built, hidden: "google" off | Client |
| X: Pantara's X app (Web App, confidential client; Read and write and Direct Messages; callback `https://pantara.onrender.com/api/connectors/x/callback`) with pay-per-use credit, and its **OAuth 2.0 Client ID and Client Secret** (Keys and tokens → OAuth 2.0) sent to Rohit privately; the API Key and Secret and the Bearer Token are not what it uses. Who pays per read and post (credits?) | X in the Studio (design/29 §X connector) | Built, hidden: "x" off in core/features.ts, no X_* values | Client |
| WhatsApp: a Meta Business account with business verification; a Meta app (Business type) with WhatsApp and Facebook Login for Business, approved as a **Tech Provider** (App Review for `whatsapp_business_messaging` and `whatsapp_business_management`); an Embedded Signup configuration; redirect URI `https://pantara.onrender.com/api/connectors/whatsapp/callback`; webhook `https://pantara.onrender.com/api/webhooks/whatsapp` with fields `messages` and `smb_message_echoes`. The app id, app secret and configuration id sent to Rohit privately. Agree: only WhatsApp Business numbers connect, nothing before connecting, and replies only within 24 hours of the person's last message (no templates) | WhatsApp in the Studio (design/29 §WhatsApp connector) | Built, hidden: "whatsapp" off in core/features.ts, no META_* values | Client |

## Before Week 2 demo (money)

| Item | Why it matters | Today on the host | From |
|---|---|---|---|
| Stripe test keys + webhook secret | Card payments into held funds | **Received 2026-12-11**: a sandbox of Pantara's own (UK, GBP), run end to end from a development machine (design/08 §A payee's Stripe account). The host still has `RAIL_FIAT=manual`; set the keys there (next row). The dashboard's webhook needs `charge.dispute.created` added | Rohit |
| Which Stripe keys (2026-12-11) | `render.yaml` sets `APP_ENV=production`, where the app refuses an `sk_test_` key at boot. A test run needs `APP_ENV=staging`; real money needs live keys | Stripe off | Client or Rohit |
| A live Stripe account (2026-12-11) | Real money needs Pantara's Stripe account activated, in the country of the company that will run the money, and that company accepts what Stripe asks of a platform (it carries refunds and chargebacks a payee cannot cover) | Sandbox only | Client (Kirill) |
| A price change once money is held (2026-12-11) | The Week 2 check has a price counter-offer on a held job | Answered 2026-12-14 (Checklist 14-15): yes, if both sides agree; the extra and its fee paid in before the changed work starts, a cut returned at once with its fee, a bonus only after hand-in, every change on the receipt. Built: the change request (price, deadline, checklist) and the receipt; a price on money not yet paid in; the top-up, the return and the bonus on held money (2026-12-15, design/08) | Answered |
| Render logs and metrics for 2026-12-11 (2026-12-11) | Eight pages in a row answered 502; the cause cannot be read from the repository | One web instance, starter plan | Rohit |
| Bank account text for bank-transfer payers | Nobody can actually pay by transfer. Since 2026-10-25 Money shows each payment's steps and an "I've sent the transfer" button, but the payment details still say the account "has not been published yet" (8 test payments on Harbor Mint Labs wait at "You pay in") | `bank_details` empty; an operator publishes it on /ops/settings once known | Client (Kirill: the account name, sort code and account number or IBAN, and whose name it is in) |
| USDC treasury address | Crypto payments have nowhere to go | `USDC_TREASURY_ADDRESS` not set | Client |
| Who legally holds funds (Stripe Connect / Mangopay / escrow) | Pantara must not hold client money itself (FCA safeguarding); the SPEC says "no escrow", while Money and the job say "Nothing is held until it arrives; then it is released to the holder only when you both tick it done" | Manual rail, "sits with Pantara" wording | Client decision (Kirill: a regulated partner holds it, e.g. Mangopay, or the "held until both tick" wording changes) |
| Dispute rule (operator decides release / refund / split?) | Held-funds disputes | Built as operator decides | Client confirm |
| VAT rate and registration for the fee invoice | Fee invoices | Field stored, not applied | Client |
| Plan prices (Free / Operator / House) | Premium | **Answered and built 2026-11-09** (0075): Free £0 + 50 credits once; Operator £49 or £269/6 mo, 1,000 a month; House £199 or £1,099/6 mo, 5,000 a month; SEO & GEO House only. Still the client's: auto-renew (Stripe Billing), and the plan features not built (who viewed you, Pantara Life matching, business analytics…) | Kirill 2026-10-26 Plans doc |

## Before Week 3–4

| Item | Why it matters | From |
|---|---|---|
| Identity-check provider | Checks are confirmed by hand by an operator today (`IDENTITY_ADAPTER=manual`) | Client decision |
| Industries at launch | Only the prototype's 12 crypto fields are seeded | Client |
| Vouch ceiling (5 per company per month?) | Vouches | Client confirm |
| Which search engines / assistants SEO & GEO should check | SEO & GEO scan checks the site only | Client |
| Anthropic API key in the client's name | AI planner and assistant run on our key today | Client |

## Before real users

| Item | Why it matters | From |
|---|---|---|
| Terms and privacy text from counsel | Current terms are a draft | Client's counsel |
| Off-site backup storage (R2 or S3 credentials) | Backups are only on the server's disk | Client or Rohit |
| Virus-scanning provider for uploads | Files are type-checked and re-encoded, not virus-scanned | Client decision |

## Social login (Arctic, decided 2026-10-20; built, waiting on keys)

Built and tested (design/07 §Sign-in with a provider). Each button appears once its two keys are on Render. Register this redirect URI on
each app: `https://<live domain>/api/auth/<google|microsoft|linkedin>/callback` (and the onrender.com address while that is the one in use).

| Item | Why it matters | From |
|---|---|---|
| Google Cloud OAuth client (Web), consent screen named Pantara with logo, privacy and terms URLs → `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | "Continue with Google" | Client |
| Microsoft Entra app registration, "any organisational directory and personal Microsoft accounts", optional claim `xms_edov` on the ID token → `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` | "Continue with Microsoft" (Outlook, Office 365) | Client |
| LinkedIn developer app on the company page, product "Sign In with LinkedIn using OpenID Connect" → `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | "Continue with LinkedIn" | Client |
| Final domain | Every provider checks the redirect URI exactly | Client |

## Cards: work and social (call 2026-10-19, items 12–17; built 2026-10-20)

Settings → "Your cards" shows the work card and the social card side by side. The social card holds: a line about you, hobbies, causes,
charities, sustainability goals and where you are. It starts switched off and is posted with one button. On a record, each person's card
flips from work to social. Each item has its own "who sees it": Anyone, Pantara members (the default) or Only me. The server filters
the items before anything is sent, so a hidden item never reaches the browser. We chose these to confirm with Kirill:

| Item | Our choice | Ask |
|---|---|---|
| Who sees an item by default | Pantara members (signed in); never public until the owner picks Anyone | Kirill: is that right? |
| Levels | Three: Anyone, Pantara members, Only me | Kirill: enough, or does he want "people I have worked with"? |
| What the social card holds | The six items above | Kirill: anything missing? He mentioned social links; the personal links in Settings are separate for now |
| Pre-filled from onboarding | Not yet: the wizard asks nothing about life outside work (2026-11-11); waits on his onboarding questions | Kirill: send the questions |
| Mutuals and synergy on the card | Not yet: waits on his synergy factors | Kirill: send the factors |

## Trust Score (call 2026-10-19, items 9–11; built 2026-10-20)

Settings → "Trust Score" shows your score as a dial, how it moved (chart and every change), the four parts with what would raise each,
and two choices: who sees the score (everyone, members, companies you worked with) and what they see (the score and how it is made, or
the score only). You always see all of it. Still open with Kirill:

| Item | Our choice | Ask |
|---|---|---|
| "People verified" in the score (item 11) | Not added: the score counts checks, the record's facts, confirmed work and paying on time | Kirill: what should "verified by people" mean? References, counterparties confirming, KYC? |
| History | A chart plus the list of every change with its cause | Kirill: is that the history he meant? |

## Authenticator and changing email or password (call 2026-10-19, items 26–27; checked 2026-10-20)

- The second factor works with any standard authenticator app (Google Authenticator, Microsoft Authenticator, Authy): SHA-1, six digits,
  thirty seconds, a QR code or a key to type in. A test proves it with an authenticator's own settings, end to end through sign-in.
- After an email change the old address no longer signs in; after a password change the old password no longer does. Both now sign out
  every other device (the email change did not, until today). Tests prove all of it (`accounts/__tests__/old-ways-in.test.ts`).
- On the live site the codes for an email change go by email, which needs the Resend key and the client's sending domain (Needed now, above).

## Location on sessions (call 2026-10-19, item 19; built 2026-10-20)

Each session in Settings → Sessions and devices names its device, its coarse network and now its country. Render sends no country,
so the country is looked up inside the app from the sign-in's address, using DB-IP's free country database bundled in `vendor/geo`
(CC BY 4.0, credited with a link beside the list). No outside service is called and the address itself is never kept. Country only,
not city: enough to spot a sign-in from somewhere unexpected without tracking anyone. Refresh the file monthly with `scripts/update-geo.sh`.

| Item | Ask |
|---|---|
| New third party to post in the group chat (item 29): DB-IP country data, free, offline, CC BY 4.0 | Rohit: post it |
| City as well as country? | Kirill: country is what we chose; city needs a bigger file and says more about people |

## Documents for checks (call 2026-10-19, items 21–22; built 2026-10-20)

Settings → Verification: while an identity, company or investor check is under review, its owner attaches documents (PDF or photo, up to
6, 10 MB each), each named in plain words. Files are encrypted on disk (AES-256-GCM, key derived from APP_KEY), opened only by the person
who attached them and by Pantara's reviewers (not even others on the company), shown to reviewers on /ops/checks, and deleted with the
account. Photos are re-encoded on the way in, which drops camera and location data. Still open:

| Item | Our choice | Ask |
|---|---|---|
| Third-party KYC provider (item 22) | Manual review by Pantara staff for now; the code has a provider port ready | Kirill: which provider (e.g. Sumsub, Veriff, Onfido)? It is paid per check |
| Which documents per check | The lists shown on the screen (ID; incorporation + authority; investor statement or register entry) | Kirill: confirm the lists |
| How long documents are kept | Until the account closes | Kirill/legal: delete them some days after the decision instead? |
| Back-ups | The encrypted files are backed up as they are; the key is APP_KEY | Rohit: keep APP_KEY somewhere safe apart from the server, or the files cannot be read back |

## Handle at sign-up (call 2026-10-19, item 23; built 2026-10-20)

Join checks the handle as it is typed: "@name is free", or why not (taken, reserved, too close to another company's) with up to three
free ones to pick. It asks /api/handle, which gives the very verdict Join and a handle change give (companies/names.ts handleVerdict),
so the screen and the server can never disagree. Rate-limited per visitor. Nothing for Kirill to decide.

## Terms at sign-up (call 2026-10-19, item 25; built 2026-10-20)

Join has a box: "I have read and accept the terms and the data policy". The words open both in a window over the form, with "I accept"
to tick the box. The browser holds back an unticked form, and the join act refuses it too, so no way into an account skips it. The
version shown is the version recorded, with the moment. Today the window shows our 1.0 drafts.

| Item | Ask |
|---|---|
| The real Terms and Conditions and data policy text | Kirill: send them. Publishing them is one row each; everyone is then asked to accept the new version |

## A shorter record (call 2026-10-19, items 6–7; built 2026-10-20)

A record now opens on its header and an Overview: about, three figures and the latest confirmed work. Work, Trust Score, People and
Documents and vouches are tabs, so nothing is lost and nothing is a long scroll. A visitor sees no empty tab. Measured on a demo record:
a stranger's page went from 3.2 screens to 1.0 on a laptop and from 4.9 to 1.4 on a phone; the owner's from 3.6 to 1.1 and 5.8 to 1.9.

| Item | Ask |
|---|---|
| Is the overview the right "important first"? | Kirill: what else must a stranger see before any press? |

**Changed 2026-10-23 (the prototype's record, Rohit's call):** the Overview is the prototype's one long record again: who it worked for
(biggest relationship, most often), the facts, Make / Availability, About, the figures, projects, the wall with where the work sits, the
repeat discount, a credential made in place and the rooms, what the payers wrote, the work they accepted from others, what is attached
(with who may open each) and the vouches. Above the header, the work side and the social side as two cards. "Work" and "Documents and
vouches" are now jump links into the Overview; Trust Score and People keep tabs. This undoes the shorter first screen of items 6–7.

| Item | Ask |
|---|---|
| Long Overview against "very overwhelming … scroll for ages" (items 6–7) | Kirill: is the long record with jump links acceptable, or should the wall and what is written move back behind tabs? |
| The "we keep completed work" paragraph in Privacy (item 7, 19:45) | Kirill: send the wording he wants, or we shorten it |

## Preferences in one place (call 2026-10-19, item 18; built 2026-10-20)

Settings now opens on "Your preferences": every choice across Pantara in one list, in words, each with a Change link to where it is set:
display, who may reach you, notifications (said once when all are alike), signing in, the social card, and the company record's
directory listing, score audience and detail, personal profiles, viewer count and every hidden field. Nothing for Kirill to decide.

## Mutuals (call 2026-10-19, item 8; built 2026-10-20) and Synergy (waiting)

On another company's record, a signed-in member sees "N companies you and they have both worked with", named and linked. It uses the
member's own work on one side and only work any member could already see on the other (no direct offers or room jobs between others),
and a company not in the directory is counted, never named. The report form on a record now folds behind "Report this company".

| Item | Ask |
|---|---|
| "Mutuals" for people (shared connections between persons, not companies)? | Kirill: companies is what we built; say if he meant people |
| Synergy factors | Kirill: send them; Synergy is not built until then |

## Getting started after joining (call 2026-10-19, items 16 and 24; built 2026-10-20)

Updated 2026-11-11 (the old three questions were replaced): /start is now a wizard (`accounts/onboarding.ts` STEPS): you or a
company, where you are based, your company or finding it, what brings you, your sectors, what is worth it, and what we have for you,
counted from the Market. It asks nothing about life outside work, so the social card is **not** pre-filled from onboarding today: the
steps that wrote to it still exist but nothing calls them. Any question can be skipped; Kirill's own questions are added as more entries.

| Item | Ask |
|---|---|
| The onboarding questions and their order (item 24, "very key now") | Kirill: send them; they slot in as steps |
| Recommendations from the answers (societies, places) | Kirill: in this phase, or only collect the answers for now? |

## Your data export (call 2026-10-19, item 20; built 2026-10-21)

Settings › Your data says how it works and lists what is in the file and what is not, from the same list the export job reads; the
file carries that list as its readme. It now also holds AI model calls made for the person, connected logins, email changes, answers
given, vouches confirmed, post edits, invite uses and errors met. It is stored encrypted, opens only for its person (not their company,
not Pantara staff) and only for 7 days. A test fails if a new column naming a person is neither exported nor given a reason.

| Item | Ask |
|---|---|
| JSON only, or also a readable PDF/CSV? | Kirill: JSON is what GDPR asks for (machine-readable); a readable copy is extra work |
| Pantara Live agent data | Included once the agent exists: its tables join the same list, and the test makes that impossible to forget |

## The fields on Welcome (call 2026-10-19, item 2; answered on the page 2026-10-21)

The page now says what a field is: a family of work, made of the kinds of job posted in it (the bricks a bigger piece of work is cut
into); each tile says how many kinds and names two. The count comes from the data, and a field not open for posting says so and is
not a link. Since 2026-11-07 every field is open, with Other work for anything the rest do not cover (DEVIATIONS 2026-11-07).

| Item | Ask |
|---|---|
| Are the 12 crypto fields the launch set? (also "Industries at launch" above) | Answered 2026-11-07 (Rohit): open to every kind of work; every field open and an Other work field. Kirill may still name industries that deserve their own field and job types |

## Studio templates (call 2026-10-19, items 34–35; built 2026-10-21)

- **Base templates (34).** Twenty now: the prototype's five plus fifteen business types written by agents from the registry and reviewed
  (DEX, lending, stablecoin, bridge, validators, wallet, NFT collection, DAO, real-world assets, payments, starting a company, data
  product, developer platform, recovering from a hack, a research report). Each is the minimum the business needs, in real job types.
- **Questions (34).** Every template asks two to four questions ("already formed?", "your own screen or through wallets?") and the plan
  is remade to fit, free. A plan keeps its answers.
- **The system evolves (34).** What a company posts is kept as its own trade (unless unticked), offered to it alone next time.
- **SEO/GEO (35).** The markets a member names are now checked (before, they were asked for and never read). A market the site does
  not reach becomes a distribution template: the pages written in its language, served with hreflang, and visibility measured before
  and after.

| Item | Ask |
|---|---|
| Should one company's kept trades ever help others (anonymised), or stay private? | Kirill: we keep them private by default |
| Industries beyond crypto (restaurants, his example) | Open since 2026-11-07: any industry is cut, its jobs land in Other work until it has a field of its own (Hospitality is drafted on a branch, not merged) |
| "Propose using the financials in attached documents" (35) | **Built** (design/31 G1, G4): PDFs, spreadsheets, CSVs and pictures attached in the Studio are read, kept with the conversation, and worked in code (run_code); a project's attached documents are read into its facts. Kirill: say if other sources (bank feeds, accounting software) are wanted |
| Currency setting (2026-10-21): figures in another currency now say about what they are in the member's ("£8,500 ≈ $11.3k", ECB daily rate); held and paid money stays in the job's currency | Kirill: is an estimate beside the figure what he wants, or should whole screens switch currency (needs a live FX provider and a rule for what is held)? |

- Onboarding stage 3 (2026-10-22): which contract laws to list (default England and Wales, Delaware, New York, Singapore, Switzerland), and the role an owner gives on accepting a join request (default manager). DEVIATIONS 2026-10-22.
- Studio and projects (pantara1 parity, 2026-10-23): should a cut from a written-up trade be free (no model is asked; today it costs the same credits as a sentence)? Per-row "up front" and "when paid" in a plan? A "Tell me when a step opens" watch for outsiders on a project? DEVIATIONS 2026-10-23.

- Assistant and Plans (pantara1 parity, 2026-10-23): call them "Analyst" and "Premium" as pantara1 does, or keep "Assistant" and "Plans"? Is the Clerk (contracts drafted from calls, on Operator and above) in scope, and does it share the credit pool? Should Plans sell anything beyond capacity (pantara1's Frames)? DEVIATIONS 2026-10-23.

## Who checks that a job is done, and which trades (2026-10-23)

- Who verifies the criteria? Today both sides tick each criterion; a criterion is met when both have, and money moves only when both confirm. In a dispute an operator decides: release, refund or split. Nobody else checks. For physical work (a pool's shell inspection) that is thin. Options: (1) keep it; (2) evidence per criterion: the holder attaches a file or photo when ticking and the poster sees it before confirming; (3) a named verifier per criterion, an inspector company that must tick too.
- Construction & Trades was added as a field, with eight job types and a pool template ("A swimming pool built, from permit to first fill", six rows), on 2026-10-23 as a demo of work outside crypto. Which industries open at launch is still Kirill's call; it can be closed again in db/seed/system/fields.ts (open: false).

- ~~Who pays the platform fee on a split~~ Answered by the Take-Rate doc and built 2026-11-09: the fee is kept on the released part, the refunded part takes its fee back. (Was: Week 2 retest $6, 2026-10-24: Today the operator decides only the payee's share; the 2.5% fee comes out of that released share alone, and the part refunded to the payer carries no fee (a £1,200 hold split £600 → payee gets £585, payer gets £600 back, Pantara £15). Options: (1) keep it; (2) the operator also picks who bears the fee (payee, payer, or halved); (3) a fixed rule, e.g. the side the dispute goes against pays it. Ask Kirill before Week 3 money work.)
## Money's steps and "I've sent it" (2026-10-25; built and live)

Money now shows each payment as six steps (job agreed, you pay in, payment arrives, work delivered, both tick done, released) with who it
waits on. A bank or USDC payer presses "I've sent the transfer" once it has gone (0055), so an operator knows to look; "Not sent yet" takes
it back while nothing has arrived. Only an operator's receipt holds money. The four states, "When it moves" and what is carried unpaid fold
under "See the breakdown". The job page, Work and the operator's queue say the same.

| Item | Our choice | Ask |
|---|---|---|
| "I've sent the transfer" step | A claim, never money: it moves the step to the operator and tells the holder; nothing is held until an operator confirms it arrived | Kirill: right, or should only the operator's receipt change what the payer sees? |
| The breakdown folded | The door, the steps and the road stay open; the four states, "When it moves" and "carrying unpaid" are one press away | Kirill: is anything in the breakdown something a member must see without a press? |

## Studio, call 2026-11-03: built, and what waits on the client

Built on main 2026-11-03 (design/29, DEVIATIONS): bricks put in the member's own order (drag or arrows, with Undo); a choice up front
(found a business, scale one, or both); simpler bricks from a cut (plain titles of at most seven words, two or three checks, three to
eight rows); charts in the conversation (what each job pays, what settled work paid per field). With the frontend developer: the
wireframes and the Claude-style UI prototype. Pending PRs from the team: delete a conversation, attach documents to a project.

| Ask | Why it blocks | From |
|---|---|---|
| **Credits per task, and the "toggles where credits get spent"** (Insights and the like): which switches exist, what each costs, and whether a switch costs once or per use | Nothing spends credits through a toggle today; a turn costs 1, a cut 4, a scan 12. Pricing waits on the call about AI tokens, for which we bring the measured cost per action (design/09 metering) | Client |
| **Connectors to outside services** (Higgsfield named): which services first, what the member gets from each (an image, a video, a file on a brick?), and who pays the provider: Pantara's account with credits charged, or the member's own key | Each connector is an account, a key, a price and a cost per call; none can be built honestly without the first service and its credit price | Client |
| **SEO & GEO: what is missing** against what you expect: `/seo` scans the company's site and proposes jobs; which search engines and AI assistants should GEO check, and should it stay House only (Plans doc) | We cannot tell what "not done" means here without the list; the scan already runs | Client |
| **"Feels like a game"**: one or two examples of what you mean (progress as levels, streaks, a score that moves as bricks are posted and delivered, sounds and motion on a done brick?) and where (the Studio, the whole product) | Nothing to build until we know which of these it is; the Race already ranks companies | Client |
| **Simple bricks in the written-up trades**: the trades' own jobs still carry specialist titles; send the ten brick types in your words, or say we may rewrite the titles in plain words ourselves | A model cut is plain now; a picked trade is cut as written | Client |
| **Found / scale / both**: should it be required before the first message, and should onboarding's "What brings you" ask it once for the company instead of each conversation? | Built as optional, per conversation, so the first words are never blocked | Client confirm |

## Questions for Kirill (2026-11-09, from the team's list; one message)

Built since the list was written, so not asked: the plan prices and credits (0075), SEO & GEO in House only, the raise fee, House's two
free raises, Capital locked on the plain form, the Capital field's wording, web search on staging. Still his to answer:

1. **Insights.** Today they are built from Pantara's own data only: settled prices, open Market jobs, Wire posts and Pantara AI time
   saved; a project's page counts its jobs' views (`job_looks`: one company opening one job on one day, never named), saves, offers and questions (2026-11-10). Clicks beyond opening a job are not tracked. Should they use other sources? Insights unlock on House; the call said
   "premium". Is "Insights" the Plans doc's "Business analytics on plugged-in data" (company details, financial model, balance sheet,
   reviews, supply chain)? If so, which of those does he want plugged in first?
2. **SEO & GEO.** It is a site scan today, with fixes offered as jobs. Is the project-level flow the next piece after the Studio, and
   which search engines and assistants should it check?
3. ~~**Accepted raiser.**~~ Answered in the call of 2026-11-24 (57:16): raisers go through a different system. Built 2026-11-25 (0090):
   a raiser check apart from the investor check, and the investor check by region. Still his: which accredited-investor provider
   (US and UK), and whether accepted raisers who are not investors should see other companies' raises (today they see only their own).
   Investor plans built 2026-11-25 per company in GBP (Rohit's call); Kirill to confirm, and whether the 50,000 cap is in pounds only.
4. **Competition brick.** Built 2026-11-11 with our rules (DEVIATIONS 2026-11-11: prize held at posting, the poster picks, no withdrawal once entries are in, no winner after 14 days goes to operators). What does he want different: several winners or prize splits, a public vote, entries shown to everyone? None of our PDFs mention it. Which document did he mean?
5. **Attachments in chat.** ~~Which virus-scan service should files go through?~~ Built 2026-11-10 without one: files are read by the model with one message and never stored or shown to anyone (design/09 §Attachments). A virus scan is needed only if files are ever shared between members.
6. ~~**A project's own conversation.**~~ Built 2026-11-11 as yes: a project's conversation asks and cuts new work into the project (the plan belongs to it, its jobs post into it). Say if it should stay read-only instead. Was: It cannot break work into new jobs (it changes its own jobs; the cut happens in the main chat, then
   "Open project"). Keep it that way, or let a project's chat cut new jobs into the project?
7. **Images.** Pantara AI makes text, SVG drawings and HTML previews. Photoreal images need an image model and its key, on his account:
   does he want them?
8. The 14 money-doc questions in `design/calls/2026-10-26-kirill-money-docs.md` §8 (plan per person or company, Stripe's fee on a
   refunded posting fee, the Funded badge, auto-approve after 3 days, and the rest), still unsent.

## Ours (no client needed)

- Rotate the Render database password (it was visible on an ops page before redaction).
- ~~One failing test (proxy, round 28 K-3)~~ fixed 2026-10-20: the sign-in redirect now carries the CSP too.
- Remove the NeowaveStudio login from this machine's `gh` (`gh auth logout --user NeowaveStudio`).
- Onboarding (Kirill 2026-10-21): his sector and sub-sector list (default: our 12 fields), whether equity/tokens become real payment kinds (default: preference only), and what "looking for people" should match (default: stored only). design/DEVIATIONS.md 2026-10-22.
- Market (2026-10-23): should holding work past its deadline stop a company accepting more (the prototype says "You cannot take on more work yet")? Today it is a nudge only. And is Accept wanted back on the market card, or is opening the job first right? design/DEVIATIONS.md 2026-10-23.
- Up front (Week 2 walkthrough, 2026-10-23): should the up-front share actually be released to the holder on acceptance or on signing? Today it is recorded as the agreed term and the whole price is held until both tick; the form and job page now say so. And should a held job priced in GBP/EUR/USD ever be payable in USDC (conversion), or is "Paid in" always the price's own currency while Pantara holds it (today: refused at posting)?
- Studio as Claude (2026-11-27, design/31): what a code run (`run_code`, E2B) and a page read (`web_fetch`) should cost in credits. Today both are inside the turn's `answer` credit, capped at 6 of each a turn and 300 code runs a company a day.

## Added 2026-11-28 (after the backlog blocks and the GEO cycles)
| # | Ask | Why it waits | Who |
|---|---|---|---|
| A1 | Price per edit for a logo's colour and name changes (call 2026-11-26, 19:03 "It's not free") | Built and priced by `credit_prices` kind `ai_edit` (2026-11-29): no row means no credits. The number is one row, and the Save button and outcome then show it | Kirill (the number) |
| A2 | Funding a new job from money still coming in (37:22) | Every release pays out at once; diverting part of a payout into a new job's hold changes where client money goes. "Room for another job" is built; the transfer is not | Kirill + Rohit |
| A3 | Stripe keys for identity checks (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) | The Stripe Identity adapter is built and off (`IDENTITY_ADAPTER=manual`) until they are set | Rohit |
| A4 | Credits for the AI-answers classifier, suggested questions and the GEO pieces | Metered and shown by kind (2026-11-29): `ai_visibility` 1 per ask today; `ai_visibility_assess` is added to the run's quote per ask; `ai_visibility_suggest` shows on its button. Each price is one `credit_prices` row (owner: "we decide creds later") | Rohit + Kirill (the numbers) |
| A5 | Google Search Console and GA4 for first-party AI visibility (GEO spec §26) | **Built 2026-12-13, hidden** (design/36 G11). To switch on: enable the Search Console API, Google Analytics Admin API and Google Analytics Data API on the production Google project; add `https://pantara.onrender.com/api/connectors/google-data/callback` to the OAuth client's redirect URIs; add `webmasters.readonly` and `analytics.readonly` to the consent screen and Google's verification (with A13); then `first_party` into `ON` | Rohit (Google project) |
| A6 | "Merge" for work done in parallel inside a project (26 Nov, 20:07) | What a merge produces is not said: one combined deliverable, or the two marked as one step? Placed as "Coming soon" | Kirill |
| A7 | Telegram bot token for the task summaries | `~/.claude/bin/tg-notify` is ready; needs the token and chat id | Rohit |
| A8 | The GIPHY celebrity and brand clips on job cards (PR #42 review) | A likeness and trademark risk on a paid marketplace; suggest licensed or original loops | Rohit |
| A9 | A separate user-content origin for scripted websites | Would let a piece carry real Motion, Lenis and WebGL; today only the code workspace can | Rohit |
| A10 | More bundled OFL fonts for website pieces | Inter is built in (design/14 ADR-020); a serif, a rounded and a condensed face need subsetting tooling (none in the repo) to stay under the page budget. Model-written `@font-face` data is still turned to `none` by `cleanCss`; `cleanCss` turns `url(data:font/woff2…)` into `none` (IMG allows only data images), so it needs a sanitiser change; system stacks mapped by character until then | Rohit |
| A11 | Pexels or Unsplash for website photographs | Larger, better-curated libraries than Openverse's CC0/PDM set (design/14 ADR-022); each needs the client's API key and its attribution terms, a second adapter on `src/core/ports/stock.ts` | Rohit |
| A12 | Google app in Testing mode (Studio's Google connector) | Up to 100 named test users, each sees the "Google hasn't verified this app" screen, and a connection lapses after 7 days (the Studio then asks to reconnect). Publishing removes the 7-day limit | Rohit |
| A13 | Google verification for `gmail.send` and `drive.file` (client 2026-12-14: they apply, with Business Profile and Search Console in the same application) | Sensitive scopes: before public launch the OAuth consent screen needs Google's verification (privacy policy, homepage, demo video) | Rohit |
| A14 | Yearly CASA security assessment for `gmail.readonly` (client 2026-12-14: sending first, reading later; the connector asks only for sending until `GOOGLE_GMAIL_READ=true`) | A restricted scope: past 100 users Google requires an independent CASA assessment every year, at the company's cost | Kirill + Rohit |
| A15 | Google Drive and Docs APIs on the production Google project | The Studio's Drive save needs the Drive API; changing a saved Doc needs the Docs API (both on for the local host's project 2026-12-05). Off on a host: saving or editing says Google did not take it (error 403), nothing else breaks | Rohit |
| A16 | A Google Places API key for the business check (Checklist 25) | The check reads a business's Google listing, rating and reviews through the Places API (New), Text Search: a plain API key on a Google Cloud project with billing on and the Places API (New) enabled, restricted to that API. Set as `GOOGLE_PLACES_KEY` on the host; until then the check's Google profile and Reviews parts say Google is not connected. Each check is one Text Search call with rating and reviews fields (Google's Enterprise + Atmosphere tier) | Client, to Rohit |

## Contacts, the umbrella CRM (Kirill, chat 2026-12-03; built 2026-12-04, design/42)

| # | What | State | Who |
|---|---|---|---|
| C-1 | Live connections: X API (paid tier to read posts and DMs), Telegram (a bot, or a user client the member signs into), WhatsApp Business Cloud API (Meta business verification; only business numbers), Instagram Graph (business accounts only), LinkedIn (no general messaging or feed API; partner programme), Substack (no API; RSS per publication), Granola (export or API access), Gmail / Outlook (Google and Microsoft OAuth apps with verification), Plaid (keys; money, not contacts) | Not built. Each needs an account, keys and for several a review; members can ask for a channel today and the asks are counted per channel on /contacts/channels | Kirill (which first, and the accounts) + Rohit (keys) |
| C-2 | What "verticals" match on beyond fields: parts made, volumes, regions, stage, ownership ("you own part of a company which makes x parts") | Built on fields, confirmed work and newcomers; richer matching needs those facts on a record | Kirill (the list of facts) |
| C-3 | A price in credits for Draft a message (`credit_prices` kind `crm_draft`) | Metered, free until a row is set | Rohit + Kirill (the number) |
| C-4 | Which plans get Contacts (all of it is open on every plan today) | Open on every plan | Kirill |

## Call 2026-12-07: what waits on the client (status for them: calls/2026-12-07-status.md)

| # | What | Meanwhile | Who |
|---|---|---|---|
| D-1 | The task decomposition framework, with a worked example | The cut keeps each deliverable whole, 24 rows at most | Jamie |
| D-2 | The five brick routes: the default and who may change it | Pantara AI or Market | Jamie |
| D-3 | What each project role may do (view, edit, admin, create bricks) | Company roles only | Jamie |
| D-4 | In-House marketing services and prices | No page | Kirill |
| D-5 | SEO/GEO, Network and project overview notes, screenshots | Built as they are | Kirill |
| D-6 | Which connector comes first | Google only, hidden | Kirill |
| D-7 | Learning from corrections: may one business's corrections (its change asks, its reviewers' fixes) improve the pieces Pantara AI makes for other businesses, and on what consent? | Each business learns only from its own corrections (design/31 G18) | Kirill |
| D-8 | Outside AI assistants (Claude, ChatGPT) acting in Pantara for a member, as Upwork allows since August 2026: wanted at all, which first, and whether any binding step may skip the member's confirm (design/47) | Only Pantara AI acts for a member, inside Pantara | Kirill |
