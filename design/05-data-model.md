# 05 · Data model

Postgres 16. Conventions: `id uuid primary key` (uuidv7 minted in app), `created_at
timestamptz not null default now()`, `updated_at` maintained by trigger where rows are
mutable, soft-delete only where the SPEC requires the row to stay readable (jobs, posts,
messages), `demo boolean not null default false` on every table the demonstration seed
can write (so "labelled as a demonstration on every screen" is a column, not a guess).
Enumerations are `text` with a `check` constraint listed inline. Money is `bigint` minor
units + `currency text`. All FKs `on delete restrict` unless stated.

Migration `0001_core` creates everything under **Core** and **Accounts & companies**.
Later migrations are listed per module in 06; this file is the target schema.

## Core

```
schema_migrations(version text pk, applied_at timestamptz)
sequences(name text pk, value bigint)                             -- public code counters
events(id uuid pk, at timestamptz, name text, actor_person_id uuid null, actor_company_id uuid null,
       subject_type text, subject_id uuid, data jsonb, request_id text, op_id uuid null, demo bool)
  idx (subject_type, subject_id, at), idx (name, at), idx (actor_company_id, at)
  unique (actor_person_id, op_id) where op_id is not null          -- idempotent acts (13 A3)
jobs_queue(id uuid pk, kind text, payload jsonb, run_at timestamptz, attempts int default 0,
       max_attempts int default 8, locked_at timestamptz null, locked_by text null,
       done_at timestamptz null, failed_at timestamptz null, error text null, created_at)
  idx (run_at) where done_at is null and failed_at is null
schedules(name text pk, cron text, kind text, payload jsonb, last_run_at timestamptz null, enabled bool)
mail_outbox(id uuid pk, to_email text, template text, data jsonb, state text check in
       ('queued','sent','failed'), provider_id text null, error text null, attempts int,
       sent_at timestamptz null, created_at)
files(id uuid pk, owner_company_id uuid null, owner_person_id uuid null, kind text,
  -- name text null (0097): the name a Studio program gave its file; kind studio_output is a file the Studio made, served to its person only (design/31)
       mime text, bytes bigint, sha256 text, storage_key text, scanned_at timestamptz null,
       scan_result text not null default 'pending' check in ('pending','clean','infected','error'), created_at, demo bool)
faults(id uuid pk, code text unique, at timestamptz, route text, message text, stack text,
       request_id text, person_id uuid null, seen_at timestamptz null, cleared_at timestamptz null,
       cleared_by uuid null)
rate_attempts(id bigserial pk, gate text, subject_hash text, at timestamptz)
  idx (gate, subject_hash, at);  partitioned by day or swept nightly
settings_kv(scope text, key text, value jsonb, pk(scope,key))                -- operator-set platform settings
agent_memories(id uuid pk, person_id uuid fk, company_id uuid fk, body text 3..300, thread_id uuid null fk, created_at, forgotten_at null)  -- 0098, design/31 G5
studio_plans.economics jsonb null  -- 0152, Checklist 28: the plan's start-up figures { currency, item, figures: { price|unitCost|firstSales|settledSales|rampMonths|rent|otherMonthly|deposit|stock: { value, by founder|source|assumed, source url } } }, money in minor units (studio/startup.ts)
business_memory(company_id uuid fk, kind place|money|time|handsOff, value text 1..120, said text 1..220, person_id uuid fk, thread_id uuid null fk, updated_at; pk (company_id, kind))  -- 0151, Checklist 26: the founder's own words, a later saying replaces the earlier
  -- persons.studio_memory boolean default true: off, nothing is read or saved
  -- persons.studio_style text default 'plain' check in (plain, operator): how the Studio writes to the person (0120, design/34)
assistant_thread_files(thread_id uuid fk cascade, file_id uuid fk cascade, name, doc_kind pdf|text|image, media, created_at, pk(thread_id,file_id))  -- 0099, design/31 G4
  -- files of kind studio_upload: kept with a conversation, sealed, served to nobody
studio_plans.template_answers jsonb null  -- 0100, design/32: the answers to the template's own questions the plan was fitted to
  -- since QA 17 Dec E4: { answers, saw: { title, notes } }, what the member was asked and picked at the cut, so a later template edit never rewrites it; a bare answers object is a plan cut before, read against the live template
_0153_plan_budget_backfill (plan_id → studio_plans on delete cascade, old_currency)  -- 0153, QA 15 Dec Q15-6: the plans whose rupee budget was put back as INR and what they read before, so down undoes exactly them; dropped by a later migration once rolling 0153 back is no longer needed
project_pots.suggested boolean not null default false  -- 0154, Checklist 31: a pot "Make it a project" suggested from the plan; counts for nothing until the owner keeps it (projects.keepPot)
cut_templates.edited_at timestamptz null, edited_by uuid null → persons  -- 0155, Checklist 32: an operator changed it on /ops/templates; the system seed never writes over it again
  -- MIG-02: 0155 down sets the edited rows aside in migration_stash.cut_templates_0155 and the next up puts them back, so a down→up never hands operator edits back to the seed
cut_template_outcomes (job_id pk → jobs on delete cascade, label → cut_templates on delete cascade, row_title, currency, price bigint, days numeric null, confirmed_at)  -- 0155, Checklist 32: one per confirmed job posted from a plan cut from a template; from three of a job, the next cut prices it at their middle
project_switch_ideas (project_id → projects on delete cascade, company_id, kind site_watch|ai_answers|site_rule, why, dismissed_at, created_at; pk project_id+kind)  -- 0154, Checklist 31: the switches a plan suggests, off until switched on where they live; dismissed_at: put aside
project_estimates (project_id pk → projects on delete cascade, company_id, currency, item ≤80, price_minor, unit_cost_minor, fixed_monthly_minor, sales_per_month numeric(12,3), cash_minor, fee_bp 0..5000, updated_by, updated_at)  -- 0158, Checklist 42/66, design/48: the owner's money estimates; every figure nullable (not given), each shown as Estimate
plan_results (plan_id pk → studio_plans on delete cascade, project_id → projects, company_id, count numeric(14,2), unit ≤40, updated_by, updated_at)  -- 0158, design/48: what a plan brought in, as the owner counts it; cost per result = spent ÷ count
company_credit_settings (company_id pk → companies on delete cascade, auto_top_up, top_up_cap 0..100000, warned_month YYYY-MM, top_up_month YYYY-MM, top_up_credits, updated_at)  -- 0159, Checklist 43: what happens at 80% of the month's credits; warned and top-up asked once a month; paused is read from the ledger, never stored
switch_firsts (company_id → companies on delete cascade, kind site_watch|ai_answers|rule|repeating_plan|daily_brief|alerts|act_within_limits, first_on_at, first_on_by → persons; pk company_id+kind)  -- 0159, Checklist 43.1: a switch's rough monthly credits are shown until its kind first goes on
studio_plans + title, success_measure, cadence once|weekly|monthly, period_start, due_on  -- 0160, design/51
studio_plan_waits (plan_id → studio_plans, waits_on → studio_plans; pk both)  -- 0160: the arrows on the plans map
project_ideas (id, project_id → projects, key, noticed, evidence, evidence_href, sure, move, row_title, field_id → fields, cost_minor, cost_credits, currency, expected, pot_id, who in_house|ai|people, who_why, state open|done|waiting|dismissed, plan_id, decided_by, decided_at; unique project_id+key)  -- 0160
business_notes (id, company_id, kind fact|preference|rule|brand, body, said, source conversation|owner|plan|venture_brief, thread_id, person_id, deleted_at; unique company_id+lower(body) while live)  -- 0160
jobs.measures jsonb not null default '[]', jobs.access jsonb null  -- 0162, Checklist 52.3/54, design/53: how success is measured, as the owner confirmed it; the access the worker needs, each line {what, connector google|x|null, given} (null: never set, suggested from the job's words)
terms_confirmations (id, company_id, kind post|rule, job_id null → jobs on delete cascade, rule_id null → project_rules on delete set null, via_id null → terms_confirmations, by_person_id → persons, terms jsonb, version 8..64, at; post needs job_id)  -- 0162, Checklist 54: the owner's tick: who confirmed which terms, when, in which version (sha256 of the terms); a job a Rule posts points at the Rule's tick (via_id)
job_shortlists (job_id → jobs on delete cascade, company_id → companies, offer_id → counter_offers on delete cascade, rank, points, reasons jsonb, at; pk job_id+company_id)  -- 0162, Checklist 59.2: Pantara AI's shortlist of who asked, rewritten on every ask, with why
confirmations.automatic text null check in ('no_answer','checks_passed')  -- 0162, Checklist 59.5: a side confirmed for it: 3 days without an answer (jobs.autoApprove), or Pantara AI within the owner's limits after every check passed (studio.buyWork)
assistant_turn_branches (id, thread_id → assistant_threads on delete cascade, after_turn_id null, turns jsonb, first_at, created_at)  -- 0101, design/31 G9: versions of a conversation set aside by Edit and Retry, put back by ‹ ›
site_watches (company_id → companies on delete cascade, site ≤300, person_id, markets, next_at, created_at; pk company_id + site)  -- 0130, call 2026-12-07: a site checked again every week, opt-in, three a company; its scans carry visibility_scans.weekly
business_checks (id, company_id → companies, requested_by → persons, site, free, scan_id → visibility_scans, ai_run_id → ai_vis_runs, ai_note, google_state queued|done|no-key|not-found|failed, google jsonb, google_at, created_at)  -- 0149, Checklist 25: the first one a company asks for is free; ai_vis_runs.free (same migration) is a run asked at no credits
selling_accounts (company_id pk → companies, rail_ref (encrypted Stripe account id), country, ready_at, created_by → persons, created_at)  -- 0150, Checklist 25: the company's own Stripe account for selling, Stripe collecting its fees and losses
payment_links (id, company_id → companies, created_by → persons, title 2..120, amount > 0, currency, stripe_ref, url, active, created_at, ended_at)  -- 0150: links on that account; never on Pantara's ledger
network_scans (id, company_id → companies on delete cascade, person_id, findings jsonb array, read jsonb, created_at)  -- 0136, status 2026-12-07: a network scan, ids and reasons only (names and visibility read again when shown); the newest five per company
network_watches (company_id pk → companies on delete cascade, person_id, next_at, created_at); network_scans.weekly boolean  -- 0137, status 2026-12-07 always-on monitoring: a network scanned again every week, opt-in; its member is told only of what is new
telegram_links (id, person_id unique → persons on delete cascade, code_hash unique null, code_expires_at, tg_user_id bigint unique null, tg_name)  -- 0138, client 2026-12-12: a member's Telegram account, linked by a one-time /start code kept hashed
telegram_business (tg_user_id bigint pk, connection_id unique, can_reply, enabled)  -- 0138: the business connection Telegram reports when the member adds the bot under Telegram Business → Chatbots
telegram_messages (id, person_id → persons on delete cascade, chat_id bigint, chat_name, message_id bigint, from_name, from_me, text_enc, at; unique person+chat+message)  -- 0138: the chats the member allowed, text sealed with APP_KEY, kept 30 days (telegram.sweep)
x_connections (id, person_id unique → persons on delete cascade, x_user_id, username, name, scopes, access_enc, refresh_enc null, expires_at, state 'live'|'reconnect')  -- 0140, client 2026-12-13: a member's X for the Studio, tokens sealed with APP_KEY; nothing X sends is kept
whatsapp_connections (id, person_id unique → persons on delete cascade, waba_id, phone_number_id unique, display_phone, name, token_enc, state 'live'|'reconnect')  -- 0141, client 2026-12-12: a member's WhatsApp Business number, connected by Embedded Signup
whatsapp_messages (id, person_id → persons on delete cascade, contact, contact_name, message_id, from_me, text_enc, at; unique person+message)  -- 0141: the number's messages both ways, text sealed with APP_KEY, kept 30 days (whatsapp.sweep)
connector_prefs (person_id → persons on delete cascade, app 'gmail'|'telegram'|'x'|'whatsapp' (0140, 0141), enabled default true, reads 'auto'|'ask' default 'auto'; pk person+app); assistant_threads.connectors_allowed text[]  -- 0139, client 2026-12-12: connectors as in Claude
seo_google_links (id, company_id unique → companies on delete cascade, person_id → persons on delete set null, email, scopes, access_enc, refresh_enc, expires_at, state 'live'|'reconnect', gsc_site, ga4_property, ga4_name, synced_at, sync_says)  -- 0142, GEO spec §26: the company's Google read grant for first-party data (design/36 G11)
seo_first_party (id, company_id → companies on delete cascade, dataset 'google_ai'|'google_all'|'ai_referral', day, page, country, device, assistant, impressions, clicks, sessions, key_events, revenue_minor, currency)  -- 0142: Search Console AI and overall, GA4 visits from AI assistants; each sync replaces its 90-day window
ai_vis_schedules (company_id pk → companies on delete cascade, person_id, repeats 1–3, next_at, created_at)  -- 0102, questions-2026-11-27 §15: AI answers asked again every week, opt-in
  -- platform studio_tools {code, fetch, thinking}: the Studio's costly tools on or off (design/31, admin.setStudioTools)
```

## Accounts & companies

```
persons(id uuid pk, email citext unique, email_pending citext null, password_hash text,
       verified_at timestamptz null, name text null, headline text null, bio text null,
       is_operator bool default false, state text check in ('active','deletion_requested','deleted'),
       timezone text default 'Europe/London', currency text default 'GBP',
       date_format text default 'dd MMM yyyy', totp_secret_enc text null, totp_enabled_at timestamptz null,
       contact_rule text default 'anyone' check in ('anyone','worked_with','nobody'),
       created_at, updated_at, deleted_at null, demo bool)
recovery_codes(person_id uuid fk, code_hash text, used_at timestamptz null, pk(person_id, code_hash))
email_codes(id uuid pk, person_id uuid fk, purpose text check in ('verify','reset','change_email','signin_2fa'),
       code_hash text, target_email citext null, expires_at timestamptz, used_at timestamptz null,
       attempts int default 0, created_at)
sessions(id uuid pk, person_id uuid fk, company_id uuid null fk, token_hash text unique,
       device_label text, ua text, ip_hash text, country text null, created_at,
       last_seen_at timestamptz, expires_at timestamptz, revoked_at timestamptz null, revoked_reason text null)
  idx (person_id) where revoked_at is null
companies(id uuid pk, handle citext unique, name text, kind text check in ('company','individual'),
       trade text null, location text null, size text null, description text null,
       logo_file_id uuid null, photo_file_id uuid null, plan text default 'standard',
       state text default 'active' check in ('active','restricted','suspended','removed'),
       state_reason text null, score int default 0, score_components jsonb,
       in_directory bool default true, availability text null, availability_note text null,
       personal_profile_attached bool default true, race_opt_in bool default false,
       vat_number text null, vat_rate numeric(5,2) null, created_at, updated_at, demo bool)
handle_history(old_handle citext pk, company_id uuid fk, changed_at)          -- redirects
reserved_handles(handle citext pk)
company_fields(company_id uuid fk, field_id text fk, kind text check in ('worked','wanted'), pk(company_id, field_id, kind))
memberships(id uuid pk, person_id uuid fk, company_id uuid fk, role text check in ('owner','manager','viewer'),
       created_at, created_by uuid, removed_at timestamptz null, unique(person_id, company_id))
  constraint via trigger: a company always has ≥1 active owner (refuse the removal/demotion that would leave none)
member_invites(id uuid pk, company_id uuid fk, email citext, role text, token_hash text unique,
       invited_by uuid, expires_at, accepted_at null, withdrawn_at null, created_at)
invite_links(id uuid pk, code text unique, created_by uuid, cap int, used int default 0,
       revoked_at null, note text null, created_at)
invite_uses(invite_link_id uuid fk, company_id uuid fk, person_id uuid fk, at timestamptz, pk(invite_link_id, person_id))
social_links(id uuid pk, company_id uuid null, person_id uuid null, kind text, url text, created_at)
login_links(id uuid pk, person_id uuid → persons on delete cascade, provider text in (google, microsoft, linkedin), subject text, email citext null,
  created_at, last_used_at null; unique (provider, subject), unique (person_id, provider))   -- 0045, design/07 §Sign-in with a provider
social_cards(person_id uuid pk → persons on delete cascade, line text null, hobbies/causes/charities/goals text[] (≤ 12 each), place text null,
  shown jsonb {item: anyone|members|me}, posted_at null (null = only its owner sees it), updated_at)   -- 0046, the social card (call 2026-10-19)
social_cards + looking_for text[] ⊆ (cofounder,mentor,mentee,investors,invest,collaborators,near,intro), intro_to, building, join_something bool, offer,
  commit_hours int, commit_from date, commit_money_minor bigint, commit_currency in (GBP,EUR,USD,USDC), would_move bool, pace in (steady,fast), risk in (low,some,high),
  setting in (in_person,remote,either), work_roles text[], sports/places text[], cofounding bool, investments jsonb ≤20, asked_at, answered text[], drafted_at
  -- 0167: the Pantara Life card and its six first-time questions (design/58)
work_cards(person_id uuid pk → persons, shown jsonb {line: anyone|members|me}, updated_at)   -- 0167: who sees each line of the work card (design/58)
work_offers(id uuid pk, person_id → persons, title ≤120, price_minor bigint ≥0, currency in (GBP,EUR,USD,USDC), unit in (job,hour,day,month), position int, created_at)   -- 0167
companies.score_detail text default 'full' check in ('full','score')   -- 0047: others read the score with its parts and changes, or the figure alone
files.sealed boolean default false (0048: stored AES-256-GCM under a key derived from APP_KEY; core/secret.ts sealBytes)
persons.onboarded_at timestamptz null   -- 0049: the questions after joining finished or skipped; existing persons set to the migration time
persons.handle text null unique (the @tag, one space with companies.handle), persons.country text null, persons.contract_law text null
  check in ('england-wales','delaware','new-york','singapore','switzerland')   -- 0053: sign-up makes the person only (Kirill 2026-10-21, stages 1, 3)
companies.registered_in text null, companies.website text null, companies.registration_number text null   -- 0053: "A company, I'm setting it up"
join_requests(id uuid pk, person_id uuid → persons, company_id uuid null → companies, typed_name text null, typed_website text null,
  state text default 'open' check in ('open','accepted','declined','withdrawn'), role text null check in ('owner','manager','viewer'),
  decided_by uuid null → persons, decided_at null, created_at; one open per (person_id, company_id); company_id or typed_name)
  -- 0053: "a company that's already on Pantara"; not found, the typed name and website wait for Pantara to link it
invite_uses.company_id nullable   -- 0053: an operator's invite link used by someone with no company yet
onboarding_preferences(person_id uuid pk → persons on delete cascade, intents text[] (need/do/fund/people/other), intent_note ≤300, intent_other ≤160,
  sectors/fund_industries text[] (field ids), subsectors text[] ('PR:Bridges', accounts/wants.ts), fund_stages text[], need_note ≤300, min_job_minor bigint null,
  min_job_currency, accept_kinds text[], cheque_band, updated_at)   -- 0054: what a person came for at sign-up (Kirill 2026-10-21, stages 2, 4, 5); one row, merged step by step (accounts.savePreferences); exported and erased with the account
-- 0058 (data only, no schema): a root post's reply_count set to its live replies where the two differ (QA W3-9); a vouch request left declined under a withdrawn vouch expired (QA W3-2); down is a no-op
messages.dismissed_at timestamptz null   -- 0062: a held message the recipient dismissed from Outside; stays held to its sender, never released by a later opening up
calls(id uuid pk, conversation_id → conversations, from_company_id/to_company_id → companies, proposed_by → persons, starts_at timestamptz, note ≤1000 null,
  link ≤500 https null, state text default 'proposed' check in ('proposed','accepted','declined','cancelled'), decided_by/cancelled_by → persons null, decided_at/cancelled_at null,
  replaces uuid null → calls (a time suggested on declining), created_at; index (to_company_id, state, created_at), (conversation_id, created_at desc), (replaces) where not null)   -- 0062: Book a call (Scope p8 fig 8)
messages_held_idx on messages (conversation_id, created_at desc) where state = 'held' and dismissed_at is null and deleted_at is null   -- 0062: the Outside list and its count
-- 0061 (data only, no schema): plans.caps.rooms = societies a company belongs to, joined or created: standard 1, operator 7, house null (no limit; core/plan-shape reads a null cap as Infinity) (Pantara-Plans.pdf p3); down restores 2 / 10 / 100
-- 0064 (data only, no schema): every demo company opted in to the Race (race_opt_in = true where demo), so the boards are not empty on staging; a real company's default stays off; down is a no-op (it cannot tell which demo rows the up turned on)
-- 0063: requests.state gains 'withdrawn' (a withdrawn vouch's request, the old 'expired' ones relabelled; Q30); files.scan_result gains 'unscanned' (stored while no clamd is set; every upload before 0063 relabelled, exports kept 'clean'; SPEC l.73); vouches.confirmed_by_offer boolean default false (confirmed by an offer made back, counted in that company's monthly ceiling; Q27)
investor_plans(code text pk check in ('investor','investor_pro'), name, monthly_minor bigint, six_months_minor bigint null, currency char(3)
  default 'GBP', raise_cap_minor bigint null (the largest raise it sees, null = every raise), position)   -- 0091
investor_subscriptions(id uuid pk, company_id → companies, plan_code → investor_plans, months 1|6, state pending|active|past_due|cancelled,
  rail, rail_ref null, period_start null, period_end null, cancelled_at null, created_at; one pending and one active per company)   -- 0091
companies + investor_plan text null → investor_plans, show_investor_badge bool default false   -- 0091
check_documents(id uuid pk, check_id uuid → identity_checks on delete cascade, file_id uuid → files on delete cascade, label text (1–80),
  added_by uuid → persons, created_at)   -- 0048: documents for a check under review; served to their owner and reviewers only
identity_checks(id uuid pk, person_id uuid null, company_id uuid null, kind text check in
       ('person','entity','investor','raiser','raise_closed'), provider text, provider_ref text null,
       state text check in ('started','passed','failed','expired'), checked_by text,
       checked_at timestamptz null, evidence_file_id uuid null, notes text null, created_at,
       -- 0090, investor and raiser checks only: region ('US','UK','EU') null, country char(2) null, basis text null check in
       -- ('us_verified','us_min_investment','uk_hnw','uk_sophisticated','eu_national','raiser'), statement_at date null,
       -- min_investment_minor bigint null + min_investment_currency char(3) null (both or neither), expires_at timestamptz null
       -- (a UK statement + 12 months; partial index identity_checks_lapsing), reminded_at timestamptz null)
terms_versions(id uuid pk, kind text check in ('terms','data_policy'), version text, body_md text,
       material bool, published_at timestamptz, announced_at null (0036: told once by terms.announce), unique(kind, version))
terms_acceptances(id uuid pk, person_id uuid fk, terms_version_id uuid fk, at timestamptz, ip_hash text)
consents(person_id uuid fk, key text, allowed bool, at timestamptz, pk(person_id, key))
data_exports(id uuid pk, person_id uuid fk, state text check in ('queued','running','done','failed'),
       file_id uuid null, error text null, requested_at, done_at null)
deletion_requests(id uuid pk, person_id uuid fk, state text, requested_at, scheduled_for timestamptz,
       done_at null, report jsonb null)
```

## Records (the company record)

```
documents(id uuid pk, company_id uuid fk, kind text check in ('licence','certificate','insurance','other'),
       file_id uuid fk, title text, issued_by text null, valid_until date null, created_at, demo bool)
licences(id uuid pk, company_id uuid fk, kind text, number text, document_id uuid null,
       confirmed_by_person_id uuid null, confirmed_by_company_id uuid null fk (0017: the company the confirmer acted for), confirmed_at timestamptz null, created_at)
  check (confirmed_by_person_id is null or confirmed_at is not null)
  trigger: refuse confirm when confirmed_by_person_id has an active membership in company_id   (SPEC §Company record · U2)
record_visibility(company_id uuid fk, field text, audience text check in ('public','members','counterparties','nobody'), pk(company_id, field))
record_sections(company_id uuid fk, section text, position int, shown bool, pk(company_id, section))
record_pins(company_id uuid fk, job_id uuid fk, position int, pk(company_id, job_id))
record_hidden_jobs(company_id uuid fk, job_id uuid fk, pk(company_id, job_id))
record_views(id bigserial pk, company_id uuid fk, at timestamptz, country text null, viewer_kind text)   -- nothing identifying (until 0059)
record_view_opt(company_id uuid pk, show_viewers bool)
score_history(id uuid pk, company_id uuid fk, at timestamptz, score int, components jsonb, cause_event_id uuid fk)
credentials(id uuid pk, company_id uuid fk, token text unique, fields jsonb, created_at, expires_at null, revoked_at null)
```

## Vouches

```
vouches(id uuid pk, from_company_id uuid fk, to_company_id uuid fk, field_id text fk, year int,
       state text check in ('offered','confirmed','ignored','withdrawn','superseded'),
       offered_at, confirmed_at null, confirmed_by_person_id uuid null, ended_at null, created_at)
  unique (from_company_id, to_company_id) where state in ('offered','ignored','confirmed')  -- one live vouch per ordered pair; ignored
       counts, because to its maker an ignored offer still reads as offered (0017; SPEC §Vouches · 4, 7)
  re-offer rest: a vouch withdrawn by its maker blocks a new offer to the same company for 30 days (REOFFER_DAYS)
  check (from_company_id <> to_company_id)
  trigger: confirmed_by_person_id must hold a membership in to_company_id and NOT in from_company_id   (SPEC §Vouches · U2)
  monthly ceiling: act counts offered rows per from_company_id in the calendar month
```

## Jobs (posting, market, a job, work list)

```
fields(id text pk, name text, gloss text, open bool, requires_licence_kind text null, position int)
job_types(code text pk, field_id text fk, name text, active bool)
jobs(id uuid pk, code text unique, company_id uuid fk,                      -- poster
       holder_company_id uuid null fk, project_id uuid null fk,
       title text, description text, field_id text fk, job_type_code text null,
       price bigint, currency text, deadline timestamptz null,
       criteria jsonb not null default '[]',                               -- fixed at post
       payment_terms jsonb not null,                                        -- {timing, kinds, upfront_pct}
       visibility text check in ('public','members','society'), society_id uuid null fk,
       state text check in ('draft','open','accepted','delivered','confirmed','paid','withdrawn','expired','handed_back','disputed'),
       posted_at null, accepted_at null, delivered_at null, confirmed_at null, paid_at null,
       withdrawn_reason text null, reposted_from uuid null fk, template_id uuid null,
       search tsvector, created_at, updated_at, demo bool)
  idx (state, posted_at desc), idx (company_id), idx (holder_company_id), idx (field_id), idx (society_id), gin(search)
  check (visibility <> 'society' or society_id is not null)
  check (holder_company_id is null or holder_company_id <> company_id)
job_drafts(id uuid pk, company_id uuid fk, person_id uuid fk, body jsonb, updated_at)
job_templates(id uuid pk, company_id uuid fk, name text, body jsonb, created_at)
job_invitations(id uuid pk, job_id uuid fk, company_id uuid fk, state text check in ('sent','accepted','declined','withdrawn'), created_at, unique(job_id, company_id))
job_questions(id uuid pk, job_id uuid fk, asked_by_company_id uuid fk, asked_by_person_id uuid fk, body text,
       answer text null, answered_by_person_id uuid null, answered_at null, created_at)
counter_offers(id uuid pk, job_id uuid fk, by_company_id uuid fk, price bigint null, currency text, deadline timestamptz null,
       note text null, state text check in ('proposed','accepted','refused','withdrawn','superseded'), decided_by uuid null, decided_at null, created_at)
confirmations(job_id uuid fk, by_company_id uuid fk, by_person_id uuid fk, at timestamptz, note text null, pk(job_id, by_company_id))
  trigger: by_company_id must be jobs.company_id or jobs.holder_company_id
hand_ons(id uuid pk, job_id uuid fk, from_company_id, to_company_id, state text check in ('proposed','agreed','refused'), reason text, created_at)
job_views(job_id uuid fk, day date, count int, pk(job_id, day))                  -- aggregate only
saved_jobs(company_id uuid fk, job_id uuid fk, person_id uuid fk, at, pk(company_id, job_id))
saved_searches(id uuid pk, company_id uuid fk, person_id uuid fk, name text, params jsonb, last_run_at null, last_seen_count int, created_at)
```

## Projects

```
projects(id uuid pk, code text unique, company_id uuid fk, title text, objective text null,
       state_cache text null, created_at, updated_at, demo bool)
project_jobs(project_id uuid fk, job_id uuid fk, position int, pk(project_id, job_id))
project_dependencies(project_id uuid fk, job_id uuid fk, depends_on_job_id uuid fk,
       pk(project_id, job_id, depends_on_job_id), check(job_id <> depends_on_job_id))
  trigger: refuse insert that creates a cycle (recursive CTE)                    (SPEC §Projects · U1)
project_members(project_id uuid fk, company_id uuid fk, part text, invited_by uuid, state text check in ('invited','joined','left'), pk(project_id, company_id))
project_members + sections text[] ⊆ (plans,memory,money,activity,files)   -- 0167: what an invited company may read (design/58)
projects + closed_at timestamptz null, closed_by → persons null   -- 0167: a closed project reads, changes nothing
project_roles(project_id → projects, person_id → persons, role in (owner,manager,member,viewer), sections text[], added_by, created_at, pk(project_id, person_id);
  unique (project_id) where role = 'owner')   -- 0167: one owner per project; backfilled from each company's first owner
project_brick_hands(id uuid pk, project_id, plan_id + seq | job_id, person_id | company_id, added_by, created_at; unique per brick and hand)   -- 0167: bricks given to people
project_job_suggestions(id uuid pk, project_id, by_person_id, title ≤160, why ≤400 null, state in (waiting,taken,dismissed), decided_by null, created_at)   -- 0167
project_comments(id uuid pk, project_id, by_person_id, body 1..1000, created_at)   -- 0167: a viewer's comments
venture_briefs(project_id uuid pk → projects on delete cascade, company_id → companies, what/audience/positioning ≤1500 null, brand_name ≤120 null, voice ≤800 null,
  decisions jsonb array ≤30 default [], shared text[] ⊆ (what,audience,positioning,brand_name,voice,decisions,links) default all but decisions, updated_by → persons null, updated_at)
venture_brief_proposals(id uuid pk, project_id → projects on delete cascade, company_id → companies, section in (what,audience,positioning,brand_name,voice,decision),
  body 1..1500, why ≤300 null, source in (studio,ai_work), source_id uuid null, state default 'proposed' in (proposed,accepted,dismissed), proposed_by/decided_by → persons null,
  decided_at null, created_at; index (project_id, created_at) where proposed; unique (project_id, section, md5(body)) where proposed)   -- 0119: the venture brief (design/39)
```

## Studio

```
studio_plans(id uuid pk, company_id uuid fk, person_id uuid fk, objective text, state text check in
       ('draft','refused','posted'), refusal_reason text null, rows jsonb, dependencies jsonb,
       estimate jsonb, engine_call_id uuid null, project_id uuid null, created_at, updated_at)
```

## Directory

```
shortlists(id uuid pk, company_id uuid fk, person_id uuid fk, name text, created_at, unique(company_id, person_id))
shortlist_items(shortlist_id uuid fk, company_id uuid fk, note text null, pk(shortlist_id, company_id))
```

0059 (Week 3 close 2026-10-26): `record_views` gains `viewer_person_id → persons`, `viewer_company_id → companies` (both on delete set null) and
`viewer_mode` ('visible','partly','private', the viewer's choice at that moment), indexed by viewer and by time; `persons.browse_mode` (default
'visible'); `plans.features` gains `views_days` (Free 0, Operator 30, House 365), `browse_private` (Operator, House) and `views_while_private`
(House). Views older than 365 days are deleted nightly (`core.sweep`). Plans p2 "BEING SEEN", p4 "Browsing privately" (over SPEC l.110).

0060 (Week 3 close 2026-10-26): a shortlist is one member's (SPEC l.234); each company-wide list was copied to every current member of
the company, items keeping `added_by`; a company with no current member gives it to its earliest owner ever, else its earliest member; a list no one ever held is dropped.

0066 (Week 3 close 2026-10-26): `record_appearances(company_id fk, searcher_person_id fk, day date, pk(company_id, day, searcher_person_id))`, both
on delete cascade, indexed by day: a company on the first page of the directory or search for a signed-in member of another company, once a
searcher a day. Deleted after 365 days with the views (`core.sweep`). Plans p2 "your views and searches over time".

## Societies

```
door_kinds(kind text pk, evaluator text, description text)   -- open, score_min, field, invite, vote
societies(id uuid pk, slug citext unique, name text, purpose text, owner_company_id uuid fk,
       door_kind text fk, door_params jsonb, member_count int default 0, search tsvector, created_at, demo bool)
society_members(society_id uuid fk, company_id uuid fk, role text check in ('owner','admin','member'), joined_at, left_at null, pk(society_id, company_id))
  trigger: ≥1 owner while society exists
society_applications(id uuid pk, society_id uuid fk, company_id uuid fk, state text check in ('waiting','admitted','refused'),
       reason text null, decided_by uuid null, decided_at null, created_at, unique(society_id, company_id) where state='waiting')
society_votes(application_id uuid fk, company_id uuid fk, vote bool, at, pk(application_id, company_id))
society_invites(id uuid pk, society_id uuid fk, company_id uuid fk, by uuid, state text, created_at)
society_posts  → use conversations with kind='society' (below)
```

## Messages

```
conversations(id uuid pk, kind text check in ('direct','job','society'), job_id uuid null, society_id uuid null,
       title text null, last_message_at timestamptz null, created_at, demo bool)
conversation_members(conversation_id uuid fk, company_id uuid fk, muted bool default false,
       archived bool default false, last_read_at timestamptz null, pk(conversation_id, company_id))
messages(id uuid pk, conversation_id uuid fk, company_id uuid fk, person_id uuid fk, body text,
       file_id uuid null, state text check in ('delivered','held','released'), held_reason text null,
       search tsvector, created_at, edited_at null, deleted_at null)
  idx (conversation_id, created_at), gin(search)
requests(id uuid pk, kind text check in ('introduction','offer','invitation','vouch','hand_on','counter_offer'),
       from_company_id uuid fk, to_company_id uuid fk, via_company_id uuid null, subject_type text, subject_id uuid,
       body text null, state text check in ('open','accepted','declined','expired'), decided_by uuid null, decided_at null, created_at)
conversation_reports → reports(subject_type='conversation')
```

Unread = `count(messages where created_at > conversation_members.last_read_at)` per
member; `read` is an act that moves `last_read_at` (SPEC §Messages · U3).

## Feed

```
posts(id uuid pk, company_id uuid fk, person_id uuid fk, body text, parent_id uuid null fk,
       quote_of_id uuid null fk, job_id uuid null fk, topic text null, field_id text null,
       like_count int default 0, reply_count int default 0, search tsvector,
       created_at, edited_at null, deleted_at null, demo bool)
post_likes(post_id uuid fk, company_id uuid fk, at, pk(post_id, company_id))
post_edits(id uuid pk, post_id uuid fk, body_before text, at, by uuid)
topic_follows(company_id uuid fk, topic text, pk(company_id, topic))   -- topic = 'field:PR' | 'tag:x'
```

## Network, pairs

No tables: both are queries over `jobs` (confirmed/paid) and `vouches`. A materialised
view `network_edges(company_a, company_b, jobs_count, first_at, last_at, total_minor,
vouched bool)` refreshed by the `job.confirmed` / `vouch.confirmed` event handler gives
the map its speed; reach beyond first degree is a bounded recursive CTE (depth ≤ 3,
limit 500 rows) (SPEC §Network · U2).

```
availability(company_id uuid pk, available bool, note text null, fields text[] null, until date null, updated_at)
pair_access(company_a uuid, company_b uuid, opened_to text check in ('parties','members','public'), pk(company_a, company_b))
```

0060 (Week 3 close 2026-10-26): `companies.hide_connections bool default false` ("Hide my connections", Plans p4), kept out of
`OPEN_LINE` and of vouch and society links; `plans.features` gains `intro_monthly` (Free 0, Operator 10, House null = no limit) and
`export_network` (Operator, House), and `reach_depth` becomes Free 1, Operator 2, House 3 (Plans p3).

## Assistant

```
assistant_threads(id uuid pk, company_id uuid fk, person_id uuid fk, title text null, created_at,
       goal text null check in ('found','scale','both'))   -- 0070: what a Studio conversation is for, picked before its first words
assistant_turns(id uuid pk, thread_id uuid fk, role text check in ('member','assistant'), body text,
       sources jsonb null,            -- [{table, id, label}] the rows the answer used
       engine_call_id uuid null, credits int default 0, created_at)
engine_calls(id uuid pk, company_id uuid fk, person_id uuid fk, kind text, adapter text, model text,
       input_hash text, input_tokens int, output_tokens int, cost_minor bigint, currency text,
       latency_ms int, outcome text check in ('answered','refused','error'), refusal_reason text null, created_at)
```

## Prices & market data

```
price_views(id uuid pk, company_id uuid fk, person_id uuid fk, name text, params jsonb, created_at)
price_alerts(id uuid pk, company_id uuid fk, person_id uuid fk, field_id text fk, metric text,
       direction text check in ('above','below'), threshold bigint, currency text, last_fired_at null, created_at)
price_stats_daily(day date, field_id text, currency text, n int, p25 bigint, p50 bigint, p75 bigint,
       median_hours_to_accept int null, pk(day, field_id, currency))   -- recomputed on job.paid / job.confirmed
```

## Notifications

```
notifications(id uuid pk, person_id uuid fk, company_id uuid fk, category text, kind text,
       title text, body text null, href text, read_at null, emailed_at null, digested_at null, event_id uuid null, created_at)
  idx (person_id, read_at, created_at desc); idx (person_id, href, emailed_at desc) where read_at is null (0036, one mail per thread)
  category: jobs | messages | vouches | societies | projects | money | prices | records | security | system | ops (core/notify CATEGORIES)
email_reverts(id uuid pk, person_id uuid fk, old_email, new_email, token_hash unique, event_id null, expires_at, used_at null, created_at)
  -- 0036: the old address's one-time "this wasn't me" link after an address change (26 N-4)
notification_prefs(person_id uuid fk, category text, product bool default true, email text check in
       ('each','digest','off') default 'each', pk(person_id, category))
```

## Money (08 has the reasoning)

```
holds(id uuid pk, job_id uuid fk unique, payer_company_id uuid fk, payee_company_id uuid null,
       amount bigint, currency text, fee_minor bigint, rail text, rail_ref text null,
       rail_release_ref text null,                                   -- set when the rail confirms the release (13 A5)
       state text check in ('pending','held','released','refunded','split','frozen'),
       held_at null, released_at null, decided_by uuid null, decision_reason text null, created_at)
ledger_entries(id uuid pk, at timestamptz, account text, company_id uuid null, job_id uuid null,
       hold_id uuid null, amount bigint, currency text,
       kind text check in ('hold','release','fee','refund','split','payout','chargeback','adjustment'), ref text, created_at)
  -- double entry: every movement is two rows summing to zero per ref; view ledger_balances
payments(id uuid pk, hold_id uuid fk, rail text, rail_ref text, amount bigint, currency text,
       state text check in ('created','authorised','captured','failed','refunded'), raw jsonb, created_at, updated_at)
payouts(id uuid pk, company_id uuid fk, hold_id uuid null, amount bigint, currency text, rail text,
       destination_id uuid fk, state text check in ('requested','sent','settled','failed'), rail_ref text null, created_at, updated_at)
payout_destinations(id uuid pk, company_id uuid fk, rail text, label text, masked text, rail_ref text,
       verified_at null, created_at)
invoices(id uuid pk, number text unique, job_id uuid fk, from_company_id uuid fk, to_company_id uuid fk,
       amount bigint, fee_minor bigint, currency text, state text check in ('draft','issued','paid','void'),
       issued_at null, paid_at null, pdf_file_id uuid null, created_at)
rail_webhooks(id uuid pk, rail text, event_id text unique, received_at, processed_at null, payload jsonb)
```

## Premium & credits

```
plans(id text pk, name text, monthly_minor bigint, currency text, caps jsonb, features jsonb, credits_monthly int)
       -- 0065: name 'Free' for code 'standard'; caps open_jobs 3/20/null, projects 1/3/null, searches 3/20/null, studio_jobs 9/40/null,
       --   templates 3/null/null; features instant_alerts, look_counts, more_filters false/true/true (Pantara-Plans.pdf p1–p2; null = no limit)
subscriptions(id uuid pk, company_id uuid fk, plan_id text fk, state text check in ('active','past_due','cancelled'),
       rail text, rail_ref text null, period_start, period_end, created_at)
credit_ledger(id uuid pk, company_id uuid fk, delta int, balance_after int, reason text, engine_call_id uuid null, at)
credit_prices(kind text pk, credits int)
```

## Moderation & admin

```
reports(id uuid pk, kind text check in ('company','post','conversation','job'), subject_id uuid,
       by_company_id uuid fk, by_person_id uuid fk, reason text, evidence jsonb null,
       state text check in ('open','in_review','decided','appealed','appeal_decided'),
       owner_person_id uuid null, decision text null, decision_reason text null, decided_at null, created_at)
appeals(id uuid pk, report_id uuid null fk, company_id uuid fk, about text, body text,
       state text, owner_person_id uuid null, decision text null, decision_reason text null, decided_at null, created_at)
admin_actions(id uuid pk, at timestamptz, actor_person_id uuid fk, action text, subject_type text,
       subject_id uuid, reason text null, data jsonb)      -- INSERT only; revoke UPDATE/DELETE for app role
support_tickets(id uuid pk, reference text unique, person_id uuid null, email citext, subject text, body text,
       fault_code text null, state text check in ('open','answered','closed'), created_at, updated_at)
```

## SEO & GEO

```
visibility_scans(id uuid pk, company_id uuid fk, requested_by uuid, state text check in ('queued','running','done','failed'),
       markets jsonb, findings jsonb null, proposed_jobs jsonb null, engine_call_id uuid null, credits int, created_at, done_at null,
       step smallint 0..4 (0089: queued, reading pages, engines, AI assistants, scoring), started_at null (0089: when a runner claimed it))
-- 0094 AI answers (GEO spec 2026-09-17), all company-scoped:
ai_vis_brands(id, company_id, name, is_target, domains text[], aliases text[], active)      -- one active target; a dropped rival is set inactive, never deleted
ai_vis_prompts(id, company_id, provenance 'manual'|'ai_suggested', active)
ai_vis_prompt_versions(id, prompt_id, version, text, language, market, brand_class)         -- immutable (trigger): an edit is the next version
ai_vis_runs(id, company_id, requested_by, state queued|running|done|partial|failed, surfaces text[], repeats 1..5, credits_quoted, classifier_version)
ai_vis_observations(id, run_id, company_id, prompt_version_id, provider, model, surface_type api|consumer_ui|first_party_console, surface_name,
       collection_method, cites, repeat_index, status queued|running|completed|failed|excluded, error_code, answer_text, raw jsonb, engine_call_id,
       unique (run_id, prompt_version_id, surface_name, repeat_index))
ai_vis_citations(observation_id, role visible_citation|retrieved_source, position, url, domain, title)
ai_vis_mentions(id, observation_id, brand_id, matched_text, start_offset, end_offset, match_type name|alias|domain, mention_order, list_rank, classifier_version)
```

## Search

`tsvector` columns on `companies` (name, trade, description, fields), `jobs` (title,
description), `societies` (name, purpose), `messages` (body). Triggers keep them current on
insert/update (SPEC §Search · U3). One query unions the four with visibility predicates and
`ts_rank`, grouped by kind.

## Contacts (0124, design/42)

| Table | What | Key rules |
|---|---|---|
| `crm_contacts` | A person a company keeps | company, owner person, `private`, name ≤120, headline ≤200, org ≤120, `linked_company_id`, `linked_person_id`, `topics text[]`, `last_touch_at`, `demo`; cascade with the company |
| `crm_handles` | Where a contact is reached | channel in (email phone x telegram whatsapp linkedin instagram substack granola web), value normalised, `scope` = 'team' or the owner's id; unique (company, scope, channel, value) so an import joins, never duplicates |
| `crm_marks` | A person's own marks | (contact, person, mark in priority/close/favourite); never read by anyone else |
| `crm_events` | The timeline | kind note/message/update/life/article/reply, channel (the handles' plus pantara and meeting), direction in/out/none, body ≤8000, `message_id` unique per contact (the inbox listener adds a message once) |
| `crm_watches`, `crm_finds` | 14-day mutuals watches and what each found | a watch names a contact or a company; a find is unique per (watch, key) |
| `crm_topics` | A person's topics for Reading | (person, topic) |
| `crm_channel_asks` | Who asked for which channel to be connected | (person, channel) |

0131 (2026-12-11): the job type `LEG.EW.ENTITY` (company set-up) is in Other work, not Legal; open untaken jobs, plan rows and drafts moved with it.
0132 (2026-12-11): `persons.suspended_at` and `suspended_reason` (never one without the reason), set only by `admin.setPersonState`; apart from `state`, so an account that is closing keeps closing.
0133 (2026-12-11): `job_deliveries(id, job_id, by_company_id, by_person_id, note, link, file_id, created_at)`: what came with a delivery. The file's kind is `job_delivery`.

## Roles at the database level

Two Postgres roles: `pantara_app` (DML only; no `UPDATE`/`DELETE` on `events`,
`admin_actions`, `ledger_entries`, `score_history`) and `pantara_migrate` (DDL). The app
never connects as owner.
