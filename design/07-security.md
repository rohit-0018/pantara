# 07 · Security and access control

Maps to SPEC §Security and access control (8+7), §Account and access (sessions, rate
limits), and the platform's secret handling. Every item here has a test named in 06 or
below.

## Identity and sessions

- Passwords: `scrypt` (N=2^15, r=8, p=1, 16-byte salt, 64-byte key) from `node:crypto`,
  stored as `scrypt$<params>$<salt>$<key>`; compared with `timingSafeEqual`. Minimum 12
  characters everywhere (join, reset, change). Checked against the top ten thousand common passwords (SecLists, bundled as `core/weak-passwords.ts`, checked on the password and on its core once leading and trailing digits and punctuation are stripped, so "password1234" is refused), Pantara's own words, and a single repeated character
  shipped in the repo (offline, no network call).
- Sign-in answer is identical for unknown email and wrong password, and takes the same
  time (dummy hash compare on the unknown path). Test asserts the message and a timing
  envelope.
- Session token: 32 random bytes, base64url; the DB stores `sha256(token)` only. Cookie
  `pantara.session`: `HttpOnly; Secure (outside dev); SameSite=Lax; Path=/`; 30-day
  expiry, sliding `last_seen_at`; absolute cap 90 days.
- Every session row carries device label (parsed UA, browser and system only), `ip_hash`
  (sha256 with a daily server salt; never the IP), `network` (the address made coarse:
  IPv4's first two octets as `82.13.x.x`, IPv6's /32), country (a CDN's two-letter header:
  `x-vercel-ip-country`, `cf-ipcountry` or `x-country-code`), created/last seen. Address
  and country are read only from the proxy `TRUST_PROXY` names (`vercel` or `forwarded`);
  with `off` neither is read. There is no geo-IP database. The settings page lists them as
  "Chrome on Linux · 82.13.x.x · United Kingdom"; ending one revokes the row; the next
  request with that cookie gets `/enter` (a members-only page sends it there and back, not
  to "Not found": the proxy passes the page's address, the member template redirects).
- Correcting the address at the verify step answers the same whether or not the new
  address has an account; when it has one, the person's address is unchanged, the code
  goes nowhere, and that account's owner gets the "already registered" mail.
- Password reset: code by email (hashed, 10 min, 5 attempts), sets the new hash, revokes
  every session including the one performing it, emails "every device was signed out".
- Email change: code sent to the new address; `persons.email_pending` until verified;
  old address gets an informational mail.
- 2FA: TOTP (RFC 6238, 30s, 6 digits, ±1 window) via `otpauth`; secret encrypted at rest
  with `APP_KEY` (AES-256-GCM); 10 recovery codes shown once, stored hashed, single-use.
  Sign-in with 2FA enabled is two acts: `signIn` returns `{needs: "2fa", ticket}`;
  `signInSecond(ticket, code)` opens the session. The ticket is a 5-minute `email_codes`
  row of purpose `signin_2fa`.
- Verified email gates every act with `requires: "verified"` (all but join, verify,
  resend, correct-email, reset, accept-terms, read-notices). The refusal names the act and
  says why, with the `/verify` link (SPEC §Security · 1).

## Sign-in with a provider (2026-10-20)

"Continue with Google / Microsoft / LinkedIn" on /enter and /join; "Connected logins" in Settings → Security. Built on Pantara's own
accounts, sessions and second factor; the provider only proves who the person is (ADR-011).

- **Flow.** `/api/auth/<provider>` seals a fresh `state` and PKCE verifier (LinkedIn takes no PKCE) in the `pantara.login` cookie
  (AES-256-GCM with `APP_KEY`, httpOnly, SameSite=Lax, path `/api/auth`, 10 min) and redirects to the provider. The return
  (`/api/auth/<provider>/callback`) spends the cookie, compares the state in constant time, exchanges the code (Arctic) and reads the
  OpenID id token. Its claims are checked (issuer, audience = our client id, expiry); the signature is not fetched, since the token came
  from the provider's token endpoint over TLS to our secret (OIDC Core §3.1.3.7 · 6). Nothing from the provider is ever put on a page raw.
- **Identity.** A login is the provider's `sub` (`login_links(provider, subject)` unique), never the address: an address can change hands
  at the provider, the subject cannot. One account per provider per person.
- **Which address counts.** Google and LinkedIn: their `email_verified`. Microsoft: a personal account's address (tenant
  `9188040d-…`) or one with `xms_edov` (the domain's owner checked it, an optional claim set on the app registration); any other Microsoft
  address is unconfirmed, since a work tenant's admin can type any address (the "nOAuth" takeover).
- **Sign-in.** A linked subject signs its person in. An unlinked one with a confirmed address that matches a **confirmed** account is
  linked to it, and the owner gets a security notice (mailed). It is never linked on an unconfirmed address, nor to an account whose
  address was never confirmed (someone may have started it with the victim's address: the reset code to that address settles it).
  A second factor that is on is still asked (`/enter/second`). No address, no link. Rate: `signin.ip`.
- **Join.** An unknown provider account goes to `/join?via=1`, the identity sealed in `pantara.joinvia` (path `/join`, 30 min). The join
  act takes the provider's address over anything typed, sets no password (`password_hash = "none$provider"`, which no password matches),
  links the subject, and with a confirmed address marks the account confirmed at once (no code; a colleague's invitation seat is taken as
  `verifyEmail` would). An unconfirmed address gets the usual six-digit code. Every other join rule (handle, names, invite links,
  invite-only) is the same.
- **No password.** Such an account is told to set one (via `/forgot`) before any act that asks for the password (change password or
  address, second factor, closing). The sign-in answer and its timing are the same as a wrong password (the dummy hash is compared).
  The last way in is never disconnected. Closing an account deletes its links.
- **Settings.** Connect (`?intent=link`, bound to the session that asked) and Disconnect, each with a security notice. The provider
  accounts are listed with their address and dates, and are part of the data export.
- **Hosts.** A provider shows only when its client id and secret are set (`GOOGLE_*`, `MICROSOFT_*` + `MICROSOFT_TENANT`, `LINKEDIN_*`).
  Redirect URI to register: `<APP_URL>/api/auth/<google|microsoft|linkedin>/callback`. `LOGIN_TEST_PROVIDER=true` swaps every provider for
  a form at `/api/auth/test-consent` for the journeys; `env()` refuses it outside `test`, or `local` on a localhost `APP_URL`.

## Authorisation

- `may(actor, action, subject)` in `src/core/authz.ts` is the only place rules live. Rules
  are a typed table; a test enumerates every act's `action` and fails if no rule exists.
- Party checks are in the rule (`job.company_id === actor.companyId`, membership in the
  conversation, etc.), never in the page. Pages call `may()` only to decide whether to
  render a control, and print the refusal reason when not (SPEC §Every screen · 7).
- Roles: owner > manager > viewer; `roleAtLeast()` helper. Operator is a person flag;
  operator acts have `requires: "operator"` and are only called from `/ops/*`.
- Detail pages inherit their parent's gate: `/jobs/[code]` runs the same `market()`
  visibility predicate; `/society/[slug]/…` the same membership check; a test fetches
  every detail route as an outsider and asserts 404 (SPEC §Security · U7).
- `/ops/*`: 404 (not 403) for non-operators; never linked from member surfaces; a grep
  test asserts no `href="/ops` outside `src/app/(operator)`.
- No `preview`/`debug` query parameter opens anything. The preview-as mode of a record
  (SPEC §How a record looks · 8) is a server-side render with a `viewerKind` override that
  only lowers privileges, never raises them.

## Rate limits (SPEC §Security · U4)

DB-backed (`rate_attempts`), keyed by gate + `sha256(subject)`, **fail closed** when the
DB is unreachable (the act refuses with "try again in a minute"; a fault is written).
Subject is the email for sign-in/join/reset, the person id for signed-in acts, and the
request IP (from Vercel's `x-real-ip`, never the first `X-Forwarded-For`) as a second
dimension on public gates.

| Gate | Limit | Tells `after`? |
|------|-------|----------------|
| signin (per email) | 10 / 15 min | yes |
| signin (per ip) | 60 / 15 min (password and provider sign-ins) | yes |
| connect a provider (per person) | 10 / hour | yes |
| join (per ip) | 5 / hour | yes |
| verify / 2fa code (per person) | 5 attempts per code, 20 / hour | yes |
| reset request (per email) | 3 / hour | yes |
| post job | 30 / hour | yes |
| messages.send | 120 / hour, 10 / min | yes |
| feed.post | 20 / hour | yes |
| invites (company member + job) | 50 / day | yes |
| vouches.offer | 10 / month (the ceiling) | yes |
| assistant.ask | by credits, plus 60 / hour | yes |

## Input ceilings (SPEC §Security · U5)

Every text field has a zod `max()` in its module's `schema.ts`; the table of ceilings is
generated into `design/CEILINGS.md` by `npm run trace`. Defaults: title 140, handle 3–30
`[a-z0-9-]`, description 8,000, message 4,000, post 1,000, reason 1,000, bio 2,000,
criteria ≤ 20 items × 300. Arrays capped. Files: images ≤ 10 MB, documents ≤ 25 MB,
attachments ≤ 25 MB; MIME by sniffing (`file-type`), not by extension; allowlist.

## Secrets and leakage (SPEC §Security · U6)

- `src/core/env.ts` is the only reader of `process.env`; zod schema; the app refuses to
  start in production with a missing required value and lists the names (never values) on
  `/ops/settings` and in the boot log.
- Error pages render the fault code only. The stack goes to `faults` and the log. A test
  throws inside a page and asserts the response contains no stack frames and no env value.
- Server Components never pass secrets as props; a lint rule flags `process.env` outside
  `core/env.ts`.
- Headers (set in `next.config.ts`): `Content-Security-Policy` (self + fonts + the rail's
  checkout domain), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal.
- Server Actions: Next 16 encrypts action ids; we additionally give every act a stable
  name and check the origin header on route handlers; CSRF is covered by `SameSite=Lax`
  plus origin check.
- Webhooks (`/api/webhooks/[rail]`) verify the provider signature before parsing and store
  the raw event with its id for idempotency.

## Files

Uploads go to the storage port with a server-minted key; nothing in the key reveals the
owner. Serving is `/f/[id]`; the route decides from the session (owner, operator, public image, a document under the record's visibility, a room's attachment for its members) — there is no signed token; the route checks `may(actor,
"file.read", file)` (owner, counterparty for job attachments, public for logos). Scan hook
runs as a job; files are byte-sniffed against an allowlist (pdf, png, jpeg, webp) and capped at 10 MB; there is no virus scan and no re-encoding yet (`scan_result` is written as `clean` on upload; see DEVIATIONS "not virus-scanned").

## Abuse surfaces and what stops them

| Surface | Control |
|---------|---------|
| Code brute force | 5 attempts per code, 20/hour, code invalidated on 5th miss |
| Enumeration via join | join says "taken" (unavoidable for a handle; for email we send a "you already have an account" mail and show the same success screen) |
| Spoofed source | `x-real-ip` from the platform only |
| Session fixation | token minted after credentials; cookie replaced on sign-in |
| Self-confirmation | DB triggers on `confirmations`, `licences`, `vouches` |
| Double accept | `SELECT … FOR UPDATE` + state check inside the transaction |
| Label collision | `sequences` row locked `FOR UPDATE` |
| Fixture leakage | no fixture in the request path; `demo` column; test on empty DB |
| Operator surfaces | role + 404 + no links |
| SSRF via SEO scan | fetch allowlist (http/https only, no private ranges, 5 redirects, 10 MB) in the engine adapter |
| Prompt injection via assistant tools | the model is handed read-only tools only (`draft_job` and `cut_objective` answer to the member's own phrasing through the deterministic shapes, never to the model); posting requires a second explicit act from the member; model output is rendered as text, never executed |


## Dependencies (2026-10-15)

`npm audit --omit=dev` is clean after Next 16.4.1 and the removal of `sharp` (it was never imported). The dev tree carries one open advisory, `braces` through `micromatch` under `kysely-codegen` (the type generator, run only on a developer's machine); no fixed `braces` release exists yet and the forced fix would downgrade the generator five majors, so it stays and is re-checked at each release. vitest is on 5.

### Client address and country behind a proxy (review 2026-10-17)

With `TRUST_PROXY=forwarded` the client address is the **rightmost** `X-Forwarded-For` hop, the one the host's proxy appended; hops to its
left were typed by the caller and are ignored. A country is read only from the header named in `COUNTRY_HEADER` (for example
`cf-ipcountry` when Cloudflare sits in front); unset, no country is read, because Render sets none and any other header could be typed.
