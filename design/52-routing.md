# 52 · Routing: where each job is offered

Checklist Part 4, items 49, 50, 51 and 55 (2026-12-17). The Studio decides who *does* each brick (item 29, `studio/doer.ts`);
routing decides who is *offered* it. Migration `0161_routing`.

## The steps, first that fits wins

| # | Step | When | What happens | Code |
|---|------|------|--------------|------|
| 1 | Capital tab | a capital brick (field `CP`) | listed only in the Capital tab; only an accepted raiser posts it (`writeJob`) | `route = 'capital'` |
| 2 | Your to-do list | a "You" brick | never posted; on the to-do list (item 23) | `brickRoute` → `owner` |
| 3 | Pantara AI | Pantara AI makes it whole and it passes the checks | made in-house, never posted | `brickRoute` → `in_house` |
| 4 | Your team | "Offer to my team first" on, and someone on the team works in the field | offered privately to those team members; no fee; no score | `route = 'team'` |
| 5 | People you know | "Offer to people I know first" on, and the owner knows someone in the field | invited privately (`job_invitations`), at most eight | `route = 'known'` |
| 6 | Your choice | the owner names one company, one of their societies, or a supplier by email | offered to them only | `route = 'chosen'` |
| 7 | The Market | always last | the whole Market, taken by request; the shortlist ranks linked companies first | `route = 'market'` |

A bounty is a contest (`kind = 'competition'`, the existing competitions): `route = 'contest'`, never offered in steps. On Post a job it
is the competition switch; a plan brick whose title names a bounty (`isBounty`: "Bug bounty for the token contract", not "Bug bounty page")
is posted as one by `studio.postPlan`, its prize paid in at posting. Marketing,
funded and milestone bricks follow the same steps (nothing in the router looks at the brick's kind).

`routeSteps()` in `jobs/route.ts` is the pure order. `planRoute()` (`jobs/acts/route.ts`) reads the facts: the company's switches
(`companies.route_team_first`, `route_known_first`, `route_moves_on`, all on by default), the team members whose `memberships.works_in`
holds the field (`teamInField`), the companies the owner knows (`knownFor`), and the owner's own pick. A named company, society or
supplier starts the route at step 6. The stored route is `jobs.route` (the step now) and `jobs.route_next` (the steps still to try).

## The 48-hour wait (item 50)

Steps 4-6 wait 48 hours (`jobs.route_until`). Every 15 minutes `jobs.routeMove` (`jobs/jobs.ts`, scheduled in `seed-system`) finds
open jobs whose wait is over with nobody holding them:

- the owner allowed it (`jobs.route_moves_on`, from the switch or the job's own box): `moveTo` the next step: the private offers are
  withdrawn and those companies told; at the Market the job becomes un-direct, taken by request (`approval`), and a society job goes to
  everyone.
- otherwise, or with an ask waiting on the owner: `route_waiting_at` is set, the owner is told, and the project's to-do list shows
  "Nobody took … in 48 hours" (`projects/todo-queries.ts`, kind `route`) with the next step as the recommended answer.

The wait shows on the job (`RoutePanel`, `routeLine`: "People you know until Thu 14:00. If nobody takes it, it goes to the Market by
itself.") and in Activity and History (`job.routed`, `job.route_moved`, `job.route_waiting`).

## Blocks (item 50.2)

Each brick of a plan is routed on its own in `studio.postPlan`. A step whose first step is private and that waits on a step not yet done
is held (`jobs.route_held`): no offers, no clock. When the step before finishes (`job.confirmed`, `job.paid`, `dispute.decided`,
`job.team_done`), `jobs/events.ts` releases it: offered now, its 48 hours start. A step routed to the Market is listed as before and
cannot be taken until the step before is done (26 C-12).

## Team work (step 4)

A team member who works in the field takes it (`jobs.takeForTeam`) and marks it done (`jobs.teamDone`). It closes as `confirmed` with
no holder; no `job.accepted` or `job.confirmed` is emitted, so no hold, no fee, no release. `core/settled.notTeamWork` keeps it out of
`realJob`/`realSql` (every figure) and the score's paying list: nobody can confirm their own work. Steps after it in a project go ahead
(`projects/events.ts` listens to `job.team_done`). A job paid in at posting skips the team.

## Licences (item 51)

A field with `requires_licence_kind` is offered at steps 4-5 only to a company whose licence has been checked (`countedLicences`):
`teamInField` needs the poster's own licence, `knownFor` skips the unlicensed, and `jobs.reroute` to one company refuses one without it.
Accepting was already gated (`job.accept`). The job page shows the gating to every reader (`LicenceGate`).

## Changing the route (item 51)

- On Post a job: "Who is offered it first" (my team, people I know, move on by itself) defaults to the company's switches.
- On a plan, before posting: "Who is offered each job" (`studio.setRoute`, stored on the row as `route`).
- On the job while nobody has it: `jobs.reroute` (team, people you know, one company, the Market), which also answers the to-do.
- The company's switches and each person's fields: Settings, Who gets your jobs (`jobs.setRouting`, `jobs.setWorksIn`).

## Bring your own people (item 55)

Post a job asks "Already have a lawyer or designer you use? Invite them to do it here." (and the job page asks again). The supplier gets
the `supplier-invite` mail (token sealed in the outbox) with a 14-day link to `/supplier/<token>`. Signed out it goes to Join and back;
with a company, `jobs.claimSupplier` offers them the job privately (a licensed field once their licence is checked) and tells the owner.
They accept on the job, are paid through Pantara, and the work builds their record. A claimed invitation makes them one the owner
"brought in" (step 5 and the shortlist link). A job at its team step moves to the owner's own choice when a supplier is invited to it or
joins for it, since team work counts in no figure or score.

## Tests

`jobs/__tests__/routing.test.ts`: the order (pure), each step on a posted job, the switches, the 48-hour move and the to-do, licence
gating, the owner's reroute, team work (no hold, no invoice, no score), blocks released by the step before, and the supplier invitation
from mail to accepted job.
