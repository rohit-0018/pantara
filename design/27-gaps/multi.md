# 27 · Multi-company, roles and sessions: QA pass

Date 2026-10-18. Tested against the local dev server (http://localhost:3000) and the spec in `design/23-gaps/spec.txt`.
Headless Playwright Chromium was used, with one browser context per device and extra tabs inside a context where a test needed them.
The database was only read: codes and invite tokens came from `mail_outbox`, and states were checked with SELECTs. No source was changed and
no tests were run. The scripts and the full run log are in the session scratchpad (`r27p/`). Screenshots are in `design/27-gaps/multi-shots/`.

Test people and companies, all made through /join and invitations:
- `r27p-owner@` owns **R27P Alpha Works** (`@r27p-alpha`).
- `r27p-multi@` owns **R27P Beta Builders** (`@r27p-beta`) and is a manager on Alpha. This is the person on two companies.
- `r27p-viewer@` is a viewer on Alpha. They joined at sign-up through an invitation.
- `r27p-closer@` owns **R27P Close Co** alone.
- `r27p-link1@` joined through an operator invite link.

The four jobs posted during the run (`J-FEAAAC6`, `J-FEAAAC9`, `J-FEAAADA`, `J-FEAAADB`) were withdrawn at the end with the reason "R27P QA cleanup".
No 500s, page errors or new `faults` rows appeared during the run. The only console errors came from requests the harness aborted on purpose
while capturing server actions, plus one expected 404 for a conversation the person may no longer see.

Severity: **High** = the promise is broken, or someone can act on the wrong company. **Medium** = a spec item only partly met. **Low** = polish, or a weaker guard than expected.

## Defects

| id | sev | steps | expected (spec) | actual | screenshot |
|---|---|---|---|---|---|
| P-1 | High | 1. Sign in as `r27p-multi@` on one device and act as Alpha. 2. Tab 1: open /jobs/new and fill the form (the header says "You are in R27P Alpha Works"). 3. Tab 2, same device: Switch company → Beta. Opening a Beta notice through `/n/<id>` does the same. 4. Tab 1: press **Post it**. | L40 "switch between them without signing out"; L547/L552 the server checks the caller for every act. The brief: acting on the wrong company must be impossible. | The job is posted **as R27P Beta Builders** (`J-FEAAAC6`, "Posted as J-FEAAAC6"). The form was drawn for Alpha, and nothing warns about the change. The company is stored on the session, so a switch in any tab silently re-targets every open form in every other tab. Most acts take their company from `actor.companyId` (`requires: "company"`), so post, studio, vouch, settings and record forms all behave this way. A stale reply in an Alpha conversation is refused, but with "No such conversation.", which gives no clue that the company changed. | `multi-shots/p1-stale-tab-posted-as-beta.png` |
| P-2 | High | 1. `r27p-multi@` acts as Alpha on device B1 and leaves a filled /jobs/new form open. 2. The owner removes them from Alpha on another device. 3. B1 presses **Post it**. | L37 "remove them, ending their access at once"; L48 "Removing a person ends their sessions for that company only". | `revokeCompanySessions` moves the B1 session to the person's next company (Beta) and shows nothing. The stale Alpha form posts **as Beta** (`J-FEAAADA`). Alpha itself is safe: a replayed Alpha reply is refused. But the person does something as a company they never chose, and no screen says "you were removed from Alpha; this device now acts as Beta". | `multi-shots/p2-removed-stale-tab-posted-as-beta.png` |
| P-3 | Medium | 1. Alpha has two owners (`r27p-owner@` and `r27p-multi@`) after the hand-over and promotion in this run. 2. Open Settings → People as either owner. 3. A manager or viewer looks for "Leave". | L41 "Never be left with no owner" and L49 "The last owner cannot be removed or demoted" mean an owner who is not the last can step down. L40: a person belongs to companies by choice. | Your own row has no controls, for any role. `authz.ts` `membership.change_role` refuses any self-demotion ("Hand ownership over before stepping down"), even with another owner present. `membership.remove` always refuses self. There is no leave act. A manager or viewer can only leave by being removed or by closing the whole account, and a co-owner can never step down. | `multi-shots/p3-people-after-handover.png` |
| P-4 | Medium | Sign in a few times (each sign-in is a session), then open Settings → Sessions. | L10 "See every device and session … and end any one of them"; L594 "See and end every active session". | Only the 6 newest sessions are listed, followed by "And 19 older sessions: the button below ends every one but this device." The older live sessions cannot be seen, and none of them can be ended alone. Place is not shown, but the page says so itself (this host has no trusted proxy), so that part is not counted here. | `multi-shots/p4-sessions.png` |
| P-5 | Low | 1. Sign in on D1 (Chrome) and D2 (iPhone). 2. On D1, turn on a second factor. 3. Reload D2. | L593 "turn on a second factor"; L21 sessions end everywhere at once. | D2 stays signed in and is never asked for a code. New sign-ins do need the code, and a wrong code is refused. Turning 2FA on does not offer to end other sessions, so a session already taken over survives the owner securing the account. A password change does sign the others out. | (log `r27p/run.log`, s19) |
| P-6 | Low | 1. Act as Beta. 2. Open the Alpha notice "Harbor Mint Labs wrote to you" from /notifications (`/n/<id>`). | L486 "Follow every notification straight to the thing"; L40. | It does switch safely: the session moves to Alpha, the conversation opens, and the person must be an active member for the switch. But the act's "Read. You are acting as R27P Alpha Works now." is dropped by the route's 303 redirect, so only the small header chip changes. Combined with P-1, opening a mailed link silently re-targets every open tab. The switch also happens on a GET. | `multi-shots/p6-notice-silent-switch.png` |
| P-7 | Low | 1. `r27p-multi@` has one unread message for Alpha and one for Beta. 2. Act as Beta and look at the nav, the Switch company menu and Inbox. | L339 "an accurate unread count"; L482 unread marked. | The bell shows one total (2) for both companies. The Inbox badge counts only the current company (1). The Switch company menu lists "R27P Alpha Works · manager" with no unread count. Acting as Beta, nothing outside /notifications shows that Alpha has an unread message. | `multi-shots/p7-switcher-no-counts.png` |
| P-8 | Low | 1. The owner invites `r27p-viewer@`. 2. The viewer joins from the link at sign-up and confirms the code. | 26 N-6 says owners hear who joined; L38 shows who did what. | The owners get no "joined" notice. `takeClaimedInvites` (companies/acts/invite-seats.ts) writes the seat silently. The signed-in accept path (`acceptInvite`) does send it: the owner got "R27P Mia Multi joined R27P Alpha Works as manager". | (notifications query in log, s7) |
| P-9 | Low | Send a message to Alpha (from `poster@`). | L35-36 a viewer "can only read"; L480 a member is told when someone messages them. | Only the owner and the manager get the notice. `notifyCompany` defaults to `roles: ["owner","manager"]`, so a viewer is never told about anything on the company they read for: messages, jobs or money. If this is intended, the role text should say "viewer: reads, gets no notices". | (s7 notifications query) |
| P-10 | Low | Open `/join?invite=<used-up or withdrawn code>` signed out. | L12 a capped invite link; L634 say what went wrong, with a way forward. | The page shows the normal join form with no warning. The refusal ("used as many times as it allows" / "was withdrawn") appears only after the whole form is filled and sent. A member-invite link (`/invite/<token>`) does warn at the top on load. | `multi-shots/p10-used-link-after-form.png` |
| P-11 | Low | 1. `r27p-closer@` schedules a close (7-day grace). 2. Open /jobs/new. | L599 "told beforehand exactly what is deleted"; L27 jobs that complete and report. | Posting, inviting and every other act stay open during the grace, with no banner saying the account is closing. New live work makes the day-7 job quietly cancel the close. The person is then told by a notice, but nothing warns them at the moment they post. | (s17 log) |
| P-12 | Low (policy) | As the Alpha manager, open Settings, /seo and /studio. | L35-36 manager "can post, accept and message"; the brief says a manager has no plan powers. | A manager can change the company's public address (handle), its directory listing, the contact rule and field visibility. A manager can also spend plan credits ("Scan · 12 credits", Studio "360 credits left"). Payouts, the plan itself, seats and closing are correctly owner-only. Either narrow `company.edit` and credit spend to owners, or state in the role text that managers can do these things. | (roles survey, s-roles) |

Fix direction for P-1/P-2 (one change covers both). Every company-scoped form should carry the company it was drawn for, as a hidden
`asCompany` field that `ActForm` sets from the viewer. The act runner then refuses with a clear message when it differs from `actor.companyId`:
"This page was opened as R27P Alpha Works; you are acting as R27P Beta Builders now. Reload to continue."
After a removal, the device's next page should say which company it moved to.

## Passes

**1. One person on two companies**
- The Switch company menu and Settings → Companies list both companies with their roles. Switching is per device: D1 on Alpha and D2 on Beta stay independent.
- `/`, `/inbox`, `/work` and `/money` show only the current company's data. Alpha's Harbor Mint thread never appears under Beta, and Beta's Alpha thread appears only under Beta.
- /notifications lists both companies' notices, each labelled "for R27P Alpha Works" / "for R27P Beta Builders".
- `/n/<id>` for the other company switches the session and opens the item (but see P-6). A notice for a company you are no longer a member of does not switch you. That comes from reading the code (`actAs`), not from a browser test.
- Acting on the other company's objects is refused on the server, for example replying in an Alpha conversation while acting as Beta ("No such conversation.").

**2. Roles**
- Viewer: post, message, Studio, societies, projects, wire, assistant, race, network save and company edit are all hidden, each with one reason ("A viewer reads; …"). The payout and plan sections say "Only an owner …".
- Manager: post, message and accept are shown. Payouts ("Only an owner moves money out …"), the plan, invites and roles are refused.
- Server enforcement was checked by capturing the owner's own server-action POSTs and replaying them from manager and viewer sessions:
  - adding a payout account → "Only an owner can manage payouts and where money is paid."
  - inviting someone as owner → "Only an owner can change who is on the account."
  - Nothing was written.
- Role changes take effect on an already-open session on another device:
  - The manager was demoted to viewer while their post form was open. Submitting it then gave "Only an owner or a manager can post work."
  - A viewer promoted to manager saw the post form after one reload.
  - Each change asks to confirm ("It applies on their next request"), says what the new role allows, and notifies the person.
- Removal:
  - A person on one company: every session is revoked at once, and the next request lands on /enter.
  - Signing in again: Inbox, Money, Work and Post each say "belongs to a company … you are not on any company's account yet".
  - The removed person's /notifications shows only "You were removed from R27P Alpha Works". Alpha's notices are hidden, and the code (`notifications/queries.ts`, `unreadCount`, digest) excludes them.
  - The person on two companies: their Alpha conversation 404s, and a replayed Alpha reply is refused.

**3. Ownership and closing**
- Hand-over: the target becomes owner and the old owner becomes manager. Both get security notices ("You own …" / "You handed …"). The old owner loses member management straight away.
- The last owner has no controls on their own row, and the database trigger backs that up.
- There is no separate "close a company" act. A company closes with its owner's account when that owner is the only person on it.
  - Closing is refused with reasons: open jobs are listed with "(open: withdraw it)". "You leave R27P Alpha Works; it carries on without you" was shown for the company with another owner.
  - After the job was withdrawn, the close was scheduled ("Closing on 25 Oct 2026"), sign-in still worked, and Cancel brought the person back to `active` with the request `cancelled`.
  - The money-held path was not exercised: it needs an accepted, funded job with a passed identity check.

**4. Sessions**
- Two and then three devices were signed in. A new-device notice and mail went out for iPhone and Windows, with the time in the person's timezone. A repeat sign-in from a known Chrome/Linux device sent none.
- Ending one session from another device signed out only that device.
- "Sign every other device out" signed out D2 and D3 and kept D1.
- A password change signed out the other devices, with a notice and a confirmation message.
- 2FA: the setup secret is shown, confirming needs the password and a code, and ten recovery codes are shown once. A new sign-in goes to /enter/second, a wrong code gives "That code is not right.", and the right code signs in. Turning it off needs the password.
- The session list shows device, began time and last-seen time.

**5. Invite links**
- Member invite:
  - Used link → "This invitation link no longer works."
  - Withdrawn link → the same message, then an offer to join on your own.
  - Opened by a different signed-in account → "This invitation … was sent to a different address" with no accept button.
  - Signing up from the link with a different email → the same refusal, and no account was made.
  - Invited to an email that already has an account (re-inviting a removed person) → the signed-in accept works and the old seat is restored.
  - Inviting someone already on the account is refused, and so is a second open invite.
- Operator invite link: cap 1 → the first join succeeds and the second gets "used as many times as it allows". The count reads 1/1. A withdrawn link and an unknown code are each refused with their own sentence.
- **Not tested:** member-invite *expiry* (7 days). It needs a database write or waiting a week. In the code, `acceptInvite` and `claimableInvite` both check `expires_at`.
