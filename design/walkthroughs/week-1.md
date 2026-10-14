# Walkthrough · Week 1 — Foundation, accounts and companies

Run on the latest build (staging, or local `npm run dev`). Each step names the SPEC line it
shows. Tick as you go; anything that does not match is a bug, not a note.

## Before
- `npm run check` green (typecheck, lint, tests).
- `npm run migrate status` shows every migration applied; `npm run seed:system` run.
- Mail adapter: on staging, Resend sandbox; locally, codes print in the server log.

## Script

1. **Signed out** (§Signed out · 1–3, 6, U1): open `/`. You are sent to `/enter?to=/`. Open
   `/welcome`: what Pantara is and how a job travels, twelve fields. `/market` and
   `/directory` render read-only (empty on a fresh database and say so).
2. **Join** (§Account · 1; §Terms · 1): `/join`, six answers, submit. You are signed in at
   once; the top bar says "Confirm your email to act"; the terms version is recorded
   (`/promises` shows "You accepted version …").
3. **Verify** (§Account · 2, 3; §Security · 1): try `/settings` → open; try "Build my export"
   → refused with "Confirm your email address before acting" and a link to `/verify`.
   Enter a wrong code five times → "last try"; resend; enter the right one → confirmed.
   **Identity** (§Account · 11, U4): Settings → Verification → Start the identity check →
   "under review"; as the operator, `/ops/checks` → record passed → the member's row says
   "passed on <date> by <operator>" and they get a notification and a mail. Start again is
   refused while passed.
4. **Sessions** (§Account · 7, U1): sign in from a second browser/profile. Settings → Sessions
   lists both with device, began, last seen. End the other → that browser lands on `/enter`
   on its next request. "Sign every other device out" keeps this one.
5. **Reset** (§Account · 6, U6): `/forgot` with an unknown address and a known one → same
   sentence. Use the code → every device signed out, sign in with the new password.
6. **Second factor** (§Settings · 2, U2): turn on, scan, confirm, note recovery codes. Sign
   out; sign in → second step; use a recovery code once; it does not work twice.
7. **Change email** (§Account · 8): request change → code goes to the new address, the old
   one stays until confirmed; confirm → old address gets a notice.
8. **Company and people** (§People · 1–8): invite a colleague as manager (mail with link);
   accept it in the other browser → they are on the account; change their role; try to
   demote yourself as the last owner → refused with the reason; hand ownership over → you
   are a manager; the audit trail on `/ops/members/<company>` names who did each step.
9. **Settings** (§Settings · 5, U3): set timezone to Asia/Kolkata and currency EUR → the
   session list shows times in that zone immediately.
10. **Handle** (§How a record looks · 9, U4): change the address; the old one redirects.
11. **Export and deletion** (§Account · 13, 14, U7): build export → run the worker (`npm run
    worker` or the cron route) → mail with a link; the file downloads and contains your rows
    without hashes. Request deletion as a sole owner → refused; after handing over → scheduled,
    mail says what is kept; cancel.
12. **Operator** (§Administration · 1–3, 6, 7): as an operator, `/ops/faults` lists faults
    newest first; `/ops/settings` names missing host settings; `/ops/invites` makes a capped
    link and shows the companies it produced. As a member, `/ops` is a 404.
13. **Platform** (§Platform · 1, 4, 5): the app on an empty database shows empty states
    everywhere; `migrate verify` passes; the restore drill result is on `/ops/platform`.

## Status 2026-10-13
Steps 1–12 and the restore-drill half of 13 are built and driven locally (identity:
`verification.test.ts`; operator: `admin.test.ts`, `support.test.ts`; notifications:
`notifications.test.ts`; every `/ops/*` page returns 200 to an operator and 404 to a
member, checked with curl; `npm run worker`, `npm run backup`, `npm run restore-drill`
ran, result on `/ops/platform`). Step 1's `/market` (read-only, empty until jobs) and `/directory` are built, with
`/record/[handle]` (listed+active for strangers, always for members, 301 from an old
handle), `/robots.txt` and `/sitemap.xml` (`public.test.ts`). Left in 13: the
empty-database route sweep as a Playwright run, and CI.
