# 58 · Two cards per person, Pantara Life's questions, project roles

Checklist Part 6: items 78-79 (the work card and the social card), 82-83 (Pantara Life's first-time questions) and 96-97 (roles on a
project). Migration `0167_cards_roles`.

## Two cards, one identity check, one trust score (78-79)

| | Work card | Social card (Pantara Life) |
|---|---|---|
| Where | the person's profile on their company's record, `/record/:handle/people/:id` | `/life/:id`; your own at `/life` |
| Lines | fields of work, what they sell and the price, licences, past work with receipts, what clients wrote, trust score, badges | the line, open to co-founding, looking for, building, can offer, can commit, how they like to work, hobbies, causes, sports, places, past investments |
| Read | `records/work-card.ts` `workCardFor(personId, viewer)` | `accounts/life-queries.ts` `lifeCardFor(personId, viewer)` |
| Who sees each line | `work_cards.shown`, default anyone; set at `/settings/work-card` (`records.setWorkCard`) | `social_cards.shown`, default Pantara members; investments default to the investor alone |
| Stands alone | yes: a person with a company has a work card whether or not they posted a social card | links to the work card for proof (`workHref`) |

Both cards read the same `core/person-trust.ts` `personTrustOf`: the person's passed identity check, their company's trust score (through
`redactForViewer`, so the record's score audience applies) and the badges (identity checked, accredited raiser, investor plan). The work card
reads its lines through `recordFor` of the person's company, so nothing the record hides shows on the card; a line closed to the viewer
comes back `null` from the query and never reaches the component. What they sell is `work_offers` (`records.addOffer`, `records.removeOffer`,
price in minor units, per job, hour, day or month, up to 12). Past work is the company record's confirmed deliveries, each with its receipt
(`/jobs/:code/receipt`); what clients wrote is the note the client left when it confirmed the job.

The profile card's Pantara Life side now opens the posted card, or says they have not posted one. The record's people cards flip to
"Open their card".

## Pantara Life's questions (82-83)

Asked the first time someone opens `/life`, never at sign-up. Six, one at a time, each with Skip and Skip the rest
(`accounts.answerLife`, `LIFE_QUESTIONS` in `accounts/cards.ts`):

1. What are you looking for? (several: a co-founder, a mentor, someone to mentor, investors, to invest, collaborators, people in my
   field or city, an introduction to someone specific)
2. What are you building? or "Nothing yet, I want to join something"
3. What can you offer?
4. How much can you commit? (hours a week, full time from a date, money, would move)
5. How do you like to work? (pace, risk, in person or remote, the part you like: building, selling, running, funding)
6. What are you into outside work? (interests, causes, sports, places)

`social_cards.answered` keeps where they are; `asked_at` is set when all six are answered or set aside, and the questions are not
asked again (every answer stays editable on the card). On the last one Pantara AI drafts the card's line from the answers and the
links the person added (`draftLine`, rules: every word comes from what they said), unless they wrote a line themselves;
`accounts.draftLife` drafts it again. The card stays private until posted (`accounts.postSocialCard`, the same card as before).

"Open to co-founding" is a switch (`accounts.setCofounding`) and a filter on the people list. Investors add past investments in the
editor; that line starts at "Only me" and shows only if they choose.

**Looking tells no one.** `lifeCardFor` and `lifePeople` write nothing: no event, no notification, no view count. The one thing that
tells someone is an introduction request (`accounts.askIntro`, rate-limited, only to a posted card with something readable to
members), which notifies them in Messages.

## Project roles (96-97)

| Role | Who | Can |
|---|---|---|
| Owner | one per project (`project_roles` unique index); made on `project.created`, backfilled from each company's first owner; one who left the company, or is no longer an owner or manager on it, is none, and the company's owners own it until they hand it over | everything; alone adds or removes managers, shares sections, hands over, closes and reopens, deletes |
| Manager | a named manager, or anyone on the company as owner or manager who is not named otherwise | runs the project: plans, bricks, posting, pots and Rules within the owner's limits, the to-do list, adding members and viewers, giving out bricks |
| Member | named by email | works on the bricks given to them (edits their draft and checklist while unposted), uses the chat, suggests jobs for the to-do list, reads plans and the business memory; sees prices only on their own bricks; posts and spends nothing |
| Viewer | named by email, or on the company as a viewer | reads the sections shared with them and comments; changes nothing |
| Invited company | a joined `project_members` company | reads the sections shared with it (`project_members.sections`) and its own bricks; gives its own bricks to its own people |

People hired from the Market are not members: holding a job gives no role. Pantara AI is not a role: its work shows in Activity as
Pantara AI.

- **Rules** are in `core/authz.ts`: `project.read`, `project.run`, `project.own`, `project.people`, `project.brick`, `project.suggest`,
  `project.chat`, `project.comment`, each with a plain refusal; every one but read refuses on a closed project ("This project is
  closed: it can be read, not changed.").
- **The role** is resolved once by `projects/role-queries.ts` `roleIn(projectId, actor)` and checked by every project act (plans, pots,
  Rules, Money & profit, delete, the Studio plan and Pantara AI's pieces on a project).
- **Prices** are dropped in the read: `projectByCode` sets each job's price to 0 and marks it `priceHidden` for a member who does not
  hold it and anyone without the money section, and leaves it out of the totals. `peoplePanelOf` does the same for plan rows. The map
  says "Price not shared".
- **Acts** (`projects/acts/roles.ts`): `projects.addPerson`, `removePerson`, `share`, `handOver`, `close`, `reopen`, `handBrick`,
  `unhandBrick`, `editBrick`, `suggestJob`, `decideSuggestion`, `comment`. Closing is refused while a job on the project is taken,
  delivered, disputed or has money held; a closed project gets no briefs, late-job alerts, ideas or repeating rows. Handing over makes the old owner a manager; the new owner must be on the company as owner
  or manager.
- **Activity** names the person for every role action, whichever company they came from. A suggested job shows on the owner's to-do
  list ("Suggested job"); taking it adds it as a brick on the newest plan.
- **On the page** the "People and roles" Fold (`projects/ui/People.tsx`, `#people`) shows your role and what it allows, everyone on the
  project, and for those who run it: add someone, share, give a brick, suggestions, and for the owner hand over and close. A member
  sees their bricks with draft and checklist editors, the plans (prices only on theirs) and the business memory; a viewer sees what is
  shared and the comments.

## What is not built here

- Payment methods and manager limits are the company's (Money settings, `company.limits`): a project owner who is a manager on the
  company is held to managers' limits. See DEVIATIONS 2026-12-17.
- Links on the social card are not fetched; the draft reads only their kind (X, Instagram, a site).
- Matching people on Pantara Life is the list and its filters; there is no match notification yet, so nothing notifies but an
  introduction request.
