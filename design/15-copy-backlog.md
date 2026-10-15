# Copy backlog — what the voice audit left open (2026-10-15)

A read-only audit of every member- and operator-facing string against GUIDELINES §6 and
design/11 "VOICE" found 46 items. The incorrect ones (a price hint that said minor units,
an ISO date, dead anchors, an internal doc reference) and 46 plain rewrites are done. Items 2, 3, 4, 6, 9, 10, 11 and 12 were done on 2026-10-15 (recital sentences, join page,
the unverified refusal, remedies in refusals, capitals from enums, help wording, the fee
from the plan, the restricted sentence), as were the stray "we", "row", "act" and "rail"
words. Items 1, 5, 7, 8 and 13 were done on 2026-10-15 (money sentence, `src/ui/labels.ts` state words, edit page, report references, reassurance strings); item 14 needs no change. Nothing on this list is open; the entries stay as the record of what was said and why.

1. Done 2026-10-15 with the proposed sentence; the client may still reword it (DEVIATIONS). Was: money claim vs the manual rail. `money/page.tsx` "Pantara never holds your money: a
   payment rail does" and the invoice's "holds no funds" are untrue when paid by bank
   transfer to Pantara's account. → "Held money sits with the payment provider, or with
   Pantara when paid by bank transfer, until both sides confirm." Drop the invoice line.
   (Client wording; see DEVIATIONS "fee bearer" and "neobank" rows.)
2. The schema-recital sentence the founder called jargon: market "Open jobs with a price, a
   deadline and what done means"; jobs/new "A title, a field, a price, a deadline and what
   done means"; welcome "Posted with a price, a deadline and what done means"; wire "Every
   post carries its company's confirmed record next to its name." → "Name your price and
   your date. Anyone can read these; join to act." / "Say what you need, what it pays, and
   when." / "Priced, dated, posted." / "Every post shows the poster's confirmed record."
3. Join page: "Six answers, and none of them are decoration. Each one becomes a row
   something later reads … the code we email unlocks acting." → "Six answers. Every one is
   used. The emailed code unlocks acting."
4. `core/act.ts` unverified refusal still ends "We sent you a code." → "A code is in your
   inbox."
5. Done 2026-10-15 (`src/ui/labels.ts`, `stateWord(family, state)`). Was: raw state pills where a noun belongs: holds on `money/page.tsx` (pending/held/released),
   `JobThreads.tsx` offer and invitation states, `VerificationRoom.tsx` check states,
   `RecordSections.tsx` vouch states, `help/page.tsx` ticket states, `seo/page.tsx` scan
   states, `studio` plan states. Each table wants its own label map, like STATE_LABEL.
6. Refusals that name no remedy: "That company cannot take work right now." (move.ts,
   accept.ts), "…cannot be written to right now." (conversations.ts), "…cannot receive a
   vouch right now." (vouch.ts), "That company cannot be offered the job." (post.ts),
   "…cannot join right now." (project.ts) → `${name} is ${state}; it can again when an
   operator lifts that.` "That field is not open for posting yet." → add "An operator opens
   fields; ask from Help." "Start signing in again." → "That sign-in step expired. Start
   again from the sign-in page."
7. Done 2026-10-15. Was: `jobs/[code]/edit/page.tsx` one sentence for two cases → "Somebody holds this job; talk
   to them in the job room." / "This job is {label}; it cannot be edited."
8. Done 2026-10-15 (`shortRef("RP", id)`; the appeal link carries the id). Was: UUIDs shown to members: `admin/acts/reports.ts` "quoting report ${r.id}", help's report
   rows and the appeal form → a short reference like the ticket's.
9. Done earlier (no such string remains). Was: lower-case sentence starts from enums: "upheld. The reporter…", "Appeal ${decision}",
   "The door is now \"score\"." → capitalise and label.
10. `help/page.tsx` "or the card link where the host takes cards" → "or, where card payment
    is on, a link to pay by card." "rail" → "payment provider" in help and on the invoice.
11. `premium/page.tsx` "Fee 2.5% on settled work" is hard-coded; render the plan's fee.
12. `core/authz.ts` restricted sentence: fall back without "no reason recorded"; add
    "Appeal from Help."
13. Done 2026-10-15. Was: Reassurance about the implementation: "read from the jobs", "Timeline, from stored
    dates", "Every figure here is computed by the platform", "on the same number the door
    tests" → cut, or say it to the reader.
14. Strings that promise mail, Stripe or the worker without saying so locally: README and
    the test script now say where codes and files land; the product copy stays as is.
