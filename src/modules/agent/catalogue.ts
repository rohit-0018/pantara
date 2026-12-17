// The agent's tools (design/29 §The tool layer): the assistant's read tools, and acts, each with what it does in a line and the card a
// proposal draws. A tool's schema is its act's own zod input, so the model fills exactly what the form would; the company is the actor's,
// never chosen. Every call above read carries the member's words that asked for it, checked before anything runs or is proposed.
import { brandProjectsOf, aiSetupOf, aiRunOf } from "@/modules/seo/ai-queries";
import { latestChecksOf } from "@/modules/seo/queries";
import { businessCheck } from "@/modules/seo/acts/check";
import { makePaymentLink } from "@/modules/money/acts/links";
import { hadBusinessCheck } from "@/modules/seo/check-queries";
import { shareWork, unshareWork } from "@/modules/studio/acts/share";
import { z } from "zod";
import { sql } from "kysely";
import { zodToJsonSchema } from "zod-to-json-schema";
import { shortlistFor } from "@/modules/outcomes/queries";
import type { Act, Outcome } from "@/core/act";
import type { Actor } from "@/core/session";
import { fmt, toDecimalString, toMinor, CURRENCIES, takeRate, noFeeOnTop, TAKE_RATE_RULE } from "@/core/money";
import { breakEvenSays } from "@/core/breakeven";
import { propose, intentHeard, type Proposal } from "@/core/agent/proposals";
import { TOOLS as READS, type Tool as ReadTool, type ToolResult } from "@/modules/assistant/tools";
import { proposeVentureBrief } from "@/modules/projects/acts/venture-brief";
import { decompose, editRows, addBrick, tailorPlan, postPlan, deletePlan, fitBudget, setBy } from "@/modules/studio/acts/plan";
import { setEconomics } from "@/modules/studio/acts/startup";
import { START_LABEL, MONEY_KEYS, startUp, economicsOf, type StartKey } from "@/modules/studio/startup";
import { quoteAiWork, runAiWork, sizeAiChange, changeAiWork } from "@/modules/studio/acts/ai-work";
import { resultsOf } from "@/modules/studio/ai-queries";
import { fittingTemplates } from "@/modules/studio/template-queries";
import { aiRowOf } from "@/modules/studio/ai-work";
import { saveDraft, post as postJob, edit as editJob, withdraw as withdrawJob } from "@/modules/jobs/acts/post";
import { invite as inviteToJob } from "@/modules/jobs/acts/accept";
import { repriceJobs } from "@/modules/projects/acts/reprice";
import { create as createProject, fromPlan as projectFromPlan, fromPieces as projectFromPieces } from "@/modules/projects/acts/project";
import { documentsForModel } from "@/modules/projects/document-queries";
import { projectJobs, projectContext, insight, repricePlan } from "@/modules/projects/queries";
import { planById, postedJobs } from "@/modules/studio/queries";
import { planMoney, asPosted, paidInCredits, type CostReading } from "@/modules/studio/insights";
import { fieldHues } from "@/modules/studio/studio-queries";
import { doerOf } from "@/modules/studio/doer";
import { planCardsOf, boardFor, partsAfter } from "./cards";
import type { Part } from "@/core/agent/turns";
import { planCostChart, pricesChart } from "./charts";
import { NETWORK_READ, DRAFT_MESSAGE_READ, INVESTORS_READ } from "./network-tools";
import { planFromDeals } from "@/modules/studio/acts/deals";
import { makePiece, pieceOf } from "@/modules/studio/acts/piece";
import { post as postToWire } from "@/modules/feed/acts/feed";
import { editBlock, jobEditCard } from "./edit-card";
import { attachPlan, type JobCard, type ProposalChange } from "@/core/agent/turns";
import { db, tx } from "@/core/db/client";
import { guard } from "@/core/agent/guard";
import { logAiAction, undoOf } from "@/core/agent/ai-log";
import { log } from "@/core/log";
import { tierOf, isNever, type Tier } from "./tiers";
import { clip } from "@/core/text";
import type { BriefItem } from "@/core/ports/engine";
import { namesPiece } from "@/core/engine/cut";
import { budgetOf } from "@/modules/studio/board";
import { SKIP_ASK, RECOMMENDED, DONT_KNOW_SAID, DONT_KNOW } from "./ask";
import { briefOf, firstAsk, askedSince, QUESTION_CAP } from "./brief";
import { founderFacts, founderBrief, unasked, FACT_LABEL } from "./founder";
import { briefTurns, projectPlanIds, conversation, piecePlans, piecesHere, liveRunCard } from "./queries";
export { SKIP_ASK };

export type Card = { title: string; lines: string[]; changes?: ProposalChange[]; job?: JobCard; yes?: string; no?: string; /** a new logo's directions, picked on its card (G1b) */ versions?: { quoteId: string; n: number } };
export type ActTool = { name: string; act: Act<unknown, unknown>; tier: Tier; says: string; card: (input: Record<string, unknown>, actor: Actor) => Card | Promise<Card> };
export type Spec = { name: string; description: string; input_schema: Record<string, unknown> };

const money = (minor: unknown, cur: unknown) => { try { return fmt(BigInt(String(minor)), String(cur ?? "GBP")); } catch { return "no price"; } };
const list = (xs: unknown) => (Array.isArray(xs) ? xs : []).map((c) => typeof c === "string" ? c : (c as { text?: string })?.text ?? "").filter(Boolean);
const ownCurrency = (actor: Actor) => CURRENCIES.find((c) => c === actor.settings?.currency) ?? "GBP";
/** What a cut will rest on, said before the credits are spent: the budget it will use (QA 2026-11-14; the objective and open questions
 *  only repeated the chat, user 2026-11-26). The answers themselves are not echoed: the member's own message above shows them, and three repeats of the same
 *  thing was the client's complaint (call 2026-11-24, 46:53); every assumption is listed with the plan once it is made. */
const cutLines = (i: Record<string, unknown>, actor: Actor) => {
  return ["", typeof i.budget === "number" ? `Budget it will use: ${money(Math.round(i.budget * 100), typeof i.budgetCurrency === "string" ? i.budgetCurrency : ownCurrency(actor))}` : typeof i.__budgetOver === "number" ? `Budget: over ${money(Math.round(i.__budgetOver * 100), typeof i.__budgetOverCurrency === "string" ? i.__budgetOverCurrency : ownCurrency(actor)).replace(/\.00$/, "")}` : "Budget: not said", ...(typeof i.raise === "number" ? [`To raise: ${money(Math.round(i.raise * 100), ownCurrency(actor))}`] : []),
  ];
};

const AS_WRITTEN_PRICE = "Price as written, as the member says it: 250 is 250.00, never pence or cents.";
const LICENSED_LINE = "Work a licence governs goes in its licensed field, with settled prices or not: an FCA authorisation, registration or permission in Compliance (CM).";
/** A job's price the model writes as people do, in minor units for the act: £250 drawn as £2.50 was the model's own pence sum (QA 2026-12-14 #52). */
const PRICED_AS_WRITTEN = new Set(["jobs_post", "jobs_edit"]);
const FCA = String.raw`(?:fca|financial conduct authority)`, FCA_ASK = String.raw`(?:authori[sz]ation|registration|permissions?)`;
// the work is getting the licence, not work for a firm that holds one ("Bookkeeping for an FCA-regulated broker" stays Other work)
const LICENSED: [RegExp, string][] = [[new RegExp(String.raw`\b${FCA}\s+${FCA_ASK}\b|\b${FCA_ASK}\s+(?:from|with|by)\s+the\s+${FCA}\b|\b(?:apply|applying|application)\s+(?:to|with)\s+the\s+${FCA}\b|\b${FCA}\s+applications?\b|(?:^|\b(?:get|getting|become|becoming|be|being)\s+)(?:fca[- ](?:authori[sz]ed|registered)|(?:authori[sz]ed|registered)\s+(?:by|with)\s+the\s+${FCA})\b`, "im"), "CM"]];
/** A job filed under Other work whose words name its regulator goes to that licensed field, so the licence check holds (QA 2026-12-14 #52). */
export function licensedField(fieldId: unknown, words: string): unknown {
  return fieldId === "GN" ? LICENSED.find(([re]) => re.test(words))?.[1] ?? fieldId : fieldId;
}

function defineTool<I>(act: Act<I, unknown>, says: string, card: (input: Record<string, unknown>, actor: Actor) => Card | Promise<Card>): ActTool {
  const t = tierOf(act.actName);
  if (!t || isNever(t)) throw new Error(`${act.actName} is not a tool (tiers.ts)`);
  return { name: act.actName.replace(".", "_"), act: act as Act<unknown, unknown>, tier: t, says, card };
}

/** Grows module by module (design/29 phase 3); tiers.ts already says what each act may be. */
export const ACT_TOOLS: ActTool[] = [
  defineTool(decompose, "Cut an objective into priced jobs, in the order they have to happen, as a plan the member edits. Write the objective as the goal in their voice, a plain sentence such as \"Open a 30-seat café in Leeds with £40k of savings\", never about them (\"The member has…\") and with no notes about this conversation. When you already suggested a look, colours, a name or another choice in this conversation and the member did not turn it down, write it into the objective as you said it, so the plan does not assume a different one. Costs credits unless the company uses its own model key; never posts.",
    (i, actor) => ({ title: "Break this into jobs", lines: cutLines(i, actor), yes: "Break it down" })),
  defineTool(editRows, "Change a plan by sending only what changes: `set` changes rows by seq (any of price, currency, title, fieldId, criteria, scope, phase, dependsOn, weeks: the member's own time for the job, null for the Studio's guess), `add` adds rows (numbered on from the highest), `drop` takes rows out, `order` puts the rows in a new order first to last by seq (every row once, none before a row it waits on; numbers stay). Prices as the member says them: 100 is 100.00, null clears it. Pass the `at` studio_plan returned; after a save, use the `at` it returns. Posted rows are left as they are. The plan stays the company's own until posted.",
    (i) => ({ title: "Change the plan", lines: [`${(i.set as unknown[] | undefined)?.length ?? 0} changed, ${(i.add as unknown[] | undefined)?.length ?? 0} added, ${(i.drop as unknown[] | undefined)?.length ?? 0} taken out`] })),
  defineTool(addBrick, "Add one job (a brick) to this conversation's project map from the member's sentence: title in a few words, fieldId (the field the work belongs to), and only what they said of price, scope, done checks or what it waits on (seqs of the project's newest plan). It lands on the project's plan, or a new one when the project has none; no questions first and no new cut.",
    (i) => ({ title: `Add "${String(i.title ?? "")}" to the map`, lines: [] })),
  defineTool(proposeVentureBrief, "Propose a change to this project's venture brief (what it is, audience, positioning, brand_name, voice, or one decision made), when the member settles one of these in the conversation or a finished piece fixes it. The whole new text of that section, or one decision in a sentence; why in a few words. It changes nothing: the owner accepts or dismisses it on the project page. Never propose what the brief already says.",
    (i) => ({ title: "Propose a change to the brief", lines: [`${String(i.section ?? "")}: ${String(i.body ?? "").slice(0, 120)}`] })),
  defineTool(tailorPlan, "Answer a plan's questions (by question id), which drops or adds rows of the template it was cut from.",
    (i) => ({ title: "Tailor the plan", lines: Object.entries((i.answers as Record<string, string>) ?? {}).map(([k, v]) => `${k}: ${v}`) })),
  defineTool(planFromDeals, "Save deals the member listed as a plan of bricks: mode \"separate\" makes one brick per deal, each with the creator's fee as its price; \"one\" makes a single block. Ask the member which, and the fee per brick, first. Free; never posts.",
    (i) => ({ title: "Make the deals into bricks", lines: [`${(i.deals as unknown[] | undefined)?.length ?? 0} deals, ${i.mode === "one" ? "as one block" : "as separate bricks"}`] })),
  defineTool(makePiece, "Save one piece Pantara AI makes on its own (a brand identity, a logo, a name, a tagline, copy, a draft Google Business Profile (its category, description, services and hours, ready to paste in), a pitch outline, tokenomics, a research report, a website or landing page, a poster, flyer, banner, illustration, or a picture or photo-style image such as a hero image, a social post or a product render, made as a real image) as a one-row plan set to Pantara AI, without breaking the goal into jobs: title as a noun phrase, what (the deliverable in a few words), scope (what the member said it is for). Free; at once, and the one card that spends its credits follows by itself: never call studio_quoteAiWork for it.",
    (i) => ({ title: `Pantara AI makes "${String(i.title ?? "")}"`, lines: [] })),
  // a piece is shared only when the member asks in so many words (owner 2026-11-28: "only those public which the user explicitly tells you")
  defineTool(shareWork, "Make one finished piece Pantara AI made public at its own link that anyone can open. ONLY when the member explicitly asks to share or publish it publicly; never offer it otherwise. workId of the piece.",
    () => ({ title: "Share it publicly", lines: ["Anyone with the link can open it, signed in or not.", "Stop sharing any time: the link closes at once."] })),
  defineTool(unshareWork, "Stop sharing a piece: its public link stops opening. When the member asks to make it private or unshare it.",
    () => ({ title: "Make it private again", lines: ["The public link stops opening."] })),
  defineTool(postPlan, "Post a plan's rows to the market as one project; `seqs` posts only those rows. Companies can then apply.",
    (i) => ({ title: "Post the plan as a project", lines: [i.seqs ? `Rows ${(i.seqs as number[]).join(", ")}` : "Every row not yet posted", i.title ? `Called "${String(i.title)}"` : "", i.visibility === "members" ? "Seen by members only" : "On the public market"].filter(Boolean) })),
  defineTool(fitBudget, "Scale a plan's estimated prices so its work adds up to the member's stated budget; prices from settled work and the member's own stay. Free; only when the member asks to fit the budget.",
    () => ({ title: "Fit the estimates to your budget", lines: [] })),
  defineTool(setEconomics, "Keep the member's own start-up figures on a plan when they say one (Checklist 28): set holds plain amounts by key: price and unitCost (one item's price and what it costs to make), firstSales and settledSales (items a month at first and once settled), rampMonths, rent and otherMonthly (a month), deposit, stock; clear takes a figure away; item names what one sale is. The plan page then shows the cost to start, the profit on each item and the month it pays for itself. Free; at once. Only figures the member said, never your own.",
    (i) => ({ title: "Keep your start-up figures", lines: Object.entries((i.set ?? {}) as Record<string, string>).map(([k, v]) => `${START_LABEL[k as StartKey] ?? k}: ${v}`) })),
  // after a cut the Studio acts on the plan it made, Pantara AI's rows too (client call 2026-11-13)
  defineTool(setBy, "Switch one plan row between the market and Pantara AI: by \"ai\" or \"market\". Only a row studio_plan shows with pantaraAi mode \"full\"; a preview row needs no switch. Free; at once.",
    (i) => ({ title: `Job ${String(i.seq ?? "")}: ${i.by === "ai" ? "Pantara AI makes it" : "for the market"}`, lines: [] })),
  defineTool(quoteAiWork, "Have Pantara AI make one plan row itself: planId and seq of a row studio_plan shows with pantaraAi (mode \"full\" set by \"ai\", or a \"preview\" row: a clickable preview of a website or app for its developer). Its free check runs at once and the member sees one card that spends the credits (none on the company's own model key). For a new logo or brand mark pass `versions`, the number of directions the member picked (1 to 5; three when they leave it to you). Never for a row without pantaraAi: say why it goes to the market instead.",
    async (i, actor) => {
      const p = await planById(String(i.planId ?? ""), actor.companyId!);
      const r = p ? aiRowOf(p.rows, Number(i.seq)) : null;
      return { title: `Ask Pantara AI to make job ${String(i.seq ?? "")}`, lines: [r ? `${r.title}${r.ai?.mode === "preview" ? " (a clickable preview for the developer)" : ""}` : "", "Free check: what it hands over and its credits. Nothing is spent until you confirm the price."].filter(Boolean), yes: "Check it", no: "Not now" };
    }),
  // a result changed from the conversation, the project's too (client call 2026-11-24, 01:43:19: "reference it on the right, change it"):
  // priced free first, then a second card spends the credits (cards.ts changeCard)
  defineTool(sizeAiChange, "Ask Pantara AI to change one of its results: workId from ai_results and the change in the member's words (`ask`). The card prices it for free; a second card then spends the credits and makes the next version. Never for a result ai_results did not list.",
    (i) => ({ title: "Price this change, free", lines: [clip(String(i.ask ?? ""), 240), "You see what it costs before anything is spent."], yes: "Price it" })),
  // the first session makes something real for a business that already runs (Checklist 25): its check, free the first time
  defineTool(businessCheck, "Run a business check of the member's own business: its website (site: the address), its Google listing and reviews, and whether AI assistants name it, each problem with a Fix it. The company's first check is free on every plan; later ones are House's. Offer it when the member runs a business already and has not had one, or asks how their business looks online.",
    async (i, actor) => ({ title: "Check the business", lines: [String(i.site ?? ""), `The website, the Google listing and reviews, and what AI assistants say.${await hadBusinessCheck(actor.companyId!) ? "" : " This first check is free."}`], yes: "Run the check" })),
  // a new business takes money from its own customers (Checklist 25): a link on its own Stripe account, never through Pantara
  defineTool(makePaymentLink, "Make a payment link the member's customers pay through: title (what it is for), amount in minor units (4500 is 45.00) and currency (GBP, EUR or USD). The money goes to the company's own Stripe selling account, which it sets up once at /money/links; Pantara takes nothing. Refused with where to go when that account is not set up.",
    (i) => ({ title: `A payment link for "${String(i.title ?? "")}"`, lines: [money(i.amount, i.currency), "Your customers pay on Stripe; the money goes to your own Stripe account. Pantara takes nothing."], yes: "Make the link" })),
  defineTool(deletePlan, "Delete a plan that is not posted.", () => ({ title: "Delete the plan", lines: ["The plan and its rows go; nothing posted is touched. This cannot be undone."] })),
  defineTool(saveDraft, `Save a job as a draft (title, description, fieldId, criteria, price) the member finishes on the posting form. Never posts. ${AS_WRITTEN_PRICE}`,
    (i) => ({ title: "Save a job draft", lines: [String((i.body as Record<string, unknown>)?.title ?? "")] })),
  defineTool(postJob, `Post one job to the market. ${AS_WRITTEN_PRICE} At least one done criterion. ${LICENSED_LINE}`,
    (i) => ({ title: `Post "${String(i.title ?? "")}"`, lines: [`${money(i.price, i.currency)} · field ${String(i.fieldId ?? "")}`, ...list(i.criteria).map((c) => `Done when: ${c}`), i.visibility === "members" ? "Seen by members only" : "On the public market"] })),
  defineTool(editJob, "Change an open job the company posted, with nobody working on it. Read it first (my_jobs or job_status) to get its id as jobId, and send only the fields that change: title, description, fieldId, jobTypeCode (kind of work), price (as written: 250 is 250.00) with currency, deadline (a date, null clears), criteria (the whole list of done-when checks), paymentTerms, visibility (public, members or society) with societyId. The card shows each field before and after. Say nothing is changed until the member confirms.",
    async (i, actor) => ({ ...(await jobEditCard(i, actor)), yes: "Update the live job", no: "Keep as is" })),
  defineTool(repriceJobs, "Change the price of every job in this conversation's project by a whole percent (10 raises each by ten percent, -10 lowers each), rounded to the nearest minor unit with halves up. Only jobs nobody has picked up change; the rest are named and left as they are. One card for the whole batch.",
    async (i, actor) => {
      const plan = await repricePlan(actor.companyId!, String(i.projectId ?? ""), Number(i.percent));
      const go = plan.filter((r) => r.to !== null);
      return { title: go.length ? `Change ${go.length} job price${go.length === 1 ? "" : "s"}, ${Number(i.percent) > 0 ? "up" : "down"} ${Math.abs(Number(i.percent))}%` : "No job can change",
        lines: [...plan.map((r) => r.to !== null ? `${r.code} ${r.title.slice(0, 40)}: ${fmt(r.from, r.currency)} to ${fmt(r.to, r.currency)}` : `${r.code}: stays as it is, ${r.why}`), "Rounded to the smallest unit, halves up. A job somebody has picked up is never changed."] };
    }),
  // the Studio opens a project when asked in so many words (Kirill, 2026-12-01: "if i ask the studio to open a new project … sometimes it
  // cannot do it"): projects.create had its tier but was never a tool, so a project only came from posting a plan
  defineTool(createProject, "Open a new, empty project for the company: title (the goal in a few words) and objective (the goal in the member's words). For \"open / start / make a new project\" with no plan in this conversation; jobs and plans join it later from its own page and conversation. Leave existingBusiness false unless the member gave the type, monthly revenue, website and goal of their business.",
    (i) => ({ title: `Open the project "${String(i.title ?? "")}"`, lines: [i.objective ? clip(String(i.objective), 200) : "", "It opens empty: add jobs, plans and documents on its page."].filter(Boolean), yes: "Open the project" })),
  defineTool(projectFromPlan, "Open a project from a plan in this conversation (planId), without posting anything: its rows join the project as they are posted. For \"make this a project\" or \"open a project for this plan\".",
    () => ({ title: "Open a project for this plan", lines: ["Nothing is posted: the plan's jobs join the project when you post them."], yes: "Open the project" })),
  defineTool(projectFromPieces, "Put the pieces Pantara AI made in this conversation (a logo, a website, a picture) into one new project: title (the business or goal in a few words). planIds may be left out: the conversation's own pieces that are in no project yet are used. For \"make the logo and website one project\", \"put these in a project\".",
    (i) => ({ title: `Open the project "${String(i.title ?? "")}"`, lines: [`${(i.planIds as unknown[] | undefined)?.length ?? 0} piece${(i.planIds as unknown[] | undefined)?.length === 1 ? "" : "s"} from this conversation go${(i.planIds as unknown[] | undefined)?.length === 1 ? "es" : ""} in it, as ${(i.planIds as unknown[] | undefined)?.length === 1 ? "it is" : "they are"}.`], yes: "Open the project" })),
  defineTool(inviteToJob, "Invite one company to apply to an open job the company posted.", () => ({ title: "Invite a company to this job", lines: ["They are told and can apply."] })),
  // the Studio does everything in the ecosystem, posting on the Wire too (client call 2026-11-07): a card the member confirms, like a job
  defineTool(postToWire, "Post on the Wire, Pantara's public feed, as the company: body (up to the feed's limit, the member's words or a draft they approved), optional fieldId, optional topic (lowercase-with-dashes), optional jobId of the company's own open public job to offer it. Draft the words first and show them; posting is public.",
    (i) => ({ title: "Post this on the Wire", lines: [String(i.body ?? "").slice(0, 280), i.fieldId ? `Field ${String(i.fieldId)}` : "", "Public: anyone on the Wire reads it."].filter(Boolean), yes: "Post it" })),
  defineTool(withdrawJob, "Take an open job off the market, with the reason, which is recorded.", (i) => ({ title: "Take the job down", lines: [`Why: ${String(i.reason ?? "")}`, "Applications close. This cannot be undone."] })),
];

const pantaraAi = (rows: unknown, seq: number) => { const a = aiRowOf(rows, seq); return a?.ai ? { kind: a.ai.kind, what: a.ai.what, mode: a.ai.mode, by: a.ai.mode === "preview" ? "market" : a.by } : null; };
type Plan = NonNullable<Awaited<ReturnType<typeof planById>>>; type Row = Plan["rows"][number] & { hold?: string | null };
/** A row's money for studio_plan: paid in credits when Pantara AI makes it (a preview is posted with its market build, so it is market work);
 *  else its posted job's current price when that differs, an ended job said so, and the fee on top unless unpriced, a raise (its own flat
 *  fee) or a USDC job held in escrow (whose escrow takes its share from the worker). An unposted USDC row assumes the escrow and also
 *  says what it pays if posted to be paid outside Pantara. */
function rowMoney(p: Plan, r: Row, now: Row | undefined) {
  if (paidInCredits(p, r)) return { paidIn: "credits" };
  if (!now) return { job: "ended: withdrawn, expired or handed back, or not found" };
  // a raise is posted at its target (raise), not its empty price, so it never reads as repriced
  const moved = !!r.postedJobId && r.fieldId !== "CP" && (now.price !== r.price || now.currency !== r.currency);
  const feeable = !!now.price && now.fieldId !== "CP";
  return { ...(moved && now.price && { postedPrice: toDecimalString(now.price), postedCurrency: now.currency }),
    ...(feeable && !noFeeOnTop(now.currency, now.hold ?? undefined) && { fee: toDecimalString(takeRate(now.price!)) }),
    ...(feeable && !r.postedJobId && noFeeOnTop(now.currency) && { feeIfPaidOutside: toDecimalString(takeRate(now.price!)) }) };
}
/** A plan of this company's, as the canvas shows it, so the model changes what is there and not what it remembers. */
const PLAN_READ: ReadTool = {
  name: "studio_plan", description: "One of this company's plans by id: its state, `at`, its budget when one was given, what it rests on (`basis`: the member's answers and what each changed, what was assumed and how to change it, what was left out; an older plan has `why` and `assumed` instead), and rows (seq, title, fieldId, typeCode, price as written e.g. 1200.00, currency, priceFrom and priceSource: where the price came from, phase, criteria, scope, dependsOn, postedJobId, from: why the job is in the plan, pantaraAi: null when Pantara AI cannot make the row (it goes to the market), else what it makes, its mode (\"full\": it makes the row once by is \"ai\"; \"preview\": a clickable preview beside the market build) and by; fee: Pantara's fee on that job, paid on top of its price (none on a USDC job held in escrow, which an unposted USDC row assumes, with feeIfPaidOutside beside it; a raise pays its own flat fee); postedPrice and postedCurrency when the posted job's price changed since; job \"ended: …\" once withdrawn, expired or handed back, or not found; paidIn \"credits\" on a row Pantara AI makes: its price is only what the market would charge, never money the member pays), and money: the plan's money worked out by Pantara (all: every market job, posted ones at their current price, toPost: the jobs not yet posted, each per currency as work, fee, youPay and jobs; unpriced.all and unpriced.toPost; aiRows) and feeRule; each row's doer: who does it and why (say it as given); and startMoney: the cost to start (the jobs with fee, deposit, stock and the cash until it breaks even), the profit per item, the month after opening it pays for itself, each figure's by (founder, source, assumed), usualPayback (months a business like this usually takes, and its source) with againstUsual (sooner, within or later: when not within, say so and why, never quote the usual as if the plan matched it), and howSure (say it as given): say these, never figures of your own. Read it before studio_editRows and pass its `at`, to answer why a job is there or what was assumed, and for any sum with the plan's money (cost, fee, profit, break-even).",
  input_schema: { type: "object", properties: { planId: { type: "string" }, seqs: { type: "array", items: { type: "number" }, description: "Only these rows (to show a row or two as cards). Never edit a plan from a read narrowed this way." } }, required: ["planId"] },
  async run(i, actor) {
    const id = String(i.planId ?? "");
    const only = Array.isArray(i.seqs) ? new Set((i.seqs as unknown[]).map(Number)) : null;
    const p = /^[0-9a-f-]{36}$/.test(id) ? await planById(id, actor.companyId!) : null;
    if (!p) return { rows: 0, thin: true, sources: [], text: "No plan of yours by that id." };
    const posted = await postedJobs(p); const live = new Map(asPosted(p.rows, posted).map((r) => [r.seq, r])); const hues = await fieldHues();
    const rows = p.rows.filter((r) => !only || only.has(r.seq)).map((r) => ({ seq: r.seq, title: r.title, fieldId: r.fieldId, typeCode: r.typeCode ?? null, price: r.price === null ? null : toDecimalString(r.price), currency: r.currency, criteria: r.criteria, scope: r.scope ?? null, dependsOn: r.dependsOn, postedJobId: r.postedJobId ?? null, phase: r.phase ?? null, priceFrom: r.priceFrom ?? null, priceSource: r.priceSource ?? null, ...(r.from?.length && { from: r.from }), pantaraAi: pantaraAi(p.rows, r.seq),
      ...rowMoney(p, r, live.get(r.seq)), doer: (({ label, why }) => ({ label, why }))(doerOf(r, p.rows, { licence: hues[r.fieldId]?.licence })) })); // who does it and why, as the job card says it (Checklist 29)
    // the totals from the same rows and fee as the board, so the model never adds prices up itself (client chat 2026-12-07)
    const m = planMoney(p, posted); const dec = (c: CostReading[]) => c.map((x) => ({ currency: x.currency, work: toDecimalString(BigInt(x.jobs)), fee: toDecimalString(BigInt(x.fee)), youPay: toDecimalString(BigInt(x.pay)), jobs: x.n }));
    const money = { all: dec(m.all), toPost: dec(m.toPost), unpriced: m.unpriced, aiRows: m.aiRows, feeRule: TAKE_RATE_RULE };
    const bud = budgetOf({ ...p, budget_minor: p.budget_minor === null ? null : String(p.budget_minor) }, posted);
    // the start-up money the plan page shows, worked out in code (Checklist 28): never a cost to start or a payback of the model's own
    const s = startUp(m.all, economicsOf(p.economics), p.budget_currency ?? "GBP");
    const startMoney = { currency: s.currency, item: s.item, costToStart: toDecimalString(BigInt(s.total)), jobsWithFee: toDecimalString(BigInt(s.work)), deposit: toDecimalString(BigInt(s.deposit)), stock: toDecimalString(BigInt(s.stock)), cashUntilBreakEven: toDecimalString(BigInt(s.runway)), monthsLosingMoney: s.runwayMonths,
      profitPerItem: s.margin === null ? null : toDecimalString(BigInt(s.margin)), marginPct: s.marginPct, profitPerMonthSettled: s.settledProfit === null ? null : toDecimalString(BigInt(s.settledProfit)), paysForItselfInMonth: s.paybackMonth, never: s.never, notGiven: s.missing,
      usualPayback: s.usual ? { months: `${s.usual.low}-${s.usual.high}`, ...(s.usual.source ? { source: s.usual.source } : { by: "assumed" }) } : null, againstUsual: s.against ?? null, howSure: s.sure?.said ?? null,
      figures: Object.fromEntries(Object.entries(s.figures).map(([k, f]) => [k, { value: (MONEY_KEYS as readonly string[]).includes(k) ? toDecimalString(BigInt(f!.value)) : f!.value, by: f!.by, ...(f!.source && { source: f!.source }) }])) };
    // cards only for a row or two asked for, so a whole plan is not a wall of them
    const plan = only || rows.length <= 3 ? await planCardsOf(p, new Set(rows.map((r) => r.seq))) : undefined;
    return { rows: rows.length, thin: false, ...(plan?.length && { plan }), sources: [{ table: "studio_plans", id: p.id, label: p.objective.slice(0, 60), href: `/studio/${p.id}` }], text: JSON.stringify({ planId: p.id, state: p.state, at: new Date(p.updated_at).toISOString(), objective: p.objective, budget: bud ? { amount: toDecimalString(BigInt(bud.minor)), currency: bud.currency, ...(bud.apart ? { notCompared: `the work is priced in ${bud.apart}` } : { over: bud.over }) } : null, ...(p.basis ? { basis: p.basis } : { why: p.why ?? null, assumed: p.assumed ?? null }), rows, money, startMoney }) };
  },
};
const Board = z.object({ planId: z.string().uuid(), sections: z.array(z.enum(["summary", "phases", "unpriced", "bricks"])).min(1).max(4), seqs: z.array(z.coerce.number().int()).max(60).optional() });
/** The plan's own pieces drawn in the thread, from the same function as the canvas, so no figure is ever typed by the model. */
const BOARD_READ: ReadTool = {
  name: "show_board", description: "Show the member the plan's pieces as real UI in the conversation: sections 'summary' (jobs, cost, time), 'phases', 'unpriced' (what has no price), 'bricks' (the jobs; pass `seqs` for only some). Free. Use it whenever they ask to see the plan, jobs, bricks, totals, cost, time or what is unpriced; the figures come only from this.",
  input_schema: { type: "object", properties: { planId: { type: "string" }, sections: { type: "array", minItems: 1, maxItems: 4, items: { type: "string", enum: ["summary", "phases", "unpriced", "bricks"] } }, seqs: { type: "array", items: { type: "number" }, maxItems: 60 } }, required: ["planId", "sections"] },
  async run(i, actor) {
    const g = Board.safeParse(i);
    if (!g.success) return { rows: 0, thin: true, sources: [], text: "Not shown: send planId and sections from summary, phases, unpriced, bricks." };
    const p = await planById(g.data.planId, actor.companyId!);
    if (!p) return { rows: 0, thin: true, sources: [], text: "No plan of yours by that id." };
    const sections = [...new Set(g.data.sections)]; const only = g.data.seqs ? new Set(g.data.seqs) : null;
    const full = await boardFor(p);
    const board = { ...full, bricks: full.bricks.filter((b) => !only || only.has(b.seq)) };
    return { rows: board.bricks.length, thin: false, board: { sections, board }, sources: [{ table: "studio_plans", id: p.id, label: p.objective.slice(0, 60), href: `/studio/${p.id}` }],
      text: `Shown to the member: ${sections.join(", ")} of a ${board.total}-job plan. Say one short lead line. Do not write any price, total, field, dependency or count in text.` };
  },
};
const Chart = z.object({ chart: z.enum(["plan_cost", "prices"]), planId: z.string().uuid().optional(), seq: z.coerce.number().int().min(1).max(60).optional(), fields: z.array(z.string().max(8)).max(13).optional(), currency: z.enum(CURRENCIES).optional() });
/** A chart in the thread (design/29 §Charts): drawn from stored rows, free, read-only. */
const CHART_READ: ReadTool = {
  name: "show_chart", description: "Draw an interactive chart in the conversation. 'plan_cost' (needs planId): what each job of the plan pays, as bars. 'prices': what settled work paid per field over the last year (the middle half and the median); pass planId and seq to mark that job's price on its field, or `fields` (ids) to compare some fields. Free. Use it when they ask to see, chart, graph or compare costs or prices; the figures come only from this.",
  input_schema: { type: "object", properties: { chart: { type: "string", enum: ["plan_cost", "prices"] }, planId: { type: "string" }, seq: { type: "number" }, fields: { type: "array", items: { type: "string" }, maxItems: 13 }, currency: { type: "string", enum: [...CURRENCIES] } }, required: ["chart"] },
  async run(i, actor) {
    const g = Chart.safeParse(i);
    if (!g.success) return { rows: 0, thin: true, sources: [], text: "Not drawn: send chart as plan_cost or prices." };
    const p = g.data.planId ? await planById(g.data.planId, actor.companyId!) : null;
    if (g.data.planId && !p) return { rows: 0, thin: true, sources: [], text: "No plan of yours by that id." };
    const src = p ? [{ table: "studio_plans", id: p.id, label: p.objective.slice(0, 60), href: `/studio/${p.id}` }] : [];
    const quiet = "Say one short lead line. Do not write any price, range, total or count in text.";
    if (g.data.chart === "plan_cost") {
      if (!p) return { rows: 0, thin: true, sources: [], text: "Not drawn: plan_cost needs the planId." };
      const chart = planCostChart(p, await fieldHues());
      return { rows: chart.bars.length, thin: false, chart, sources: src, text: `Shown to the member: what each of ${chart.bars.length} jobs pays${chart.bars.some((b) => !b.value) ? ", some still unpriced" : ""}. ${quiet}` };
    }
    const row = p && g.data.seq ? p.rows.find((r) => r.seq === g.data.seq) : undefined;
    if (p && g.data.seq && !row) return { rows: 0, thin: true, sources: [], text: `The plan has no row ${g.data.seq}.` };
    const chart = await pricesChart(actor, { currency: g.data.currency ?? row?.currency ?? (CURRENCIES.find((c) => c === actor.settings?.currency) ?? "GBP"), fields: g.data.fields?.map((f) => f.toUpperCase()), row: row ? { fieldId: row.fieldId, price: row.price, label: `Job ${row.seq}` } : undefined });
    if (!chart) return { rows: 0, thin: true, sources: src, text: "Nothing has settled in those fields in that currency in the last year, so there is no range to draw. Say so plainly." };
    return { rows: chart.rows.length, thin: chart.rows.every((r) => !r.p50), chart, sources: src, text: `Shown to the member: settled prices in ${chart.rows.length} field${chart.rows.length === 1 ? "" : "s"}${chart.rows.some((r) => !r.p50) ? ", some too thin to show a range" : ""}. ${quiet}` };
  },
};
/** The project this conversation is about, with its jobs. */
/** Pantara AI's results in this conversation's plans, or the project's in a project's conversation (client call 2026-11-24). */
const RESULTS_READ: ReadTool = {
  name: "ai_results", description: "Pantara AI's results here: in a project's conversation every plan of the project, otherwise this conversation's plans. Each result's workId, planId, the plan row (seq), kind, title, state and version. Read it before changing a result the member names.",
  input_schema: { type: "object", properties: {} },
  async run(i, actor) {
    const ids = Array.isArray(i.__planIds) ? (i.__planIds as string[]) : [];
    const rows = await resultsOf(ids, actor.companyId!);
    if (!rows.length) return { rows: 0, thin: true, sources: [], text: "Pantara AI has made nothing here yet." };
    return { rows: rows.length, thin: false, sources: rows.slice(0, 8).map((r) => ({ table: "studio_ai_works", id: r.workId, label: r.title.slice(0, 60), href: r.href })), text: JSON.stringify({ results: rows.map(({ href: _h, ...r }) => r) }) };
  },
};

/** One piece made here, opened beside the conversation for the member (owner 2026-12-05: "I can't open a sidebar from here"). */
const SHOW_READ: ReadTool = {
  name: "show_piece", description: "Open one piece Pantara AI made here (a logo, a website, a document) in the panel beside the conversation, for the member to see it. Free. workId from ai_results. Call it whenever the member asks to see, open, show or view a piece.",
  input_schema: { type: "object", properties: { workId: { type: "string" } }, required: ["workId"] },
  async run(i, actor) {
    const ids = Array.isArray(i.__planIds) ? (i.__planIds as string[]) : [];
    const hit = (await resultsOf(ids, actor.companyId!)).find((r) => r.workId === String(i.workId ?? ""));
    if (!hit) return { rows: 0, thin: true, sources: [], text: "Not opened: no piece made here has that workId. Call ai_results and pass one of its workIds." };
    return { rows: 1, thin: false, sources: [{ table: "studio_ai_works", id: hit.workId, label: hit.title.slice(0, 60), href: hit.href }], text: `Opened beside the conversation: "${hit.title}". Say so in one short line.` };
  },
};

/** Pantara AI's shortlist (Checklist Part 5 item 72): the companies that did this kind of work best here, from the outcomes library. */
const SHORTLIST_READ: ReadTool = {
  name: "shortlist", description: "The companies that did a kind of work best on Pantara, from finished jobs: how many they finished, the share of checks passed, how often on time and the result measured after. Free. `field` is the field id (e.g. FE), `type` a job type code if known.",
  input_schema: { type: "object", properties: { field: { type: "string", maxLength: 8 }, type: { type: "string", maxLength: 40 }, currency: { type: "string", maxLength: 4 } }, required: ["field"] },
  async run(i, actor) {
    const list = await shortlistFor(String(i.field ?? "").toUpperCase().slice(0, 8), i.type ? String(i.type).slice(0, 40) : null, String(i.currency ?? actor.settings?.currency ?? "GBP").toUpperCase().slice(0, 4), actor);
    if (!list.length) return { rows: 0, thin: true, sources: [], text: "Too few finished jobs of this kind to rank anyone yet. Post it to the Market and let companies ask to take it." };
    return { rows: list.length, thin: false, sources: list.map((c) => ({ table: "companies", id: c.companyId, label: c.name.slice(0, 60), href: `/record/${c.handle}` })), text: JSON.stringify({ shortlist: list.map((c) => ({ name: c.name, handle: c.handle, why: c.why })) }) };
  },
};

const TEMPLATE_READ: ReadTool = {
  name: "find_template", description: "The written-up templates that fit a new objective (each label, title, how many jobs and its own questions): a template already carries the research and is cut the same every time. Free. `about` is the member's objective in their words.",
  input_schema: { type: "object", properties: { about: { type: "string", maxLength: 400 } }, required: ["about"] },
  async run(i, actor) {
    const hits = await fittingTemplates(String(i.about ?? "").slice(0, 400), actor.companyId!);
    if (!hits.length) return { rows: 0, thin: true, sources: [], text: "No template fits: ask the questions as for any new objective." };
    return { rows: hits.length, thin: false, sources: [], text: JSON.stringify({ templates: hits }) };
  },
};

/** A template offered in the conversation (design/32): the member sees it as a card that opens its own researched questions, the same panel
 *  as the Templates window, or builds from scratch. Only a template find_template would give this company. */
const OFFER_TEMPLATE: ReadTool = {
  name: "offer_template", description: "Offer the member one template find_template returned, by its label: drawn as a card under your words with two choices, answering the template's own questions (which opens it as a project) or building their own from scratch. Free. Then stop.",
  input_schema: { type: "object", properties: { label: { type: "string", maxLength: 80 }, about: { type: "string", maxLength: 400, description: "The member's objective in their words, as given to find_template." } }, required: ["label", "about"] },
  async run(i, actor) {
    const label = String(i.label ?? "");
    const hit = (await fittingTemplates(String(i.about ?? "").slice(0, 400), actor.companyId!)).find((t) => t.label === label);
    if (!hit) return { rows: 0, thin: true, sources: [], text: "Not offered: that template is not one find_template gave for this objective. Offer one it returned, or carry on as for any new objective." };
    return { rows: 1, thin: false, sources: [], template: hit, text: `Shown to the member as a card under your words: the template "${hit.title}" (${hit.jobs} jobs, its research done), opened through its own questions, or build their own from scratch. Say in one short line why it fits, ask nothing else, and stop.` };
  },
};

const PROJECT_READ: ReadTool = {
  name: "studio_project", description: "This conversation's project: its jobs (code, title, state, whether somebody has picked it up, price as written e.g. 500.00, currency, deadline), what they add up to, its brief, every plan cut for it (all of them, not only the latest; rows not yet posted are in the plans), and the facts read from the documents the company attached to it.",
  input_schema: { type: "object", properties: {} },
  async run(i, actor) {
    const [rows, documents, context] = await Promise.all([projectJobs(actor.companyId!, String(i.projectId ?? "")), documentsForModel(actor.companyId!, String(i.projectId ?? "")), projectContext(actor.companyId!, String(i.projectId ?? ""))]);
    const whole = context ? { brief: context.brief, plans: context.plans.map((pl) => ({ ...pl, rows: pl.rows.map((r) => ({ ...r, price: r.price ? toDecimalString(r.price) : null })) })) } : {}; // as written, as jobs_edit takes it (QA 2026-12-14 #52)
    const more = documents.length > 0 || !!context?.plans.length || !!context?.brief.objective;
    const docs = more ? { ...whole, documents: documents.map((d) => (d.read ? { name: d.name, facts: d.facts } : { name: d.name, notRead: true })) } : {};
    if (!rows.length) return { rows: 0, thin: !more, sources: [], text: more ? JSON.stringify({ jobs: [], note: "This project has no jobs yet. Its brief, plans and documents are below: use them, and name the document a fact comes from.", ...docs }) : "This project has no jobs yet." };
    const f = rows[0]!; const n = insight(rows);
    return { rows: rows.length, thin: false, sources: [{ table: "projects", id: f.project_id, label: f.project_title, href: `/projects/${f.project_code}` }],
      text: JSON.stringify({ project: { code: f.project_code, title: f.project_title }, open: n.open, inProgress: n.working, nearestDue: n.due, stillToPay: n.worth.map(([c, v]) => fmt(v, c)),
        jobs: rows.map((r) => ({ code: r.code, title: r.title, state: r.state, pickedUp: !!r.holder_company_id, price: toDecimalString(r.price), currency: r.currency, deadline: r.deadline })), ...docs }) };
  },
};
const Ask = z.object({ questions: z.array(z.object({ q: z.string(), options: z.array(z.string()), multi: z.boolean().optional(), recommended: z.number().int().optional() })) });
export const ASK_LIMITS = { questions: QUESTION_CAP, options: 6, question: 200, option: 80 } as const;
const atWord = (s: string, n: number) => { if (s.length <= n) return s; const c = s.slice(0, n + 1); const i = c.lastIndexOf(" "); return (i > 0 ? c.slice(0, i) : s.slice(0, n)).trimEnd(); };
/** A round as the screen draws it, and what of the model's call was shortened or left out, which the model is told (QA 2026-11-14). */
function asking(input: Record<string, unknown>): { questions: { q: string; options: string[]; multi?: boolean }[]; dropped: string[] } {
  const p = Ask.safeParse(input);
  if (!p.success) return { questions: [], dropped: [] };
  const dropped: string[] = [];
  const all = p.data.questions.map((x) => {
    const q = atWord(x.q.trim(), ASK_LIMITS.question); const own = [...new Set(x.options.map((o) => atWord(o.trim(), ASK_LIMITS.option)).filter(Boolean))];
    if (x.q.trim().length > ASK_LIMITS.question || x.options.some((o) => o.trim().length > ASK_LIMITS.option)) dropped.push(`"${clip(q, 60)}": text over the limit was shortened at a word`);
    if (own.length > ASK_LIMITS.options) dropped.push(`"${clip(q, 60)}": options after the first ${ASK_LIMITS.options} were not shown`);
    // the option the model recommends goes first, marked, as Claude and ChatGPT suggest an answer (client call 2026-11-24, 51:55)
    const rec = typeof x.recommended === "number" && x.recommended >= 0 && x.recommended < Math.min(own.length, ASK_LIMITS.options) ? own[x.recommended]! : null;
    const shown = own.slice(0, ASK_LIMITS.options);
    return { q, options: rec ? [`${rec}${RECOMMENDED}`, ...shown.filter((o) => o !== rec)] : shown, ...(x.multi && { multi: true }) };
  });
  const usable = all.filter((x) => x.q && x.options.length >= 2);
  if (usable.length < all.length) dropped.push("a question with fewer than 2 options was not asked");
  if (usable.length > ASK_LIMITS.questions) dropped.push(`questions after the first ${ASK_LIMITS.questions} were not asked`);
  return { questions: usable.slice(0, ASK_LIMITS.questions), dropped };
}
/** The questions as the screen draws them: 1-4, each of 2-6 options, cut to length at a word; none when nothing usable is left. */
export const askOf = (input: Record<string, unknown>) => asking(input).questions;
const BUDGET_ASKED = /\b(budget|spend|afford|paid for)\b/i;
const PIECE_OR_PLAN = /\bnow\b[^?]*\bor\b[^?]*\bplan\b/i;
const SAID_MONEY = /[£$€₹]\s?\d|\d[\d,.]*\s?(?:k|m|gbp|usd|eur|inr|lakh|crore)\b/i;
/** The budget the member picked or typed in answer to a budget question: "Up to £25,000" is 25,000; "Over £100,000" is a floor, never a cap. */
const SIGN: Record<string, string> = { "£": "GBP", "€": "EUR", "$": "USD", "₹": "INR" };
const UNIT = (u: string) => (/^k$/i.test(u) ? 1000 : /^m$/i.test(u) ? 1_000_000 : /^la/i.test(u) ? 100_000 : /^cr/i.test(u) ? 10_000_000 : 1);
const CURRENCY_WORD: [RegExp, string][] = [[/\busdc\b/i, "USDC"], [/\b(inr|rs\.?|rupees?)(?=\W|$)/i, "INR"], [/\b(usd|dollars?)\b/i, "USD"], [/\b(eur|euros?)\b/i, "EUR"], [/\b(gbp|pounds?|sterling)\b/i, "GBP"]];
export function budgetAnswer(brief: BriefItem[]): { amount: number; over: boolean; currency?: string } | null {
  const said = [...brief].reverse().filter((x) => x.state === "answered");
  const b = said.find((x) => /\bbudget\b/i.test(x.q)) ?? said.find((x) => BUDGET_ASKED.test(x.q)); // "what is your budget" over "what will you spend on ads" (ship-gate 2026-11-16)
  if (!b) return null;
  // the largest figure: a range is held to its top, a date or a month count beside the sum never wins (live check 2026-11-25);
  // a figure with a currency sign or k/m wins over a bare one, and a bare year is never a budget ("£500 by 2026", review of #38)
  const figures = [...b.a.matchAll(/([£$€₹]?)\s?(\d[\d,]*(?:\.\d+)?)\s?(k|m|lakhs?|lacs?|crores?|cr)?\b/gi)].map((m) => ({
    n: Number(m[2]!.replace(/,/g, "")) * UNIT(m[3] ?? ""), sign: m[1] ?? "", indian: /^(la|cr)/i.test(m[3] ?? ""),
    marked: !!m[1] || !!m[3], year: !m[1] && !m[3] && /^(19|20)\d\d$/.test(m[2]!) }));
  const pool = figures.some((f) => f.marked) ? figures.filter((f) => f.marked) : figures.some((f) => !f.year) ? figures.filter((f) => !f.year) : figures; // "2000" alone is still a figure
  const amount = Math.max(0, ...pool.map((f) => f.n)); const top = pool.find((f) => f.n === amount);
  // the currency it was said in, kept as said: ₹8 lakh is never £800,000 (QA 2026-12-12 #49)
  const currency = (top?.sign && SIGN[top.sign]) || CURRENCY_WORD.find(([re]) => re.test(b.a))?.[1] || (top?.indian ? "INR" : undefined);
  return amount > 0 ? { amount, over: /\b(over|above|more than|at least)\b|\+/i.test(b.a), ...(currency && { currency }) } : null;
}
/** A tool outside a project's conversation: said to the model, never shown to the member, who already has its answer in words (user 2026-11-26). */
export const OUTSIDE_PROJECT = "This conversation is about one project; that is outside it. Start a new conversation for that.";
const UNSURE = /\b(not sure|unsure|no idea|don'?t know|haven'?t decided|undecided|whatever is usual|confused)\b/i;
/** A first round about a thin or unsure brief offers research first, as the server's own question: the model skipped it (live check 2026-11-26, call 01:17:01). */
async function planOfWork(id: string, actor: Actor): Promise<string | null> {
  if (!actor.companyId || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  return (await db().selectFrom("studio_ai_works").select("plan_id").where("id", "=", id).where("company_id", "=", actor.companyId).executeTakeFirst())?.plan_id ?? null;
}

export const TWIN = " is already in this conversation with its card; do not make it again or mention it.";
const words = (t: string) => new Set(t.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);
const ANOTHER = /\b(another|second|new|more|again|different|version|alternative|redo|change)\b/i;
/** A piece of the same kind and name this conversation already has, unless the member asked for another (live check 2026-11-26: answering a plan's questions made the logo twice). */
export async function samePiece(title: string, threadId: string, actor: Actor, said: string): Promise<{ title: string; planId: string } | null> {
  const kind = pieceOf(title)?.kind;
  if (!kind || ANOTHER.test(said)) return null;
  const mine = words(title);
  for (const had of await piecesHere(threadId, actor)) {
    if (pieceOf(had.objective)?.kind !== kind) continue;
    const theirs = words(had.objective); const shared = [...mine].filter((w) => theirs.has(w)).length;
    if (shared >= Math.min(mine.size, theirs.size) * 0.6) return { title: had.objective, planId: had.id };
  }
  return null;
}

export function withResearch(questions: unknown, turns: { role: string; parts: unknown }[], memberSaid: string[]): unknown {
  if (!Array.isArray(questions) || questions.length >= ASK_LIMITS.questions || !askOf({ questions }).length) return questions;
  if (questions.length === 1 && PIECE_OR_PLAN.test(String((questions[0] as { q?: unknown })?.q ?? ""))) return questions;
  if (turns.some((t) => t.role !== "member" && Array.isArray(t.parts) && (t.parts as { type?: string }[]).some((p) => p?.type === "ask"))) return questions; // the first round only
  if (questions.some((x) => /\bresearch\b/i.test(String((x as { q?: unknown })?.q ?? "")))) return questions;
  const first = memberSaid[0] ?? "";
  if (namesPiece(first)) return questions; // one piece (a website, a logo) is made, not cut: research before a cut is not its question
  if (!UNSURE.test(memberSaid.join(" ")) && first.split(/\s+/).filter(Boolean).length >= 10) return questions;
  return [...questions, { q: "Want me to research this first?", options: ["Research first (recommended)", "Plan from what is usual"], multi: false }];
}
export const CONTACT_ASK = "Which email and phone should visitors use to reach you?";
/** A website's first round asks for the business's email and phone unless the member gave one: a real site never shows a made-up
 *  address (owner 2026-12-03). The answer is typed in the card's own box, or left for later. */
export function withContact(questions: unknown, turns: { role: string; parts: unknown }[], memberSaid: string[]): unknown {
  if (!Array.isArray(questions) || questions.length >= ASK_LIMITS.questions || !askOf({ questions }).length) return questions;
  if (!/\b(web ?sites?|web ?pages?|landing pages?|home ?pages?)\b/i.test(memberSaid.join(" ")) || /@[\w-]+\.|\+?\d[\d\s-]{8,}/.test(memberSaid.join(" "))) return questions;
  if (turns.some((t) => t.role !== "member" && Array.isArray(t.parts) && (t.parts as { type?: string; questions?: { q?: unknown }[] }[]).some((p) => p?.type === "ask" && p.questions?.some((x) => /\b(e-?mail|phone|contact)\b/i.test(String(x?.q ?? "")))))) return questions;
  if (questions.some((x) => /\b(e-?mail|phone|contact)\b/i.test(String((x as { q?: unknown })?.q ?? "")))) return questions;
  return [...questions, { q: CONTACT_ASK, options: ["I will type them in the box below", "Add them later"], multi: false }];
}
/** A first round with no budget question gets the server's own, unless the member named a figure (QA 2026-11-14). */
function withBudget(questions: unknown, turns: { role: string; body: string; parts: unknown }[], ctx: TurnContext): unknown {
  if (!Array.isArray(questions) || questions.length >= ASK_LIMITS.questions || !askOf({ questions }).length) return questions; // only beside a real question
  if (questions.length === 1 && PIECE_OR_PLAN.test(String((questions[0] as { q?: unknown })?.q ?? ""))) return questions; // the piece-or-plan question is asked alone (PIECE_LINE, live check 2026-11-25)
  if (namesPiece(ctx.memberSaid[0] ?? "")) return questions; // one piece Pantara AI makes is priced in credits on its card, never budgeted (owner 2026-11-28: "Up to £100,000" for a website)
  const asked = turns.some((t) => t.role !== "member" && Array.isArray(t.parts) && (t.parts as { type?: string; questions?: { q?: unknown }[] }[]).some((p) => p?.type === "ask" && p.questions?.some((x) => BUDGET_ASKED.test(String(x?.q ?? "")))));
  if (asked || ctx.memberSaid.some((m) => SAID_MONEY.test(m)) || questions.some((x) => BUDGET_ASKED.test(String((x as { q?: unknown })?.q ?? "")))) return questions;
  const cur = ownCurrency(ctx.actor); const band = (n: number) => money(n * 100, cur).replace(/\.00$/, "");
  // six bands, small to large: four stopped at £100,000 with nothing between £25,000 and it (client call 2026-11-24, 44:58)
  return [...questions, { q: "What is your budget for this?", options: [`Up to ${band(5000)}`, `Up to ${band(25000)}`, `Up to ${band(50000)}`, `Up to ${band(100000)}`, `Up to ${band(250000)}`, `Over ${band(250000)}`], multi: false }];
}

const ASK_READ: ReadTool = {
  name: "ask_member", description: "For work the member wants built or done, ask the questions whose answers change the jobs (the fewest that do: no more than 5 for one goal, every round together; assume what is usual for the rest), each with 2-6 options written for this goal that they click (multi on every question: true when its options can be combined (features, platforms, modes), false for either-or choices; question up to 200 characters, option up to 80). Free. They are shown below your words with a skip choice, never above: if you mention them, say “pick from the choices”. Stop after calling it and wait for the answer.",
  input_schema: { type: "object", properties: { questions: { type: "array", minItems: 1, maxItems: ASK_LIMITS.questions, items: { type: "object", properties: { q: { type: "string", maxLength: ASK_LIMITS.question }, options: { type: "array", minItems: 2, maxItems: ASK_LIMITS.options, items: { type: "string", maxLength: ASK_LIMITS.option } }, multi: { type: "boolean" }, recommended: { type: "integer", description: "The 0-based index of the option you recommend for this member from what they have said and what is usual; -1 when no option is clearly better. Never \"I don't know\"." } }, required: ["q", "options", "multi"] } } }, required: ["questions"] },
  async run(i) { const a = asking(i); return { rows: 0, thin: !a.questions.length, sources: [], asked: a.questions, text: a.questions.length ? `The questions are shown to the member. Stop and wait for their answer; do not cut yet.${a.dropped.length ? ` Not as you sent them: ${a.dropped.join("; ")}.` : ""}` : "Not asked: send 1 to 4 questions, each with 2 to 6 options." }; },
};
const Replies = z.object({ replies: z.array(z.string()), planId: z.string().optional(), seq: z.coerce.number().int().optional() });
const MONEY = /[£$€]|\d[\d,]{2,}|\d+[.,]\d{2}\b/; // a figure only the server's chip may carry
const PRICED = /\b(?:jobs?|rows?|bricks?|steps?|prices?|pays?|set|reprice)\b/i; // a job's price is the server's; a member's own figure (a rent ceiling) is theirs to pick (user 2026-11-26)
const cleanReplies = (input: Record<string, unknown>) => { const p = Replies.safeParse(input); return p.success ? [...new Set(p.data.replies.map((r) => r.trim().slice(0, 80)).filter((r) => r && !(MONEY.test(r) && (p.data.planId || PRICED.test(r)))))].slice(0, 4) : []; };
/** Likely answers the member can pick to fill the box: 2-4 of up to 80 characters, none with a price in them; none when fewer than two are usable. */
export function repliesOf(input: Record<string, unknown>): string[] {
  const out = cleanReplies(input);
  return out.length >= 2 ? out : [];
}
/** The price chip for a plan row, from the plan's own estimate; null when the row is thin, unknown, or a posted job somebody holds. */
async function priceChip(planId: string, seq: number, actor: Actor): Promise<string | null> {
  const p = /^[0-9a-f-]{36}$/.test(planId) ? await planById(planId, actor.companyId!, actor) : null;
  const r = p?.rows.find((x) => x.seq === seq);
  const e = p?.estimate.priced?.[seq];
  if (!p || !r || !e || e.thin || !e.p50) return null;
  if (r.postedJobId && (await editBlock(r.postedJobId, actor))) return null;
  return `Set job ${seq} to ${fmt(BigInt(e.p50), r.currency)} (what settled ${(await fieldHues())[r.fieldId]?.name ?? "this field's"} work pays)`;
}
/** What the screen draws for suggest_replies: the model's words, and for a plan row's price the server's own figure. */
export async function replyChips(input: Record<string, unknown>, actor: Actor): Promise<string[]> {
  const said = cleanReplies(input); const p = Replies.safeParse(input);
  const chip = p.success && p.data.planId && p.data.seq !== undefined ? await priceChip(p.data.planId, p.data.seq, actor) : null;
  return chip ? [chip, ...said].slice(0, 4) : said.length >= 2 ? said : [];
}
const REPLIES_READ: ReadTool = {
  name: "suggest_replies", description: "When you ask the member for a missing value, give the question and 2-4 likely answers written as they would send them (up to 80 characters each); they are drawn as the same choice panel as ask_member, with a box to type their own. Free. For a plan row's price pass planId and seq: the server adds the real figure; write no job prices yourself, any reply with one is dropped.",
  input_schema: { type: "object", properties: { question: { type: "string", maxLength: 200 }, replies: { type: "array", minItems: 2, maxItems: 4, items: { type: "string", maxLength: 80 } }, planId: { type: "string" }, seq: { type: "number" } }, required: ["question", "replies"] },
  async run(i) { const n = repliesOf(i).length; return { rows: 0, thin: !n, sources: [], text: n ? "The choices are shown beside your question. Do not repeat them in text." : "Not shown: send 2 to 4 answers." }; },
};
/** What AI engines say about the member's brands (GEO G5): the latest run of each brand project, every figure with its count, and what to do
 *  about it, read from the evidence (seo/ai-queries). The Studio answers "how visible am I in AI?" from this, never from guesses. */
const AI_VIS_READ: ReadTool = {
  name: "ai_visibility",
  description: "What AI engines answer about the member's brands when asked their customers' questions (each model's API with web search, via Pantara's AI answers): the latest run of each brand, each figure as a count of answers, the sites cited, and the opportunities found, with the page's link. Read it when the member asks how visible, named, recommended or cited they are in AI answers or AI search. Free.",
  input_schema: { type: "object", properties: {} },
  async run(_i, actor) {
    const { all } = await brandProjectsOf(actor.companyId!);
    if (!all.length) return { rows: 0, thin: true, sources: [{ table: "ai_vis_projects", id: "setup", label: "AI answers", href: "/seo/ai" }], text: "No brand is tracked in AI answers yet: name the business and a few customer questions at /seo/ai, then ask the engines." };
    const lines: string[] = []; const sources = [];
    for (const p of all.slice(0, 5)) {
      const s = await aiSetupOf(actor.companyId!, p.id);
      const last = s.runs.find((r) => r.state === "done" || r.state === "partial");
      if (!last) { lines.push(`${p.name}: no finished run yet.`); continue; }
      const v = (await aiRunOf(last.id, actor.companyId!))!;
      const fig = (k: string) => { const m = v.metrics.headline.find((x) => x.key === k); return m && (m.type === "measured" || m.type === "derived") ? `${m.label} ${m.num}/${m.den}${m.type === "derived" ? " (classifier)" : ""}` : null; };
      lines.push(`${p.name}, run of ${new Date(last.created_at).toISOString().slice(0, 10)}: ${["visibility", "recommendation", "own_citation", "captured", "share_of_voice"].map(fig).filter(Boolean).join("; ")}.`);
      if (v.sources.top.length) lines.push(`  Most cited sites: ${v.sources.top.slice(0, 5).map((t) => `${t.domain} (${t.n})`).join(", ")}.`);
      for (const o of v.opportunities.slice(0, 3)) lines.push(`  To do: ${o.title}. ${o.why}`);
      sources.push({ table: "ai_vis_runs", id: last.id, label: `AI answers: ${p.name}`, href: `/seo/ai?run=${last.id}` });
    }
    return { rows: lines.length, thin: false, sources, text: `${lines.join("\n")}\nSay each figure with its count of answers; these are model APIs with web search, not the consumer apps.` };
  },
};
/** A different business asked for in a project's conversation (call 2026-12-07): the chat draws a button that starts it as its own project. */
const NEW_PROJECT_READ: ReadTool = {
  name: "offer_new_project",
  description: "In a project's conversation, when the member asks for a different business or goal that this project's venture brief does not cover: shows a button that starts it as a new project with their words. Read only; nothing is planned or made here.",
  input_schema: { type: "object", properties: { ask: { type: "string", description: "The member's own words that asked for it, quoted exactly." } }, required: ["ask"] },
  async run() { return { rows: 0, thin: false, sources: [], text: "A button to start it as a new project is shown with your answer. Say once, in one line, that it belongs in its own project, without saying where the button is and without repeating what you already wrote; do not plan or make it here." }; },
};
/** The member's stored SEO checks (visibility_scans), the same figures as /seo: each site's latest score, what fails with its fix and the jobs
 *  it proposed. Read every time it is asked, never re-judged from memory, so the answer is the same after the conversation's context resets
 *  (client call 2026-11-24, 01:04:02: "it resets of context. It needs to give me accurate, consistent answers"). */
const SEO_READ: ReadTool = {
  name: "seo_checks",
  description: "The member's SEO checks of their own sites, as stored by Pantara (the same as the SEO & GEO page): each site's latest score out of 100, the checks that fail with the fix for each, and the jobs the check proposed, with the date and a link. Read it whenever the member asks about their site's SEO, score or fixes, and say the figures exactly as given, never from an earlier answer. Free.",
  input_schema: { type: "object", properties: {} },
  async run(_i, actor) {
    const scans = await latestChecksOf(actor.companyId!, 3);
    if (!scans.length) return { rows: 0, thin: true, sources: [{ table: "visibility_scans", id: "none", label: "SEO & GEO", href: "/seo" }], text: "No SEO check has finished yet: offer the business check (seo_businessCheck), the first one free, or the member can run one at /seo/check." };
    const lines: string[] = []; const sources = [];
    const more = (n: number, shown: number, what: string) => (n > shown ? [`  …and ${n - shown} more ${what} at /seo.`] : []);
    for (const x of scans) {
      const f = x.findings; const checks = f.findings.filter((c) => !c.note); const failing = checks.filter((c) => !c.ok);
      lines.push(`${x.site}, checked ${new Date(x.created_at).toISOString().slice(0, 10)} (UTC): score ${f.score}/100; ${failing.length} of ${checks.length} checks fail.`);
      for (const c of failing.slice(0, 8)) lines.push(`  Fails: ${c.says}${c.fix ? ` Fix: ${c.fix}` : ""}`);
      lines.push(...more(failing.length, 8, "failing checks"));
      if (x.proposed.length) lines.push(`  Jobs proposed: ${x.proposed.slice(0, 5).map((j) => j.title).join("; ")}.`, ...more(x.proposed.length, 5, "proposed jobs"));
      sources.push({ table: "visibility_scans", id: x.id, label: `SEO check: ${x.site}`, href: "/seo" });
    }
    return { rows: scans.length, thin: false, sources, text: `${lines.join("\n")}\nSay each figure as given here; a new check is run at /seo.` };
  },
};
/** Profit and break-even from the member's figures, worked out in code (core/breakeven.ts), so the Studio answers with numbers it never
 *  typed (client chat 2026-12-07). With a plan, its one-off cost is the plan's own total with Pantara's fee, as studio_plan gives it. */
const BREAK_EVEN_READ: ReadTool = {
  name: "money_breakEven",
  description: "Profit and break-even worked out by Pantara from the member's own figures: margin per sale, how many sales earn back the one-off cost, and with sales a month, the profit a month and months to break even. Give price (one sale, e.g. 25.00) and currency; unitCost (what one sale costs to make), monthly (running cost a month) and unitsPerMonth when the member said them; upfront for the one-off cost, or planId to use that plan's total with Pantara's fee (money.all youPay in the currency). Call it for any profit, margin, payback or break-even question and say its figures; never work them out yourself, and ask only for the price if it is missing.",
  input_schema: { type: "object", properties: { currency: { type: "string", enum: [...CURRENCIES] }, price: { type: "string" }, unitCost: { type: "string" }, upfront: { type: "string" }, monthly: { type: "string" }, unitsPerMonth: { type: "number" }, planId: { type: "string" } }, required: ["currency", "price"] },
  async run(i, actor) {
    const currency = String(i.currency ?? ""); const money = (k: string) => (i[k] === undefined || i[k] === null || i[k] === "" ? undefined : toMinor(String(i[k])));
    if (!(CURRENCIES as readonly string[]).includes(currency)) return { rows: 0, thin: true, sources: [], text: "Give the currency of the price." };
    const price = money("price"); const bad = ["price", "unitCost", "upfront", "monthly"].filter((k) => money(k) === null);
    if (price === undefined || bad.length) return { rows: 0, thin: true, sources: [], text: `${bad.length ? bad.join(", ") : "price"}: give it as a plain amount, e.g. 25.00.` };
    const perMonth = i.unitsPerMonth === undefined || i.unitsPerMonth === null || i.unitsPerMonth === "" ? undefined : Number(i.unitsPerMonth);
    if (perMonth !== undefined && !(Number.isFinite(perMonth) && perMonth >= 0)) return { rows: 0, thin: true, sources: [], text: "unitsPerMonth: give the sales a month as a number, e.g. 50 or 0.5." };
    let upfront = money("upfront") ?? undefined; const sources = []; let unpriced = 0;
    const id = String(i.planId ?? "").trim();
    if (upfront === undefined && id) {
      // a plan named and not found is said, never read as a plan that costs nothing
      const p = /^[0-9a-f-]{36}$/i.test(id) ? await planById(id.toLowerCase(), actor.companyId!) : null;
      if (!p) return { rows: 0, thin: true, sources: [], text: "No plan of yours by that id." };
      const m = planMoney(p, await postedJobs(p));
      const here = m.all.find((x) => x.currency === currency);
      if (!here) return { rows: 0, thin: true, sources: [], text: m.all.length ? `This plan has no cost in ${currency}: its jobs are priced in ${m.all.map((x) => x.currency).join(", ")}. Ask in that currency, or give upfront.` : "This plan has no priced market job yet, so it has no cost to earn back: price its jobs, or give upfront." };
      upfront = BigInt(here.pay); unpriced = m.unpriced.all;
      sources.push({ table: "studio_plans", id: p.id, label: p.objective.slice(0, 60), href: `/studio/${p.id}` });
    }
    const out = { ...breakEvenSays({ priceMinor: price!, unitCostMinor: money("unitCost") ?? undefined, upfrontMinor: upfront, monthlyMinor: money("monthly") ?? undefined, unitsPerMonth: perMonth }, currency), ...(unpriced && { unpricedJobsLeftOut: unpriced }) };
    return { rows: 1, thin: false, sources, text: `${JSON.stringify(out)}\nSay these figures as they are, in the member's currency; a plan's upfront already holds Pantara's fee. Say what was not given (a unit cost) and any unpricedJobsLeftOut, which make the real cost higher.` };
  },
};
const READ_TOOLS: ReadTool[] = [...READS.filter((t) => t.name !== "cut_objective"), NEW_PROJECT_READ, PLAN_READ, BOARD_READ, CHART_READ, PROJECT_READ, RESULTS_READ, SHOW_READ, AI_VIS_READ, SEO_READ, TEMPLATE_READ, OFFER_TEMPLATE, SHORTLIST_READ, ASK_READ, REPLIES_READ, BREAK_EVEN_READ, NETWORK_READ, DRAFT_MESSAGE_READ, INVESTORS_READ]; // a cut is studio_decompose now: a proposal with its credits on it
/** In a project conversation these tools and the job ones only; elsewhere none of these. */
const PROJECT_TOOLS = new Set(["studio_project", "projects_repriceJobs", "studio_addBrick", "projects_proposeVentureBrief", "offer_new_project"]);
/** Offered in a project's conversation and in any other: Pantara AI's results and changing one (client call 2026-11-24). */
const BOTH = new Set(["ai_results", "show_piece", "studio_sizeAiChange"]);
/** Offered in a project conversation as well as outside one: new work cut there belongs to the project (OPEN-ASKS Q6, built 2026-11-11). */
/** The goal alone, as the plan's and the project's title and objective: the model pasted the questions and the member's "I don't know"
 *  answers into it ("…Do you have a unit to use yet? I don't know, assume what is usual…", live Studio test, 2026-11-30). */
const STUDIO_NOTE = /^\s*the member (?:skipped|asked|chose|picked|answered|did not|didn't|said|wants to go)\b|\b(?:go|went|going) with what is usual\b|^\s*(?:yes,?\s*)?(?:turn|make|break|cut) (?:the whole thing|it all|it|this|all of it) (?:into|down into) (?:a )?(?:project )?plan\b|\binclude (?:the |all )?(?:standard|usual) pieces\b|\beach (?:one )?droppable\b/i; // the Studio's notes, not the goal (QA 15 Dec Q15-18, 16 Dec F)
// a clause naming the offered template to use it, not declined in that clause; or a bare yes to the card just shown (QA 16 Dec R-8)
const USE_TEMPLATE = /\b(use|using|take|go with|start from|pick|choose)\s+(that|this|the)\s+((?!(other|different|own|next|new)\b)[^\s,.;!?]+\s+)?(template|one)\b/i;
const DECLINED = /\b(no|not|don['’]?t|do not|won['’]?t|will not|wouldn['’]?t|would not|can['’]?t|cannot|can not|never|rather not)\b(?!\s+(hesitate|worry|worries|problem)\b)|\bwithout (the |that |this )?template\b/i;
const BARE_YES = /^\s*(yes|yeah|yep|sure|ok(ay)?|sounds good|that one)[\s,.!]*(please)?[\s.!]*$/i;
const takesTemplate = (said: string) => { const uses = said.split(/[,;.!?]+/).filter((c) => USE_TEMPLATE.test(c)); return uses.length > 0 && uses.every((c) => !DECLINED.test(c)); };
/** Only the member picks a trade: from the list this turn, or one offer_template showed in this thread (TEMPLATE_LINE); a typed goal is cut,
 *  not replaced by one the model named (QA 15 Dec Q15-8). */
export const pickedTrade = (sent: unknown, picked: string | undefined, offered: string[] = [], said = "", justOffered: string[] = []) => typeof sent === "string" && (sent === picked
  || (offered.includes(sent) && (takesTemplate(said) || (BARE_YES.test(said) && justOffered.includes(sent)))));
/** The templates offered as cards in this thread, from the turns' own parts. */
export const offeredTrades = (turns: { role: string; parts: unknown }[]) => turns.flatMap((t) => (t.role === "assistant" && Array.isArray(t.parts) ? t.parts : []))
  .flatMap((p) => (p && typeof p === "object" && (p as { type?: unknown }).type === "template" && typeof (p as { label?: unknown }).label === "string" ? [(p as { label: string }).label] : []));
export function cleanObjective(o: string): string {
  const out = o.replace(DONT_KNOW_SAID, " ").replace(/\b(?:my\s+)?answers?(?:ed)?\s*:[\s\S]*$/i, " ").split(/(?<=[.!?])\s+/).filter((x) => !/^[.\s]*$/.test(x) && !/\?\s*$/.test(x) && !/^\s*I don.t know\b/i.test(x) && !/assume (?:what is usual|none)/i.test(x) && !STUDIO_NOTE.test(x))
    .join(" ").replace(/\s+/g, " ").trim();
  const kept = out.length >= 3 ? out : o.trim();
  return unpairedQuotesOut(kept); // a lone quote left from a quoted title (QA 2026-12-14 #59)
}
/** The quote marks with no partner, taken out; pairs stay. A straight quote opens at the start or after a space or bracket when a word follows,
 *  else it closes; curly ones open and close as drawn. */
function unpairedQuotesOut(s: string): string {
  const drop = new Set<number>(); const straight: number[] = []; const curly: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') {
      if ((i === 0 || /[\s([{]/.test(s[i - 1]!)) && i + 1 < s.length && !/\s/.test(s[i + 1]!)) straight.push(i);
      else if (straight.pop() === undefined) drop.add(i);
    } else if (c === "“") curly.push(i);
    else if (c === "”" && curly.pop() === undefined) drop.add(i);
  }
  for (const i of [...straight, ...curly]) drop.add(i);
  return drop.size ? s.split("").filter((_, i) => !drop.has(i)).join("").replace(/\s+/g, " ").trim() : s;
}
const PROJECT_CUT = new Set(["studio_decompose", "ask_member"]);
/** A project's conversation works on the project's own plans as the Studio does: read, change, Pantara AI's work, post (user 2026-11-26). */
const PROJECT_PLAN = new Set(["studio_plan", "studio_editRows", "studio_setBy", "studio_setEconomics", "studio_quoteAiWork", "studio_runAiWork", "studio_changeAiWork", "studio_postPlan"]);
/** Every read /studio has, in a project too, but the template offer that only starts a new objective (user 2026-11-26: the same powers). */
const PROJECT_READS = new Set(READ_TOOLS.map((t) => t.name).filter((n) => n !== "find_template" && n !== "offer_template"));
const JOB_SCOPE = new Set(["job_status", "my_jobs", "suggest_replies"]); // all a held job's conversation has
const JOB_TOOLS = new Set(["jobs_edit", "job_status", "my_jobs", "suggest_replies"]); // open in a project too, held to its jobs
const byName = new Map(ACT_TOOLS.map((t) => [t.name, t]));
const DRAFT_READS = new Set(["draft_job", "draft_message"]); // a read tool that saves a draft: it runs at once, and needs the member's words like any draft

export const actToolOf = (name: string) => byName.get(name) ?? ACT_TOOLS.find((t) => t.act.actName === name) ?? null;
/** For Confirm: an act is run only when it is one of the agent's tools. */
export const actOf = (actName: string) => ACT_TOOLS.find((t) => t.act.actName === actName)?.act ?? (actName === runAiWork.actName ? runAiWork as Act<unknown, unknown> : actName === changeAiWork.actName ? changeAiWork as Act<unknown, unknown> : null); // its card is drawn only by the server, after the free check (cards.ts)

export const NOT_HEARD = "The member did not ask for this in their own words, so it is not done or proposed. Quote what they said in `intent`.";
const INTENT = { type: "string", description: "The member's own words that asked for this, quoted exactly from the conversation; never your own rewording." };

/** The owner's own tick on the terms (Checklist 54): given on the confirm sheet or a Rule's form, never by the model on the member's behalf. */
const theirs = (k: string) => k.startsWith("__") || k === "confirmed";
/** The act's input as JSON schema, without what only the server sets (the company, the op id). */
export function schemaOf(act: Act<unknown, unknown>): Record<string, unknown> {
  const s = zodToJsonSchema(act.input, { $refStrategy: "none", effectStrategy: "input", pipeStrategy: "input" }) as Record<string, unknown>;
  delete s.$schema;
  const props = { ...((s.properties as Record<string, unknown>) ?? {}) };
  for (const k of Object.keys(props)) if (theirs(k)) delete props[k];
  return { ...s, properties: { ...props, intent: INTENT }, required: [...((s.required as string[]) ?? []).filter((k) => !theirs(k)), "intent"] };
}

const typedPrice = (s: Record<string, unknown>) => ({ ...s, properties: { ...(s.properties as object), price: { type: "string", description: AS_WRITTEN_PRICE } } });

/** What the model is given. */
export function specs(scoped: boolean | "job" = false): Spec[] {
  const has = (n: string) => (scoped === "job" ? JOB_SCOPE.has(n) : scoped ? PROJECT_TOOLS.has(n) || JOB_TOOLS.has(n) || PROJECT_CUT.has(n) || BOTH.has(n) || PROJECT_PLAN.has(n) || PROJECT_READS.has(n) : !PROJECT_TOOLS.has(n));
  return [
    ...READ_TOOLS.filter((t) => has(t.name)).map((t) => ({ name: t.name, description: t.description, input_schema: DRAFT_READS.has(t.name) ? { ...t.input_schema, properties: { ...(t.input_schema.properties as object), intent: INTENT } } : t.input_schema })),
    ...ACT_TOOLS.filter((t) => has(t.name)).map((t) => ({ name: t.name, description: `${t.says}${t.tier === "draft" ? "" : t.tier === "money" ? " The member confirms it on a card that restates it; one such step at a time." : " The member confirms it on a card first."}`, input_schema: PRICED_AS_WRITTEN.has(t.name) ? typedPrice(schemaOf(t.act)) : schemaOf(t.act) })),
  ];
}

export type Called =
  | { kind: "read"; result: ToolResult }
  | { kind: "did"; tool: string; outcome: Outcome }
  | { kind: "proposed"; tool: string; proposal: Proposal; card: Card }
  | { kind: "refused"; tool: string; says: string };

/** Acts whose card stands alone in a conversation: a newer one replaces the one still waiting (core/agent/proposals REPLACES). */
const ONE_CARD = new Set(["studio.decompose", "studio.postPlan", "studio.fitBudget"]);
const INSTANT = new Set(["studio_quoteAiWork", "studio_sizeAiChange"]);
export type TurnContext = { /** the acts whose card this turn already drew */ drawn?: Set<string>; actor: Actor; threadId: string; memberSaid: string[]; /** a money proposal already drawn this turn */ moneyDrawn?: boolean; /** the post card of this turn is drawn */ postOffered?: boolean; projectId?: string | null; /** a held job this conversation is about */ jobId?: string | null; /** the member's picked model */ model?: string; /** Best quality, the account's (persons.best_quality) */ best?: boolean; /** the trade the member picked from the list this turn */ template?: string };

const PIECE_KEPT = "That plan is one piece Pantara AI makes on its own: nothing is added to it. Cut the other goal as its own plan with studio_decompose.";
const planPath = async (id: string, actor: Actor) => (/^[0-9a-f-]{36}$/i.test(id) ? (await db().selectFrom("studio_plans").select("path").where("id", "=", id).where("company_id", "=", actor.companyId!).executeTakeFirst())?.path ?? null : null);

/** Why Pantara AI cannot make this row, said before any card is drawn, so a "yes" is never followed by a refusal on Confirm (client call 2026-11-13). */
async function notAiWork(i: Record<string, unknown>, actor: Actor): Promise<string | null> {
  const p = /^[0-9a-f-]{36}$/.test(String(i.planId ?? "")) ? await planById(String(i.planId), actor.companyId!) : null;
  if (!p) return "No plan of yours by that id.";
  const r = aiRowOf(p.rows, Number(i.seq));
  if (!r) return `The plan has no job ${String(i.seq)}.`;
  if (!r.ai) return `Pantara AI cannot make job ${r.seq} ("${r.title}"): it makes desk work (research, strategy, copy, design concepts, plans, models, specs, prototypes) and writes code for contracts and back ends, not physical, on-site, legal, licensed, capital or relationship work, so this one goes to the market. Say so plainly.`;
  if (r.ai.mode === "full" && r.postedJobId) return `Job ${r.seq} is posted to the market already, so Pantara AI does not make it too.`;
  if (r.ai.mode === "full" && r.by !== "ai") return `Job ${r.seq} is set to the market: call studio_setBy with by "ai" first, then this again.`;
  return null;
}

/** The finished piece a share means: the id itself when it is one of this company's finished pieces, else the newest finished piece of the plan
 *  with that id, else the only finished piece in this conversation; null when none of these. */
async function pieceToShare(id: string, ctx: TurnContext): Promise<string | null> {
  const company = ctx.actor.companyId!;
  const uuid = /^[0-9a-f-]{36}$/i.test(id);
  if (uuid) {
    const own = await db().selectFrom("studio_ai_works").select("id").where("id", "=", id).where("company_id", "=", company).where("state", "=", "done").executeTakeFirst();
    if (own) return own.id;
    const ofPlan = await db().selectFrom("studio_ai_works").select("id").where("plan_id", "=", id).where("company_id", "=", company).where("state", "=", "done").orderBy("finished_at", "desc").limit(1).executeTakeFirst();
    if (ofPlan) return ofPlan.id;
  }
  const plans = ctx.projectId ? await projectPlanIds(ctx.projectId, ctx.actor) : (((await conversation(ctx.threadId, ctx.actor))?.plan_ids ?? []) as string[]);
  const done = (await resultsOf(plans, company)).filter((r) => r.state === "done");
  return done.length === 1 ? done[0]!.workId : null;
}

const NUMBER: Record<string, number> = { one: 1, a: 1, single: 1, two: 2, three: 3, four: 4, five: 5 };
/** "5 directions", "three versions", "just one logo": how many directions the member asked for, 1 to 5, or null. */
export function versionsSaid(said: string): number | null {
  const m = /\b([1-5]|one|single|two|three|four|five)\s+(?:different\s+|logo\s+)?(directions?|versions?|options?|concepts?|logos?|designs?|copies)\b/i.exec(said);
  if (!m) return null;
  return /^[1-5]$/.test(m[1]!) ? Number(m[1]) : NUMBER[m[1]!.toLowerCase()] ?? null;
}

/** Pantara AI's own action, kept in its log (Checklist Part 5 item 62): what it did, that it was its own work only the company sees, and the
 *  undo where there is one. A refusal did nothing and is not kept. The log is a courtesy to the act that ran: a failure to write it is
 *  logged, never undoes the act. */
async function keptByAi(act: string, input: Record<string, unknown>, outcome: Outcome, ctx: TurnContext) {
  if (!outcome.ok || !ctx.actor.companyId) return;
  await tx((q) => logAiAction(q, { companyId: ctx.actor.companyId!, projectId: ctx.projectId ?? null, act, says: outcome.says, href: outcome.href ?? null,
    allowed: { by: "own", why: "Its own draft, seen only by your company, asked for in the conversation." }, undo: undoOf(act, input, outcome.shows) }))
    .catch((e: unknown) => log.error({ act, err: String(e) }, "Pantara AI's action not logged"));
}

/** One tool call from the model. Reads run; drafts run as their act; commit and money become a proposal; nothing else is reachable. */
export async function callTool(name: string, args: Record<string, unknown>, ctx: TurnContext): Promise<Called> {
  const { intent, ...sent } = args;
  const given = Object.fromEntries(Object.entries(sent).filter(([k]) => !theirs(k))); // the tick is the owner's own; a "__" key is the server's alone: __exact is Undo's, __brief is set below (QA 2026-11-14)
  if (ctx.jobId) {
    if (!JOB_SCOPE.has(name)) return { kind: "refused", tool: name, says: name === "jobs_edit" ? "Only the poster can change this job, so nothing is written." : "This conversation is about one job; that is outside it. Start a new conversation for that." };
    const own = await db().selectFrom("jobs").select("code").where("id", "=", ctx.jobId).where("holder_company_id", "=", ctx.actor.companyId!).executeTakeFirst();
    if (!own || (name === "job_status" && String(given.code ?? "").trim().toUpperCase() !== own.code)) return { kind: "refused", tool: name, says: "That job is not the one this conversation is about." };
    const result = await READ_TOOLS.find((t) => t.name === name)!.run(given, ctx.actor);
    if (name !== "my_jobs" || !result.jobs) return { kind: "read", result };
    const jobs = result.jobs.filter((j) => j.id === ctx.jobId);
    return { kind: "read", result: jobs.length ? { ...result, counted: undefined, jobs, rows: jobs.length, sources: result.sources.filter((x) => x.id === ctx.jobId), text: `${jobs[0]!.code} "${jobs[0]!.title}"` } : { rows: 0, thin: true, sources: [], text: "This job is not ongoing." } };
  }
  // offered and run alike: BOTH was offered here but refused (user 2026-11-26)
  if (ctx.projectId ? !(PROJECT_TOOLS.has(name) || JOB_TOOLS.has(name) || PROJECT_CUT.has(name) || BOTH.has(name) || PROJECT_PLAN.has(name) || PROJECT_READS.has(name)) : PROJECT_TOOLS.has(name)) return { kind: "refused", tool: name, says: ctx.projectId ? OUTSIDE_PROJECT : "That works inside a conversation opened from a project in the Studio's sidebar." };
  const turns = name === "studio_decompose" || name === "ask_member" ? await briefTurns(ctx.threadId, ctx.actor) : [];
  // the founder's own words lead the brief as answers (Checklist 26): "Hackney" and a savings figure bind the cut as a clicked answer does
  const said = name === "studio_decompose" || name === "ask_member" ? founderFacts(ctx.memberSaid.join("\n")) : {};
  const brief = name === "studio_decompose" ? [...founderBrief(said), ...briefOf(turns, ctx.memberSaid.at(-1))] : [];
  // one question round per piece (call 2026-11-26, 23:54: "never the same question again"; live evals 2026-11-28: a showcase site and a
  // brand asked a second round after the member answered): the piece is quoted from what was said, the usual assumed for the rest
  if (name === "ask_member" && namesPiece(ctx.memberSaid[0] ?? "") && turns.some((t) => t.role !== "member" && Array.isArray(t.parts)
    && (t.parts as { type?: string; questions?: { q?: unknown }[] }[]).some((p) => p?.type === "ask" && !(p.questions?.length === 1 && PIECE_OR_PLAN.test(String(p.questions[0]?.q ?? ""))))))
    return { kind: "refused", tool: name, says: "You already asked this piece's questions and the member answered. Do not ask again: quote the piece now (studio_quoteAiWork, or studio_makePiece first), assuming the usual for anything not said, and say in one line what you assumed." };
  if (name === "ask_member") given.questions = withContact(withResearch(withBudget(given.questions, turns, ctx), turns, ctx.memberSaid), turns, ctx.memberSaid);
  if (name === "ask_member" && Array.isArray(given.questions)) { // a question the founder already answered in their own words is never asked (Checklist 26)
    const u = unasked(given.questions as { q?: unknown }[], said);
    if (u.skipped.length && !u.kept.length) return { kind: "read", result: { rows: 0, thin: true, sources: [], asked: [], text: `Not asked: the member already answered every one in their own words (${u.skipped.map((x) => `${FACT_LABEL[x.kind]}: ${said[x.kind]!.value}`).join("; ")}). Go on without asking them again.` } };
    given.questions = u.kept;
    // about five questions for a goal in all (Checklist 27): a later round has only what the earlier ones left; none left, the cut goes with what is usual
    const so = askedSince(turns), room = QUESTION_CAP - so;
    if (room <= 0) return { kind: "read", result: { rows: 0, thin: true, sources: [], asked: [], text: `Not asked: ${so} questions were asked for this goal already, the most it is asked (${QUESTION_CAP}). Ask nothing more: cut it now with studio_decompose, going with what is usual for anything not said, and list each thing you assumed so the member can change it.` } };
    if (Array.isArray(given.questions) && given.questions.length > room) given.questions = (given.questions as unknown[]).slice(0, room);
  }
  if (name === "studio_decompose" && typeof given.objective === "string") given.objective = cleanObjective(given.objective);
  if (name === "studio_decompose" && given.template !== undefined && !pickedTrade(given.template, ctx.template, offeredTrades(turns), ctx.memberSaid.at(-1), offeredTrades(turns.filter((t) => t.role === "assistant").slice(-1)))) delete given.template;
  if (PRICED_AS_WRITTEN.has(name)) {
    if (given.price !== undefined && given.price !== null) { const m = toMinor(String(given.price)); if (m !== null) given.price = m.toString(); }
    if (given.fieldId !== undefined) given.fieldId = licensedField(given.fieldId, `${String(given.title ?? "")}\n${String(given.description ?? "")}`);
  }
  if (name === "studio_decompose") { const b = budgetAnswer(brief); if (b?.over) { delete given.budget; delete given.budgetCurrency; given.__budgetOver = b.amount; if (b.currency) given.__budgetOverCurrency = b.currency; } else if (b) { given.budget = b.amount; if (b.currency) given.budgetCurrency = b.currency; else delete given.budgetCurrency; } else if (typeof given.budget !== "number") delete given.budgetCurrency; } // the member's own band, never the model's reading of it (QA 2026-11-14)
  // the plans whose results ai_results reads: the project's in its conversation, else this conversation's own (agent/queries)
  const scopePlans = name === "ai_results" || name === "show_piece" ? (ctx.projectId ? await projectPlanIds(ctx.projectId, ctx.actor) : ((await conversation(ctx.threadId, ctx.actor))?.plan_ids ?? []) as string[]) : null;
  const pieces = name === "studio_postPlan" ? await piecePlans(ctx.threadId, ctx.actor) : [];
  if (name === "projects_fromPieces") { const loose = await piecePlans(ctx.threadId, ctx.actor); const asked = Array.isArray(given.planIds) ? (given.planIds as unknown[]).map(String).filter((id) => loose.includes(id)) : []; given.planIds = asked.length ? asked : loose; } // only this conversation's own loose pieces
  const input = { ...Object.fromEntries(Object.entries(given).filter(([k]) => k !== "pieces")), ...(pieces.length && { pieces }), ...(scopePlans && { __planIds: scopePlans }), ...(ctx.projectId && (PROJECT_TOOLS.has(name) || name === "studio_decompose") && { projectId: ctx.projectId }), ...(brief.length && { __brief: brief }), ...(name === "studio_decompose" && { __opened: (firstAsk(turns) ?? ctx.memberSaid.at(-1))?.trim().slice(0, 4000), ...(ctx.model && { __model: ctx.model }) }), ...(name === "studio_quoteAiWork" && { ...(ctx.model && { __model: ctx.model }), ...(ctx.best !== undefined && { __best: ctx.best }) }) };
  const workPlan = ctx.projectId && (PROJECT_PLAN.has(name) || BOTH.has(name)) && typeof (given.quoteId ?? given.workId) === "string" ? await planOfWork(String(given.quoteId ?? given.workId), ctx.actor) : null; // a quote or a piece is scoped by its plan (review of #39)
  const planIn = typeof given.planId === "string" ? given.planId : workPlan;
  if (ctx.projectId && (PROJECT_PLAN.has(name) || BOTH.has(name) || PROJECT_READS.has(name)) && planIn && !(await projectPlanIds(ctx.projectId, ctx.actor)).includes(planIn))
    return { kind: "refused", tool: name, says: "That plan is not part of this conversation's project, so it is not read or changed here." };
  const mine = ctx.projectId && JOB_TOOLS.has(name) ? await projectJobs(ctx.actor.companyId!, ctx.projectId) : null;
  if (mine && !(name === "jobs_edit" ? mine.some((r) => r.id === given.jobId) : name === "job_status" ? mine.some((r) => r.code === String(given.code ?? "").trim().toUpperCase()) : true))
    return { kind: "refused", tool: name, says: "That job is not part of this conversation's project, so it is not read or changed here." };
  const read = READ_TOOLS.find((t) => t.name === name);
  if (read) {
    if (DRAFT_READS.has(name) && !intentHeard(String(intent ?? ""), ctx.memberSaid)) return { kind: "refused", tool: name, says: "Only the member can ask for a draft: quote their words in `intent`." };
    const result = await read.run(input, ctx.actor);
    if (mine && name === "my_jobs" && result.jobs) { // only this project's jobs
      const ids = new Set(mine.map((r) => r.id)); const jobs = result.jobs.filter((j) => ids.has(j.id));
      return { kind: "read", result: jobs.length ? { ...result, counted: undefined, jobs, rows: jobs.length, sources: result.sources.filter((x) => ids.has(x.id)), text: `${jobs.length} ongoing job${jobs.length === 1 ? "" : "s"} in this project: ${jobs.map((j) => `${j.code} "${j.title}"`).join(", ")}` } : { rows: 0, thin: true, sources: [], text: "No ongoing jobs in this project match." } };
    }
    return { kind: "read", result };
  }
  const t = byName.get(name);
  if (!t) return { kind: "refused", tool: name, says: `There is no tool called ${name}.` };
  if (!intentHeard(String(intent ?? ""), ctx.memberSaid)) return { kind: "refused", tool: name, says: NOT_HEARD };
  // what Pantara AI never does, on the server (Checklist Part 5 item 62): run at once only what is on the allowed list; a card only for what
  // a person may say yes to; never a signature, a filing, staff or anything that cannot be undone on its own
  const alone = t.tier === "draft" || INSTANT.has(name);
  const verdict = guard(t.act.actName, alone ? { by: "ai", listed: true } : { by: "card" });
  if (!verdict.ok) return { kind: "refused", tool: name, says: verdict.says };
  if (name === "jobs_edit") { const why = await editBlock(given.jobId, ctx.actor); if (why) return { kind: "refused", tool: name, says: why }; if (!(await jobEditCard(given, ctx.actor)).changes.length) return { kind: "refused", tool: name, says: "Nothing would change: the job already says that. No card was drawn." }; }
  if (name === "studio_quoteAiWork") { const why = await notAiWork(given, ctx.actor); if (why) return { kind: "refused", tool: name, says: why };
    // one card per piece in a turn (live check 2026-11-28: a logo drew two identical "makes job 1 for 25 credits" cards)
    const piece = `studio.quoteAiWork:${String(given.planId ?? "")}:${String(given.seq ?? "")}`;
    if (ctx.drawn?.has(piece)) return { kind: "refused", tool: name, says: "That piece's card is already drawn this turn. Do not quote it again; say in one line that its card is up." };
    (ctx.drawn ??= new Set()).add(piece);
    // the member's own number of directions, when the model left it out (call 2026-11-26, 17:39: "how many copies should I make?")
    if ((input as Record<string, unknown>).versions === undefined) { const n = versionsSaid(ctx.memberSaid.slice(-2).join(" ")); if (n) (input as Record<string, unknown>).versions = n; } }
  if (name === "studio_editRows" && Array.isArray(given.add) && given.add.length && (await planPath(String(given.planId ?? ""), ctx.actor)) === "piece") return { kind: "refused", tool: name, says: PIECE_KEPT }; // a mixed ask's plan is never folded into its piece (live check 2026-11-25)
  // a share card is drawn only for a finished piece of this company (prod 2026-12-01: the model sent the plan's id, the card said "Share it
  // publicly" and its press said "No such piece."): a plan's id stands for its newest finished piece, and with one finished piece here it is that one
  if (name === "studio_shareWork" || name === "studio_unshareWork") {
    const work = await pieceToShare(String(given.workId ?? ""), ctx);
    if (!work) return { kind: "refused", tool: name, says: "No finished piece has that id. Call ai_results and pass the result's workId (not its planId); only a piece whose state is done can be shared." };
    (input as Record<string, unknown>).workId = work;
  }
  if (name === "studio_makePiece") { const twin = await samePiece(String(given.title ?? ""), ctx.threadId, ctx.actor, ctx.memberSaid.at(-1) ?? "");
    if (twin && await liveRunCard(ctx.threadId, twin.planId, ctx.actor)) return { kind: "refused", tool: name, says: `"${twin.title}"${TWIN}` };
    if (twin) return callTool("studio_quoteAiWork", { planId: twin.planId, seq: 1, intent }, ctx); } // a piece with no live card gets a fresh one, never "press the card above" (owner 2026-12-03)
  const parsed = t.act.input.safeParse(input);
  if (!parsed.success) return { kind: "refused", tool: name, says: `The input is not right: ${parsed.error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ")}` };
  if (t.tier === "draft") {
    const outcome = await t.act(input, { actor: ctx.actor, opId: null });
    await keptByAi(t.act.actName, input, outcome, ctx);
    const made = (name === "studio_planFromDeals" || name === "studio_makePiece") && outcome.ok ? (outcome.shows as { planId?: string } | undefined)?.planId : undefined; // a plan made at once belongs to this conversation
    if (made) await attachPlan(ctx.threadId, made);
    return { kind: "did", tool: name, outcome };
  }
  if (INSTANT.has(name)) {
    // the free check runs at once and only the credits card is drawn: one tap, as Claude would just do it (user 2026-11-25)
    const outcome = await t.act(input, { actor: ctx.actor, opId: null });
    await keptByAi(t.act.actName, input, outcome, ctx);
    if (!outcome.ok) return { kind: "did", tool: name, outcome };
    const spend = (await partsAfter(t.act.actName, input, outcome.shows, ctx.actor, ctx.threadId)).find((x): x is Extract<Part, { type: "proposal" }> => x.type === "proposal");
    if (!spend) return { kind: "did", tool: name, outcome };
    return { kind: "proposed", tool: name, proposal: { id: spend.id, act: spend.act, input, tier: spend.tier, intent: String(intent), state: "pending", expiresAt: new Date() }, card: { title: spend.title, lines: spend.lines, ...(spend.yes && { yes: spend.yes }), ...(spend.no && { no: spend.no }), ...(spend.versions && { versions: spend.versions }) } };
  }
  if (t.tier === "money" && ctx.moneyDrawn) return { kind: "refused", tool: name, says: "One money step at a time: the member decides the card already drawn first." };
  // one card of a kind per turn: two "Break this into jobs" cards side by side was the 2026-11-25 report
  if (ONE_CARD.has(t.act.actName) && ctx.drawn?.has(t.act.actName)) return { kind: "refused", tool: name, says: "That card is already drawn this turn. Do not draw it again or mention it; end the turn." };
  (ctx.drawn ??= new Set()).add(t.act.actName);
  const proposal = await propose(ctx.actor, ctx.threadId, { act: t.act.actName, input, tier: t.tier, intent: String(intent) });
  if (t.tier === "money") ctx.moneyDrawn = true;
  return { kind: "proposed", tool: name, proposal, card: await t.card(input, ctx.actor) };
}
