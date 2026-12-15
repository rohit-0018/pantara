# 39 · The venture brief

2026-11-29. Asked by the client in writing (Jamie, 2026-11-29): "A living document per venture: what it is, audience, positioning, brand
(name, voice, assets), decisions made, links. Started from the Idea Creation and Assembly outputs (or written by the owner), kept up to
date by Pantara AI as work lands (each change a proposal the owner can see). Every brick receives the parts of the brief it needs: AI
pieces in their prompt, Market jobs as an attachment the worker sees once they hold the job. Private by default; nothing shown on the
public Market." A venture is a project (`projects`): one brief per project.

## What is stored

Migration 0119.

- `venture_briefs` (project pk, company, `what` ≤1500, `audience` ≤1500, `positioning` ≤1500, `brand_name` ≤120, `voice` ≤800,
  `decisions` jsonb `[{text ≤300, at}]` ≤30, `shared` text[] of what a holder sees, `updated_by`, `updated_at`). Made empty the first
  time it is written. `shared` defaults to every section except decisions.
- `venture_brief_proposals` (id, project, company, `section` what|audience|positioning|brand_name|voice|decision, `body` ≤1500, `why` ≤300,
  `source` studio|ai_work, `source_id` the piece, `state` proposed|accepted|dismissed, who proposed, who decided, when). The same words for
  the same section wait once (a partial unique index on `md5(body)` while proposed).
- Links are the project's own `reference_links` (0073), not copied. Brand assets are what Pantara AI already made for the project (its
  brand piece's name, colours and logo, `madeFor`) and the project's documents (0080); the brief does not hold files of its own yet.

## The acts (`projects/acts/venture-brief.ts`)

| Act | Who | Tier | What it does |
|---|---|---|---|
| `projects.editVentureBrief` | the owner (`job.poster`) | commit | Writes the sections sent; an empty one clears it, one not sent stays. Decisions one per line; a decision kept keeps its date. Sets `shared`. |
| `projects.proposeVentureBrief` | the owner's Studio | draft | Proposes one section's new text or one decision. Refused when the brief already says it (`unchanged`) or the same one waits (`duplicate`). Changes nothing. |
| `projects.fillVentureBrief` | the owner | never (a button, not a Studio tool) | Reads the project once and proposes what the brief does not say yet (below). Writes nothing into the brief. |
| `projects.decideVentureBrief` | the owner | commit | Accept writes the proposal into the brief (a decision is appended, at most 30); dismiss leaves the brief. A decided proposal is refused (`decided`). |

Pantara AI proposes in three ways:

1. **The project's conversation** has the tool `projects_proposeVentureBrief` (project scope only; the projectId is the conversation's).
   The project line in the system prompt tells the model to keep answers and pieces to the brief and to propose when the member settles a
   section in the conversation.
2. **A finished brand piece** (`studio/jobs.ts`, kind `visual` with a brand name) proposes that name as `brand_name`
   (`projects/jobs.ts` `proposeBrandName`, in the piece's own transaction; nothing when the plan has no project or the brief already says it).

3. **The owner presses "Fill in from this project"** (next section).

## Filled from the project (2026-12-11, client call 2026-12-07)

`projects.fillVentureBrief` (`acts/brief-fill.ts`, reading and checks in `brief-fill.ts`). One model call reads what the project has settled
(`fillRecord`, its own company's rows only): the goal and the business details, what each plan was built on, the newest version of each piece
Pantara AI finished (12 at most), the jobs confirmed on the Market by title, and the documents already read. It answers with changes to what
it is, the audience, the positioning, the voice and the decisions, each naming the piece it came from.

- Every change waits for the owner's yes, as any proposal does. One the brief already says, one already waiting and one the owner dismissed
  are left out. The brand name is never suggested here: a finished brand piece does that.
  "The same" includes the same thing in other words: seven in ten of the words that carry meaning shared, when both have four or more
  (`same` in `brief-fill.ts`). A fill that only rewords what is there, waits or was dismissed is `nothing-new` and costs nothing
  (tester 2026-12-12 #4). A decision that restates the brief is left out too (`restates`): six in ten of its words, and at least six, in one
  thing the brief says, decided, waits on or dismissed, or no more than one word the brief does not have; the model is told never to restate, narrow or add detail to a
  decision. Every new decision comes in one fill, within the brief's room for 30, so refilling finds nothing (QA 2026-12-14 #48).
- It costs what reading a document costs (`answer_doc`, 5 credits). Finding nothing new (`nothing-new`) or an answer that cannot be read
  (`cannot-read`) costs nothing. With no model it is refused (`no-model`) before anything is spent. At most 20 an hour for a company.
- The button says how many finished pieces were made since the last fill, and the fold's line says when suggestions wait.
- A delivered Market job counts by its title only: the files the worker handed over are not read.

## On the project page

The brand name is not shown or edited in the brief on the project page, nor offered as a sharing switch there (call 2026-11-29, 16:40:
"this is your profile"). It is still stored, still proposed by a finished brand piece, still read by Pantara AI, and a save from that
page keeps it and whether it is shared.

## Instructions for Pantara AI (2026-12-12, client call 2026-12-07, 10:52)

The call asked for "shared prompts and files ... to preserve project context". The files are the project's documents (0080), which the
project's conversation already reads. The prompts are `venture_briefs.instructions` (0134, up to 2,000 characters): the owner's standing
directions for Pantara AI on this project, such as "Write in UK English" or "Never mention prices".

- Set by `projects.setInstructions`, their own act and their own form under "Edit brief", so that the model can never write the directions
  it follows: the act's tier is `never`, and `projects.editVentureBrief` leaves them as they are. An empty box clears them. Owners and
  managers of the project's company (`job.poster`), as for the brief. The event `project.instructions_set` shows in the project's Activity.
- Followed as instructions, unlike the brief's sections, which are data:
  - In every turn of a conversation about the project (`agent/loop.ts` `instructionsLine`), placed after Pantara's own rules and before
    the project's state. The member's words in the conversation win, and the rules above them still hold.
  - In every piece made for the project (`WorkRequest.instructions`, `work.ts` `brief()`), after the brief's record.
- The text is quoted between `"""` marks, and a `"""` inside it is changed, so the owner's text cannot end the block early.
- Private to the project's company. They are not one of the shareable sections, so an invited company, a job's holder, the Market and the
  brief's model text (`ventureBriefForModel`) never carry them. The owner sees them on the brief, marked "only your company sees these".

Tests: `projects/__tests__/project-instructions.test.ts` (4: set, read, kept by a brief edit and cleared; refusals and who never sees them; the
conversation's and the piece's prompt, and the tier; a real turn in the project's conversation and none in another project's).

## Who reads it (`projects/venture-queries.ts`, visibility in each WHERE)

- `ventureBriefOf(projectId, actor)`: the whole brief and the waiting proposals, the project's own company only.
- `briefForHolder(jobId, actor)`: the sections in `shared`, for the company in `jobs.holder_company_id` of a job in the project, while the
  job is accepted, delivered, disputed, confirmed or paid. An open, handed back, withdrawn or expired job shows nothing, and so does a
  company that is not the holder (the owner included: the owner reads it on the project page).
- `briefForMember(projectId, actor)`: the same shared sections, for a company the owner invited into the project (`project_members`), from the
  invitation on and while it is in the project (client call 2026-12-07). Read live, so an edit shows at once. A company that declined or left
  sees nothing. Decisions stay out unless the owner shares them.
- `ventureBriefForModel(projectId, companyId)`: the whole brief as text (`briefText`), for the model.

Where it lands:

| Place | How |
|---|---|
| Project page | `ui/VentureBrief.tsx` under the AI results, owner only: the brief, "Waiting for your yes" with Accept and Dismiss, and the form behind "Edit brief" (open only while the brief is empty), so the brief shows once (client call 2026-12-07, 36:34). An empty brief's "What it is" starts from the project's objective. |
| Project conversation | `projectContext` → `brief.ventureBrief`, read through `studio_project`. |
| Pantara AI pieces | `WorkRequest.venture`; `work.ts` `brief()` puts it inside `<record>` as data, after the names. |
| Project page, invited company | "About ‹project›" above the bricks (`SharedBrief`). |
| Job page | "About ‹project›" above What counts as done, for the holder only (`SharedBrief`). |

Nothing of it reaches the Market, search, the public record or another company.

## Not built yet

- Each brick gets the shared sections, not the parts chosen for that brick; choosing per brick (by the model) waits on how the first
  briefs are used.
- A fill that starts by itself when a piece finishes: the owner presses the button, since each read costs credits.
- Files on the brief itself (a brand kit upload); brand assets are the project's documents and Pantara AI's own pieces.
- Shared across the company's team: the brief is the company's, so every member who can open the project reads it; the Studio's memory
  and files are still per person (design/31 G4, G5).

Tests: `projects/__tests__/venture-brief.test.ts` (7: write and clear, outsider, propose then accept or dismiss, refusals, holder
visibility across states and companies and the shared choice, the model's text in the conversation and in a piece's prompt, the brand
piece's proposal once) and `brief-fill.test.ts` (the fill, its refusals and refunds, and who an invited company's view is for).
