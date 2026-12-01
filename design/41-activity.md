# 41 · What members do: the activity record (2026-12-01)

Owner, 2026-12-01: "lets do a good logging plan so that we can explore what others do". Before this, Pantara kept what members *did*
(every act as an `events` row, every model call in `engine_calls`, every conversation in `assistant_turns`, every error in `faults`) but
not how a Studio turn went, nor where people go. The client tests by trying things; this is how we see what they tried and where it broke.

## What is kept (`activity`, 0122)

| Kind | When | Person kept | What |
|---|---|---|---|
| `turn` | every Studio turn (Studio, a project, a job, the Dock) | always: running the service, and the conversation itself is kept anyway | surface, plan, model, answered / refused, ms, credits, the tools in order, the tools that failed or were refused, parts drawn by kind, words in the message (a count), files attached, stopped, workspace steps, preview |
| `page` | every page a person opens (`ui/Beacon`, one beacon per navigation; `/ops` left out) | only with their analytics consent (`consents.key = 'analytics'`); otherwise only the plan | the route with ids, codes and handles replaced (`/jobs/:code`, `/studio/:id`) |
| `click` | a fixed list (`core/activity` `CLICKS`): Retry, Stop, model picked, preview opened, a file downloaded, a reply copied | as `page` | the name and up to four short words or numbers (the model, a port, a file's extension) |

Nothing a member typed is copied into `activity`. The turn also writes one `studio turn` log line (the same fields) for Render's logs.
A card's yes or no is already kept with its proposal; a chip is sent as the member's message, so neither is a click here.

## Where it is read

`/ops/activity` (operators): today, 7 or 30 days; turns, people, the median and slowest-tenth turn, the share of turns where a tool failed
or that were refused, stopped turns, workspace turns, credits; each Studio tool with how often it ran and failed (red above 20%); where
turns start, models, plans; the turn list (all, something failed, slowest); the screens opened and the clicks; the people most recently
active, each opening their trail (their turns, their acts from `events`, and the pages and clicks they allowed us to keep, newest first).

## Rules

- **Consent.** A page or click is tied to a person only with analytics consent, which is off by default (join and Settings). The turn is
  service data, like the conversation.
- **Export.** `activity` is in the person's data export ("How you used Pantara"); `agent_workspaces` is not (a sandbox id; the
  conversation and the code it handed over are).
- **Kept 180 days**, then deleted by the nightly `core.sweep` (`pruneActivity`).
- **Abuse.** The beacon is rate-limited (`activity.beacon`, 600 an hour per person or address), always answers 204, accepts only a path or
  a listed click name, and never fails a page.

## Next, when there is data

- A funnel per goal (first message → questions answered → cut → posted) from turns and events.
- Weekly digest to the owner of the five most-failed tools and the slowest turns.
- Sessions (visits grouped by gaps over 30 minutes) once enough people consent.
