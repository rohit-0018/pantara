import { OG_IMAGES } from "@/core/og";
import { JumpLink } from "@/ui/JumpLink";
import { saysItIsSent } from "@/modules/money/escrow-config";
import { Amount } from "@/ui/Approx";
import type { Metadata } from "next";
import { fmtDate, fmtDateTime, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import { clsx } from "clsx";
import { look } from "@/modules/jobs/acts/look";
import { typicalPrice } from "@/modules/prices/queries";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { fmt, takeRate, takeRateSays } from "@/core/money";
import { raiseDocumentsOf, jobByCode, historyOf, invitationFor, confirmationsOf, deliveriesOf, criterionTicksOf, isSaved, lookingNow, viewerPlan, acceptGateFor, situationFacts, invitationsOf, wireOffersOn, offersOf, unscoredJob } from "@/modules/jobs/queries";
import { partiesOf, savedCount, settledByCodes, whereItSits, daysTo, offerersOf } from "@/modules/jobs/job-queries";
import { OfferBoard } from "@/modules/jobs/ui/job/OfferBoard";
import { Disagreement } from "@/modules/jobs/ui/job/Disagreement";
import { allFields } from "@/modules/companies/queries";
import { JobSituation } from "@/modules/jobs/ui/JobSituation";
import { StateStrip } from "@/modules/jobs/ui/StateStrip";
import { JobControls, Fold } from "@/modules/jobs/ui/JobControls";
import { JobThreads } from "@/modules/jobs/ui/JobThreads";
import { Card, Section, Party, PersonDot, JobRow, ProjectRoll, MoneyRoad, moneyTile } from "@/modules/jobs/ui/job/parts";
import { CompanyMark } from "@/ui/CompanyMark";
import { ClampText } from "@/modules/jobs/ui/job/ClampText";
import { PostFace } from "@/modules/jobs/ui/market/PostFace";
import { paysWords, paidInOf, vsTypical, LOCKED } from "@/modules/jobs/ui/market/words";
import { reportCompanyAction } from "@/app/_actions/moderation";
import { holdForJob, invoiceForJob, strayPayments, outsideFeeOf } from "@/modules/money/queries";
import { strayLine, outsideFeeLine } from "@/modules/money/ui/money/job-lines";
import { nothingFirstLine } from "@/modules/jobs/ui/job/sits-line";
import { canOpen, otherInThread } from "@/modules/messages/queries";
import { suppliersFor } from "@/modules/directory/queries";
import { PairLink } from "@/modules/pairs/ui/PairLink";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { Pill, Mono, Field, Textarea, Input, ButtonLink } from "@/ui/prim";
import { Label, H, Fig, Money, StateMark, Chip, Deplete, Clock, StackBar, stateHue } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { fiatWords } from "@/core/rail-words";
import { withdrawAction, repostAction, saveTemplateAction, inviteAction, tickCriterionAction } from "@/app/_actions/jobs";
import { HISTORY } from "@/modules/jobs/history-words";
import { stepNote, stepWords } from "@/modules/projects/queries";
import { StepWhy } from "@/modules/projects/ui/StepWhy";
import { SharedBrief } from "@/modules/projects/ui/VentureBrief";
import { briefForHolder } from "@/modules/projects/venture-queries";
import { raiseRatings, investorPro, pipelineFor } from "@/modules/jobs/market-queries";
import { FundedMark, CheckedMark } from "@/modules/jobs/ui/FundedMark";
import { Competition, CompetitionMark } from "@/modules/jobs/ui/job/Competition";
import { entriesFor } from "@/modules/jobs/competition-queries";
import { myAskOn } from "@/modules/jobs/ask-queries";
import { RaiseRatings, RiskWarning } from "@/modules/jobs/ui/job/RaiseRatings";
import { RaiseDocs } from "@/modules/jobs/ui/job/RaiseDocs";
import { Delivered } from "@/modules/jobs/ui/job/Delivered";
import { Changes } from "@/modules/jobs/ui/job/Changes";
import { jobChangesOf } from "@/modules/jobs/change-queries";
import { Extras } from "@/modules/money/ui/Extras";
import { extrasOf } from "@/modules/money/extra-queries";
import { RaisePipeline } from "@/modules/jobs/ui/job/RaisePipeline";
import { RoutePanel, LicenceGate } from "@/modules/jobs/ui/job/RoutePanel";
import { routeOfJob, linksOf, LINK_WORDS } from "@/modules/jobs/route-queries";
import { ReadyToWork } from "@/modules/jobs/ui/job/ReadyToWork";
import { readyPanelOf } from "@/modules/jobs/ready-queries";
import { shortlistOf } from "@/modules/jobs/shortlist-queries";
import { firstLooks } from "@/modules/synergy/queries";

/** "Halide Audits' tick", not "Halide Audits's". */
const possessive = (name: string) => (name.endsWith("s") ? `${name}'` : `${name}'s`);

const ON_ROAD = new Set(["open", "accepted", "delivered", "confirmed", "paid"]);
const KIND: Record<string, string> = { fiat: fiatWords(), usdc: "USDC", other: "something agreed" };

/** The tab and a shared link name the job (SPEC §Platform · link previews); what a viewer may not see stays "Job". */
// what passes between the two sides only (offers, invitations, hand-ons): the history names it to them and operators, never to a stranger
const BETWEEN_TWO = new Set(["job.counter_offered", "job.counter_decided", "job.invited", "job.invitation_declined", "job.hand_on_proposed", "job.hand_on_requested", "job.hand_on_decided", "job.hand_on_answered", "job.hand_on_withdrawn"]); // hand-ons too (review 23 R-8)

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  if (!/^J-[A-Z0-9]{2,8}$/i.test(code)) return { title: "Job" };
  const job = await jobByCode(code, await viewer());
  if (!job) return { title: "Job" };
  const line = `${job.code} · ${job.field_name ?? ""} · ${job.price.toString() !== "0" ? job.currency : ""}`.replace(/( · )+$/, "");
  return { title: `${job.title}`, description: line, openGraph: { images: OG_IMAGES, title: job.title, description: line, type: "article" } };
}

/** One job, laid out as the prototype's brick: its card with where it stands, then the record of it on the left (what it is, what
 *  counts as done and how it closes, the money road, threads, where it sits, history) and who and what next on the right. */
const PRIMARY = "jp-sheen relative overflow-hidden inline-flex items-center justify-center rounded-full bg-brand text-[#1b1420] hover:bg-brand-lo px-6 py-3 text-[15px] font-semibold";
const SECONDARY = "inline-flex items-center justify-center rounded-full px-6 py-3 text-[15px] font-semibold text-ink bg-sunk hover:bg-[color:var(--tint-brand)] transition-colors";

export default async function JobPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^J-[A-Z0-9]{2,8}$/i.test(code)) notFound();
  const actor = await viewer();
  const job = await jobByCode(code, actor);
  if (!job) {
    if (!actor) redirect(`/enter?to=${encodeURIComponent(`/jobs/${code}`)}`); // a members-only job, or none: a stranger meets the sign-in gate, not a dead end
    notFound();
  }
  const [deliveries, history, invitation, confirmations, saved, hold, ticks] = await Promise.all([deliveriesOf(job.id, actor), historyOf(job.id, actor), actor?.companyId ? invitationFor(job.id, actor.companyId) : null, confirmationsOf(job.id), isSaved(job.id, actor?.companyId ?? null), holdForJob(job.id), criterionTicksOf(job.id, actor)]);
  // the reasons Accept would refuse, known before the button is drawn (SPEC §Every screen · 7)
  const enterGate = actor?.companyId && job.state === "open" && !job.viewerIsPoster ? await acceptGateFor(actor, job) : undefined;
  const competing = job.kind === "competition";
  // a competition is entered, never accepted: the same checks decide whether this reader may enter (competition.ts)
  const acceptGate = competing && enterGate ? { ok: false as const, why: "This is a competition: send an entry in the Competition section below." } : enterGate;
  const comp = competing ? await entriesFor(job, actor) : null;
  const myAsk = job.approval && job.state === "open" && !job.viewerIsPoster ? await myAskOn(job.id, actor?.companyId) : null;
  const compOpen = competing && job.state === "open" && !(job.deadline && job.deadline < new Date());
  const [facts, invoice, sent, wireOffers] = await Promise.all([situationFacts(job.id), job.state === "paid" ? invoiceForJob(job.id) : null, job.viewerIsPoster && job.state === "open" ? invitationsOf(job.id) : [], job.viewerIsPoster && job.state === "open" ? wireOffersOn(job.id, job.company_id) : []]);
  const offeredTo = sent.filter((i) => i.state === "sent").map((i) => i.name); // the poster's hero names who it is already offered to (24 T-7)
  // a dispute an operator decided closes the job, not two ticks: it must never read "both confirmed" (design/22 E6)
  const decided = history.filter((e) => e.name === "dispute.decided").at(-1) ?? null;
  const disputedEv = history.filter((e) => e.name === "job.disputed").at(-1) ?? null;
  const ended = history.filter((e) => ["job.withdrawn", "job.handed_back", "job.expired", "job.cancelled"].includes(e.name)).at(-1)?.at ?? null;
  const canPost = actor ? allowed(actor, "job.poster", { companyId: job.company_id }) : { ok: false as const, why: "Sign in to act." };
  const mayPost = allowed(actor, "job.post", null); // a restricted company is not offered Re-post; the reason sits where the button was (27 R-4, spec 636)
  // the Market's shortlist, ranked by record and then by how each company is linked to the owner: linked ones first (Checklist 49.7)
  const found = canPost.ok && job.state === "open" ? await suppliersFor(job.id, 10, actor) : [];
  const links = await linksOf(actor, found.map((s) => s.id));
  const suppliers = [...found].sort((a, b) => Number(!links[a.id]) - Number(!links[b.id]));
  const firstSaw = job.viewerIsPoster && job.society_id ? await firstLooks(actor, job.id) : []; // who in the society saw it first, and why (Checklist 93.4)
  if (actor?.companyId) await look({ jobId: job.id }, { actor }); // counted, never listed
  const [looking, typical, parties, sits, savedN, fields, shared] = await Promise.all([viewerPlan(actor?.companyId).then((p) => (p?.features.look_counts ? lookingNow(job.id) : null)), typicalPrice(job.field_id, job.job_type_code, job.currency, actor), partiesOf({ jobId: job.id, posterId: job.company_id, holderId: job.holder_company_id }, actor), whereItSits(job.id, actor), savedCount(job.id), allFields(), job.viewerIsHolder ? briefForHolder(job.id, actor) : null]); // looks: Operator and House (Plans p2 "How many people are viewing a brick")
  const step = await stepNote(job.id, actor);
  const route = await routeOfJob(job.id, actor);
  const ready = job.kind !== "competition" && job.field_id !== "CP" ? await readyPanelOf(job.id, actor) : null; // a prize and a raise are not work handed to a person
  // a raise carries its ratings and the set risk warning (Pantara-Capital-Tab.pdf); rating needs the investor's company to have opened it
  const ratings = job.field_id === "CP" ? await raiseRatings(job.id, actor) : null;
  const raiseDocs = job.field_id === "CP" ? await raiseDocumentsOf(job.id) : null; // a raise's documents (0116, Capital Tab)
  // an investor reading someone else's raise: its own pipeline on it (0118); the raiser and other readers see nothing of it
  const pipe = job.field_id === "CP" && actor?.companyId && !job.viewerIsPoster && ratings ? { pro: await investorPro(actor.companyId), row: await pipelineFor(actor.companyId, job.id) } : null;
  const canRate = !!ratings && !!actor?.companyId && !job.viewerIsPoster && allowed(actor, "company.act", null).ok && ratings.looked;
  const rateWhy = !ratings ? null : job.viewerIsPoster ? "Checked investors rate your raise here; you read what they say, without their names." : !actor?.companyId ? null : !ratings.looked ? "Rating is for investors who read the raise while it was open." : null;
  // the offers waiting on the poster, weighed in one place (pantara1 brick "N people have offered to fill this")
  const offers = job.viewerIsPoster && job.state === "open" && !job.holder_company_id ? (await offersOf(job.id, actor)).filter((o) => o.state === "proposed") : [];
  const picks = offers.length ? await shortlistOf(job.id, actor) : []; // Pantara AI's order and its reasons (Checklist 59.2)
  const offerStats = await offerersOf(offers.map((o) => o.by_company_id), job.field_id, actor); // a step of a project that waits on another, said to whoever could take it (QA D8)
  const comps = await settledByCodes(typical.sample.filter((c) => c !== job.code).slice(0, 6), actor);
  const tz = actor?.settings ?? DEFAULT_FMT;
  const when = (d: Date | null) => d ? fmtDateTime(d, tz) : null;
  const day = (d: Date | null) => d ? fmtDate(d, tz) : null;
  // a job cut from a message names its thread, for a viewer who can open that thread (a later holder from the market cannot)
  const cutEvent = history.find((e) => (e.data as { fromConversation?: string } | null)?.fromConversation);
  const cutId = cutEvent ? (cutEvent.data as { fromConversation: string }).fromConversation : null;
  const cutFrom = cutId && actor?.companyId && (await canOpen(cutId, actor.companyId)) ? cutId : null;
  const cutWith = cutFrom && actor?.companyId ? await otherInThread(cutFrom, actor.companyId) : null; // the thread is named by who it is with

  const field = fields.find((f) => f.id === job.field_id);
  const fieldHue = { solid: field?.hue_solid ?? job.hue_deep, room: job.hue_room, deep: job.hue_deep };
  const holdsFunds = job.paymentTerms.hold !== "none";
  const iConfirmed = !!actor?.companyId && confirmations.some((c) => c.by_company_id === actor.companyId);
  const holderTick = confirmations.find((c) => c.by_company_id === job.holder_company_id) ?? null;
  const posterTick = confirmations.find((c) => c.by_company_id === job.company_id) ?? null;
  const party = job.viewerIsPoster || job.viewerIsHolder;
  const seeMoney = party || !!actor?.operator; // the hold is the two sides' business, and the operator's
  const changes = party ? await jobChangesOf(job.id, actor) : null; // a taken job's terms changed by both sides (Checklist 14-15)
  const onTop = party && actor?.companyId ? await extrasOf(job.id, actor.companyId) : null; // money paid on top of what is held (Checklist 14.2-14.4)
  const strays = job.viewerIsPoster && actor?.companyId ? await strayPayments(job.id, actor.companyId) : []; // QA 15 Dec L-M2
  const outsideFee = !holdsFunds && job.viewerIsPoster && actor?.companyId ? await outsideFeeOf(job.id, actor.companyId) : null;
  const seeBetween = seeMoney;
  // what a reader outside the two sides is shown: no hold, no release, no "Settled" step; a paid job reads as both ticked (26 C-9;
  // DEVIATIONS 2026-10-17 "whether a job is funded is shown to the two sides only")
  const moneyShown = holdsFunds && seeMoney;
  const shownState = !seeMoney && job.state === "paid" ? "confirmed" : job.state;
  // a hold not paid in yet, and whether the payer said the transfer is sent (0055): the operator's step then, not the poster's
  const unpaid = moneyShown && hold?.state === "pending";
  const sentSaid = unpaid && !!hold?.payer_sent_at;
  const sh = stateHue(shownState);
  const closedTicks = (job.state === "confirmed" || job.state === "paid") && !decided; // a decided dispute met nothing by ticks
  const unscored = job.viewerIsHolder && closedTicks && (await unscoredJob(job.id)) ? `/record/${actor!.companyHandle}#score` : null; // why this builder's score did not move
  const live = ["open", "accepted", "delivered"].includes(job.state);
  const holder = job.holder_name ?? "the holder";
  // a direct offer is seen by the two sides and the companies it was offered to, whatever its stored visibility (design/22 C6)
  const room = job.visibility === "society" && job.society_slug ? { name: job.society_name!, href: `/societies/${job.society_slug}` } : null; // pantara1's society chip
  // who can see the job (spec §Posting: a visibility scope on every job); a direct offer is seen only by the companies it went to
  const visibleTo = job.direct ? "The poster and the companies it was offered to" : job.visibility === "public" ? "Everyone" : job.visibility === "members" ? "Members" : job.society_name ? `The members of ${job.society_name}` : "One society";
  const days = job.deadline ? daysTo(job.deadline) : null;

  // each criterion carries a tick from each side; it is met when both have ticked it (a confirmation ticks every one on its side)
  const tickOf = (i: number, companyId: string | null) => ticks.find((t) => t.criterion === i && t.by_company_id === companyId) ?? null;
  const crit = job.criteria.map((c, i) => ({ text: c.text, holder: tickOf(i, job.holder_company_id), poster: tickOf(i, job.company_id) }));
  const met = crit.filter((c) => (c.holder && c.poster) || closedTicks).length;
  const mySide = job.viewerIsHolder ? "holder" : job.viewerIsPoster ? "poster" : null;
  const canTick = !!mySide && !iConfirmed && !!actor && allowed(actor, "company.act", null).ok && (job.state === "delivered" || (mySide === "holder" && job.state === "accepted"));

  // ── the act at the door: which one is this reader's, and it lands on it ──
  const primary = !actor ? (job.state === "open" ? { href: `/enter?to=/jobs/${job.code}`, label: "Sign in to take it" } : null)
    : !actor.companyId ? null
    : job.state === "open" && !job.viewerIsPoster && step ? null // a waiting project step: the reason stands here in its place, not behind a jump (26 C-12)
    : comp && job.state === "open" && !job.viewerIsPoster ? (compOpen ? { href: "#entries", label: comp.mine?.state === "in" ? "See your entry" : "Enter it" } : null)
    : comp && job.state === "open" && job.viewerIsPoster && comp.count > 0 ? { href: "#entries", label: "Pick the winner" }
    : job.state === "open" && !job.viewerIsPoster ? (acceptGate && !acceptGate.ok && acceptGate.identityOnly ? { href: "/settings#verification", label: "Get verified to take work" } : { href: "#act", label: acceptGate && !acceptGate.ok ? "See why you cannot take it" : myAsk ? "You asked to take it" : job.approval ? "Ask to take it" : "Take it" })
    : !allowed(actor, "company.act", null).ok ? null // a viewer reads; the one bright button is only ever a move this reader can make
    : job.state === "open" && job.viewerIsPoster && offers.length ? { href: "#offers", label: offers.length === 1 ? "Decide on the offer" : "Decide on an offer" }
    : job.state === "open" && job.viewerIsPoster ? { href: "#act", label: "Edit or withdraw it" }
    // said to be sent: the operator's move, so no bright button; details out and nothing said: saying it is the move (0055)
    : ["accepted", "confirmed"].includes(job.state) && job.viewerIsPoster && hold?.state === "pending" && !hold.payer_sent_at ? { href: "/money#fund", label: saysItIsSent(hold) ? "Say the transfer is sent" : "Fund it" }
    : job.state === "accepted" && job.viewerIsHolder && hold?.state !== "pending" ? { href: "#act", label: "Deliver it" } // unfunded: delivering is at the holder's risk, so not pushed
    : job.state === "delivered" && party && !iConfirmed ? { href: "#act", label: "Tick your side" }
    : null; // nothing for this reader to do: no bright button (it used to say "What is happening to it" even on a settled job)

  const lift = !!primary?.href.startsWith("#"); // the bright move lands on this page's options or offers: on a phone they come first
  // ── how it is paid: when, and in what ──
  const upfront = (job.price * BigInt(job.paymentTerms.upfrontPct)) / 100n;
  // the shape of the payment beside the figure, in pantara1's words: what comes on signing and what after; how the hold works is under The price
  const payLine = !holdsFunds ? (upfront > 0n ? `${fmt(upfront, job.currency)} up front, the rest after · paid outside Pantara, as agreed` : "Paid outside Pantara, as agreed")
    // an up-front share is the agreed term; held money is not released early yet, so it is never said as paid on signing (walkthrough 2026-10-23)
    : upfront > 0n ? `${fmt(upfront, job.currency)} agreed up front · all ${fmt(job.price, job.currency)} held until you both tick it` : `Nothing up front · all ${fmt(job.price, job.currency)} after the work`;
  // the take rate as the poster's form says it (Take-Rate §3 display): on a held fiat job only; a raise, a job paid outside and a USDC
  // escrow job carry other terms
  // paid outside, the fee is still the poster's: Pantara invoices it when the job is taken (Take-Rate §5.8, money/owed.ts)
  const feeLine = job.field_id === "CP" || job.price <= 0n ? null
    : !holdsFunds ? (job.viewerIsPoster ? outsideFeeLine({ price: job.price, currency: job.currency, fee: takeRate(job.price), jobState: job.state, invoice: outsideFee, tz }) : `Worker receives ${fmt(job.price, job.currency)} from the poster; Pantara's fee is the poster's`)
    : job.paymentTerms.kinds.some((k) => k !== "usdc") ? (job.viewerIsPoster ? takeRateSays(job.price, job.currency) : `Worker receives ${fmt(job.price, job.currency)}; Pantara's fee is paid by the poster on top`) : null;
  const kinds = job.paymentTerms.kinds.map((k) => KIND[k] ?? k).join(" or ");

  // ── whether the terms moved since posting: edits of the price or the date, and (for the two sides) a counter-offer agreed ──
  const val = (k: string, v: unknown) => v === null || v === undefined || v === "" ? "none" : k === "price" && /^\d+$/.test(String(v)) ? fmt(String(v), job.currency) : k === "deadline" ? (day(new Date(String(v))) ?? String(v)) : String(v);
  const moves = history.flatMap((e): { key: string; tag: string; from: string | null; to: string; at: string | null }[] => {
    const data = (e.data ?? {}) as { changed?: Record<string, { from: unknown; to: unknown }>; decision?: string; price?: string; deadline?: string | null };
    if (e.name === "job.edited" && data.changed) return (["price", "deadline"] as const).filter((k) => data.changed![k]).map((k) => ({ key: `${e.id}${k}`, tag: k === "price" ? "price changed" : "date moved", from: val(k, data.changed![k]!.from), to: val(k, data.changed![k]!.to), at: day(e.at) }));
    const agreed = data as { changed?: Record<string, { from: unknown; to: unknown }> };
    if (e.name === "job.change_decided" && data.decision === "agreed" && agreed.changed && seeBetween) return (["price", "deadline", "criteria"] as const).filter((k) => agreed.changed![k]).map((k) => ({ key: `${e.id}${k}`, tag: k === "price" ? "price agreed" : k === "deadline" ? "date agreed" : "checklist agreed", from: k === "criteria" ? `${String(agreed.changed![k]!.from)} items` : val(k, agreed.changed![k]!.from), to: k === "criteria" ? `${String(agreed.changed![k]!.to)} items` : val(k, agreed.changed![k]!.to), at: day(e.at) }));
    if (e.name === "job.counter_decided" && data.decision === "accepted" && seeBetween) return [{ key: e.id, tag: "counter-offer", from: null, to: `${data.price ? fmt(data.price, job.currency) : "same price"}${data.deadline ? `, by ${day(new Date(data.deadline))}` : ""}`, at: day(e.at) }];
    return [];
  });

  // ── who it waits on, said once: whose side it is, so the card can say "You" when it is the viewer's own company and show who it waits on
  //    (2026-11-25: "if Dev Co is me, it should just say me") ──
  const ownSide = (s: "poster" | "holder") => s === "poster" ? !!job.viewerIsPoster : !!actor?.companyId && actor.companyId === job.holder_company_id;
  const posterWho = ownSide("poster") ? "You" : job.poster_name, holderWho = ownSide("holder") ? "You" : holder;
  const waitTick = (s: "poster" | "holder") => ownSide(s) ? "Your tick" : `${possessive(s === "poster" ? job.poster_name : holder)} tick`;
  const wait: { side: "poster" | "holder" | "operator" | "both" | "none"; says: string } | null = job.state === "open" ? { side: "none", says: "A company to accept it. Nobody has taken it, so there is no tick to wait for." }
    : job.state === "accepted" ? (sentSaid ? { side: "operator", says: "An operator to see the transfer arrive" } : seeMoney && hold?.state === "pending" ? { side: "poster", says: `${posterWho} to fund the hold` } : { side: "holder", says: `${holderWho} to deliver` })
    : job.state === "delivered" ? (!holderTick && !posterTick ? { side: "both", says: "Both sides' ticks" } : !holderTick ? { side: "holder", says: waitTick("holder") } : { side: "poster", says: waitTick("poster") })
    : job.state === "confirmed" && unpaid ? (sentSaid ? { side: "operator", says: "An operator to see the transfer arrive; it is released as soon as it does" } : { side: "poster", says: `${posterWho} to pay the money in; it is released as soon as it arrives` })
    : job.state === "confirmed" && moneyShown ? { side: "none", says: "The held money to reach the holder" }
    : job.state === "disputed" ? { side: "operator", says: "An operator to decide the dispute" }
    : null;
  const waitingOn = wait?.says ?? null;

  const vs = vsTypical(job.price, job.currency, typical);
  const pays = paysWords(job.paymentTerms, !!sits?.project, paidInOf(hold, job.state === "open" || seeMoney));

  return (
    <div className="job-page grid gap-10 pt-2 min-w-0">
      <div className="grid gap-3 min-w-0">
        {/* the way back, said plainly: a job is read from the market, and the market is one press away */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Link href="/market" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:underline"><span aria-hidden>←</span> Market</Link>
          {/* every finished job has its receipt (Checklist Part 5 item 67): what was asked, who did and checked it, what was paid, the result */}
          {actor && (job.state === "confirmed" || job.state === "paid") && <Link href={`/jobs/${job.code}/receipt`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink underline underline-offset-2">Receipt</Link>}
        </div>
        {/* the door (2026-11-09): the job's own card as the Market draws it, beside the brief in full; who is on it and the price, the
            clock and the one move at the right. Drawn on the theme's own surfaces, so it reads at night and in the light theme */}
        <section id="job" aria-labelledby="job-title" className="grid gap-4 min-w-0">
          {/* the road and the field over the card only for a public job (the user, 2026-12-03: "this may be private, so it should be shown
              only if public"); a members, society or direct job keeps where it stands in the card's own panel beside the picture */}
          {job.visibility === "public" && !job.direct && <div className="jp-top flex gap-2.5 flex-wrap items-center">
            {decided ? <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold bg-sunk text-ink-2">Decided by an operator</span> : ON_ROAD.has(job.state) ? <StateStrip state={shownState} holdsFunds={moneyShown} noHold={false} className="" /> : <StateMark state={shownState} />}
            <Chip href={`/market?field=${job.field_id}`} hue={fieldHue}>{job.field_name}</Chip>
            {room && <Chip href={room.href}>{room.name}</Chip>}
            {job.job_type_code && !job.job_type_name && <span title={job.job_type_name ?? undefined} className="inline-flex items-center min-h-8 px-3.5 rounded-full font-mono text-[11.5px] font-semibold whitespace-nowrap bg-sunk text-ink-2">{job.job_type_code}</span>}
            {job.job_type_name && <span className="inline-flex items-center min-h-8 px-3.5 rounded-full text-[13px] font-semibold bg-sunk text-ink-2">{job.job_type_name}</span>}
            {/* Funded (Take-Rate §6): the whole price paid in and held before anyone starts; a competition (0081) is entered, never accepted */}
            {job.field_id === "CP" && <CheckedMark size="md" />}{/* a raise's raiser is checked (Capital Tab) */}
            {job.state === "open" && hold?.state === "held" && <FundedMark size="md" />}
            {competing && <CompetitionMark size="md" />}
          </div>}
        </section>
      </div>

      {/* on a phone the two columns dissolve into one list, so the move this reader came to make can sit under the door, not below
          the whole record (audit: "on phone the right column, offer board included, comes after the whole left column") */}
      <div className="grid lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] gap-8 items-start min-w-0">
        <div className="grid gap-10 min-w-0 max-lg:contents">
          {/* the job's own card and its brief, first in the record's column (on a phone, first of all) */}
              <div className="mk-lift rounded-[28px] bg-surface p-3 md:p-4 grid md:grid-cols-[minmax(0,340px)_minmax(0,1fr)] gap-5 min-w-0 max-lg:-order-2 jp-in jp-in-l">
                <div className="rounded-[22px] overflow-hidden min-w-0 md:h-full">
                  <PostFace className="md:h-full md:min-h-[300px] md:aspect-auto" /* stretched to the panel's height it keeps its column's width, not 5:4 */ cardBg={job.card_bg} code={job.code} hue={fieldHue} fieldId={job.field_id} fieldName={job.field_name ?? job.field_id} title={job.title}
                    tag={<span title={sits?.project ? `Part of ${sits.project.title}` : "Not part of a project"}>{sits?.project ? "Project job" : "Solo job"}</span>}
                    corner={live && job.deadline ? (
                      <span className="grid gap-1.5 justify-items-end shrink-0">
                        <span className="rounded-full px-3 py-1 text-[12px] font-semibold text-white backdrop-blur-md" style={{ background: "rgba(10,6,20,.42)" }}><Clock to={job.deadline} fallback={days! >= 0 ? `${days} ${days === 1 ? "day" : "days"} left` : `${-days!} ${days === -1 ? "day" : "days"} over`} /></span>
                        <span className="block w-[112px]"><Deplete from={job.accepted_at ?? job.posted_at} to={job.deadline} height={4} hue={fieldHue.solid} /></span>
                      </span>
                    ) : undefined}
                    money={<span className="flex items-center justify-between gap-x-3 gap-y-1.5 flex-wrap">
                      <span className="flex items-baseline gap-2.5 min-w-0">
                        <Money minor={job.price} currency={job.currency} size={24} weight={800} tone="var(--face-ink)" className="font-display leading-none" />
                        {job.state === "open" && vs && <span className="text-[12.5px] font-semibold whitespace-nowrap" style={{ color: "color-mix(in srgb, var(--face-ink) 82%, transparent)" }} title={vs.title}>{vs.text}</span>}
                      </span>
                      <span className="rounded-full px-2.5 py-[3px] text-[12px] font-semibold backdrop-blur-md whitespace-nowrap" style={{ background: "rgb(var(--face-fade) / .55)", color: "var(--face-ink)", boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--face-ink) 24%, transparent)" }}>{pays}</span>
                    </span>} />
                </div>
                {/* beside the picture (2026-11-25: "the text on the right is confusing"): where it stands as a card in its state's colours, then the
                    job at a glance, then the two doors the two sides use; the brief lives in its own section below (What it is); no code */}
                <div className="grid gap-5 content-start min-w-0 md:py-2 md:pr-2">
                  <h1 id="job-title" className="sr-only">{job.title}</h1>
                  {/* an open job's next move is the price panel's (Take it, or propose a different offer); every later state says where it stands */}
                  {job.state !== "open" && <JobSituation job={{ ...job, state: shownState }} hold={seeMoney ? hold : null} tz={tz} signedIn={!!actor} waitsOnStep={!!step} canAct={!!actor && allowed(actor, "company.act", null).ok} needsCheck={!!acceptGate && !acceptGate.ok && !!acceptGate.identityOnly} blocked={(!!acceptGate && !acceptGate.ok) || (!!step && job.state === "open")} facts={{ ...facts, unscored, offeredTo, wireOffers, invoiceNumber: seeMoney ? invoice?.number ?? null : null, iConfirmed, posterTicked: !!posterTick, holderTicked: !!holderTick, confirmedBy: confirmations.map((c) => c.name), endedAt: ended, decided: decided ? { decision: String((decided.data as { decision?: string } | null)?.decision ?? ""), reason: String((decided.data as { reason?: string } | null)?.reason ?? "") } : null }} />}
                  {step && job.state === "open" && !job.viewerIsPoster && <StepWhy n={step} />}
                  {/* the job at a glance (2026-11-25): when it is due, where its money is, how many checks are met, when it went up. The money's
                      amount and state are the two sides' and the operator's (seeMoney); anyone else reads how it pays */}
                  {(() => {
                    const money = seeMoney && hold ? moneyTile(hold, { holder, poster: job.poster_name, holderIsMe: !!job.viewerIsHolder, posterIsMe: !!job.viewerIsPoster,
                      onTop: onTop ? { held: onTop.extras.filter((x) => x.state === "held").reduce((a, x) => a + x.amount, 0n), sent: onTop.extras.filter((x) => x.state === "released" && x.settledAt).reduce((a, x) => a + x.price, 0n) } : undefined }) : { v: pays, sub: "" };
                    const tiles = [
                      { k: "Due", v: job.deadline ? fmtDate(job.deadline, tz) : "No deadline", sub: live && days !== null ? (days >= 0 ? `${days} ${days === 1 ? "day" : "days"} left` : `${-days} ${days === -1 ? "day" : "days"} over`) : "", alarm: live && days !== null && days < 0 },
                      { k: "Money", v: money.v, sub: money.sub, alarm: false },
                      { k: "Checks", v: job.criteria.length ? `${met} of ${job.criteria.length} met` : "None written", sub: job.criteria.length && met === job.criteria.length ? "All met" : "", alarm: false },
                      { k: "Posted", v: fmtDate(job.posted_at, tz), sub: "", alarm: false },
                    ];
                    const SIGN: Record<string, React.ReactNode> = {
                      Due: <><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
                      Money: <><rect x="3" y="6" width="18" height="12" rx="2.5" /><circle cx="12" cy="12" r="2.6" /><path d="M6.5 9.5v5M17.5 9.5v5" /></>,
                      Checks: <><circle cx="12" cy="12" r="8.5" /><path d="m8.5 12.2 2.4 2.4 4.6-5" /></>,
                      Posted: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
                    };
                    return (
                      <ul className="grid grid-cols-2 gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]" aria-label="The job at a glance">
                        {tiles.map((t) => (
                          <li key={t.k} className="flex items-start gap-3 bg-surface px-4 py-3.5 min-w-0">
                            <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[10px]" style={t.alarm ? { background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" } : { background: "var(--color-sunk)", color: "var(--color-ink-2)" }}>
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{SIGN[t.k]}</svg>
                            </span>
                            <span className="grid gap-0.5 min-w-0">
                              <span className="text-[12.5px] text-ink-3">{t.k}</span>
                              <span className="text-[15px] font-semibold leading-snug text-ink tabular-nums [overflow-wrap:anywhere]">{t.v}</span>
                              {t.sub && <span className="text-[12px] font-medium" style={{ color: t.alarm ? "var(--color-disputed-deep)" : "var(--color-ink-3)" }}>{t.sub}</span>}
                            </span>
                          </li>
                        ))}
                      </ul>
                    );
                  })()}
                  {/* a handed-back job keeps the reason it came back (a withdrawal's is in the status card already) */}
                  {job.state === "handed_back" && job.withdrawn_reason && !decided && <p className="text-[13px] text-ink-2"><b className="text-ink">Why it came back:</b> {job.withdrawn_reason}</p>}
                  {cutFrom && <p className="text-[13px] text-ink-2">Agreed in your conversation{cutWith ? ` with ${cutWith.name}` : ""} · <Link className="underline underline-offset-2 hover:text-ink" href={`/inbox/${cutFrom}`}>open the thread</Link></p>}
                  {/* the two sides' doors: the job's room and the page the two companies share */}
                  {(job.viewerIsPoster || job.viewerIsHolder) && (job.room_id || job.holder_handle) && (() => {
                    const other = job.viewerIsPoster ? job.holder_name : job.poster_name;
                    // two halves of one row under the facts, lined up with their grid: an icon and a word each; the whole name on hover and for a screen reader
                    const door = "inline-flex items-center justify-center gap-2 h-11 px-4 rounded-full text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
                    const solid = `${door} bg-ink text-paper hover:opacity-90`, quiet = `${door} bg-surface text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-sunk`;
                    const both = !!job.room_id && !!job.holder_handle;
                    return (
                      <div className={`grid gap-2.5 ${both ? "grid-cols-2" : "grid-cols-1"}`}>
                        {job.room_id && <Link href={`/inbox/${job.room_id}`} className={solid} aria-label={`Message ${other}`} title={`Message ${other}`}><svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z" /></svg>Message</Link>}
                        {job.holder_handle && <PairLink handle={job.viewerIsPoster ? job.holder_handle! : job.poster_handle} label={`Your page with ${other}`} title={`Your page with ${other}`} className={quiet}>
                          <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.2" /><circle cx="16.5" cy="9.5" r="2.6" /><path d="M3.5 19c.6-3.2 2.9-5 5.5-5s4.9 1.8 5.5 5M14.5 14.4c.6-.3 1.3-.4 2-.4 2.2 0 4 1.5 4.5 4.2" /></svg><span>Shared page</span>
                        </PairLink>}
                      </div>
                    );
                  })()}
                </div>
              </div>

          {/* where it is offered (Checklist 49-51, 55): its route and wait to its owner and to whoever it is offered to; the licence its field needs to everyone */}
          {route ? <div className="jp-rise min-w-0"><RoutePanel r={route} gate={canPost} personId={actor?.personId ?? null} when={(d) => fmtDateTime(d, tz)} /></div> : job.requires_licence_kind && job.state === "open" ? <div className="jp-rise min-w-0"><LicenceGate kind={job.requires_licence_kind} /></div> : null}
          {/* "Ready to work" (Checklist 52-53): the brief, the draft, the access, done, the money and the date, for the worker from approval on and for the owner with what is missing */}
          {ready && <div className="jp-rise min-w-0 max-lg:-order-1"><ReadyToWork p={ready} gate={canPost.ok && actor ? allowed(actor, "company.act", null) : canPost} tz={tz} /></div>}
          {/* a competition's entries, and a raise's risk warning and ratings: each rises in like the sections under it */}
          {comp && <div className="jp-rise min-w-0"><Competition job={job} e={comp} funded={hold?.state === "held" || hold?.state === "released"} open={compOpen} closed={!compOpen} gate={sayOnce(actor ? allowed(actor, "company.act", null) : { ok: false, why: "Sign in to act." })} canEnter={enterGate ?? null} tz={tz} /></div>}
          {pipe && <div className="jp-rise min-w-0"><RaisePipeline jobId={job.id} pro={pipe.pro} row={pipe.row} gate={actor ? allowed(actor, "company.act", null) : { ok: false, why: "Sign in to act." }} /></div>}
          {raiseDocs && <div className="jp-rise min-w-0"><RaiseDocs jobId={job.id} docs={raiseDocs} mine={!!job.viewerIsPoster} gate={actor ? allowed(actor, "job.post", null) : { ok: false, why: "Sign in to act." }} /></div>}
          {ratings && <div className="jp-rise grid gap-4 min-w-0"><RiskWarning /><RaiseRatings jobId={job.id} ratings={ratings} canRate={canRate} why={rateWhy} tz={tz} hue={sh.solid} /></div>}
          {/* what the job is, in the poster's words (Post a job's "What it is"): moved out of the panel beside the picture (2026-11-25); a job
              with none says nothing here, its checks below say what done means */}
          {job.description && (
            <Section className="jp-rise">
              <H level={2}>What it is</H>
              <Card><ClampText text={job.description} lines={8} className="text-[15px] leading-[1.65] text-ink-2" /></Card>
            </Section>
          )}
          {/* the project's venture brief, the parts its owner shares, for the company holding this job only (design/39) */}
          {shared && (
            <Section className="jp-rise">
              <H level={2}>About {shared.project}</H>
              <Card className="grid gap-3"><p className="text-[12.5px] text-ink-3">The owner shares this with whoever holds the job. Keep the work to it.</p><SharedBrief brief={shared} /></Card>
            </Section>
          )}
          <Section className="jp-rise">
            <span id="done" className="block scroll-mt-20" aria-hidden /><H level={2}>What counts as done</H>
            {/* the checks (2026-11-25 restyle): a bar with a segment per check (green once both sides ticked it), then one list cut by
                hairlines; each row its sign, the check, the two sides as small chips with their tick, and your tick at the right */}
            <Card className="grid gap-5">
              <div className="grid gap-2.5">
                <div className="flex items-baseline justify-between gap-3 flex-wrap">
                  <span className="inline-flex items-baseline gap-2"><Fig value={met} size={30} tone="var(--color-verified-deep)" /><span className="text-[15px] text-ink-2">of {job.criteria.length} met by both sides</span></span>
                </div>
                {job.criteria.length > 0 && (
                  <span aria-hidden className="flex gap-1">
                    {/* a segment fills only when both sides ticked its check, so the bar always agrees with the count; one side's tick shows on its row */}
                    {crit.map((c, i) => { const both = (c.holder && c.poster) || closedTicks; return <span key={i} className="h-2 flex-1 rounded-full" style={{ background: both ? "var(--color-verified)" : "var(--color-sunk)" }} />; })}
                  </span>
                )}
              </div>
              {job.criteria.length === 0 ? <p className="text-[13px] text-ink-3">No criteria were written. Both sides confirm against the description.</p> : (
                <ol className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]" aria-label="Criteria and each side's tick">
                  {crit.map((c, i) => {
                    const mine = mySide === "holder" ? c.holder : mySide === "poster" ? c.poster : null;
                    const both = (c.holder && c.poster) || closedTicks, one = !both && (c.holder || c.poster);
                    // one side's tick as a chip: its mark, its name, and when it ticked (and who, to the two parties) or that it has not yet
                    const side = (t: typeof c.holder, who: string, handle: string | null, logo: string | null | undefined) => (
                      // on a phone the tick wraps under the name inside its chip instead of running out of it
                      <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full h-7 pl-1 pr-2.5 rounded-full bg-sunk text-[12px] max-sm:flex-wrap max-sm:h-auto max-sm:min-h-7 max-sm:py-1 max-sm:gap-y-0.5 max-sm:rounded-[14px]">
                        {handle ? <CompanyMark handle={handle} logo={logo} size={20} /> : <span className="size-5" />}
                        <span className="font-semibold text-ink truncate max-w-[16ch]">{who}</span>
                        {t || closedTicks
                          ? <span className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-verified-deep"><svg aria-hidden width="11" height="11" viewBox="0 0 12 12"><path d="M2.4 6.2l2.3 2.3L9.6 3.4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>{t ? `${t.person ? `${t.person}, ` : ""}${day(t.at)}` : "Ticked"}</span>
                          : <span className="text-ink-3 whitespace-nowrap">Not yet</span>}
                      </span>
                    );
                    return (
                      <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2.5 bg-surface px-4 py-4">
                        <span aria-hidden className="grid place-items-center size-9 rounded-[10px] text-[13px] font-bold tabular-nums shrink-0"
                          style={both ? { background: "var(--color-verified)", color: "#fff" } : one ? { background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)" } : { background: "var(--color-sunk)", color: "var(--color-ink-2)" }}>
                          {both ? <svg width="15" height="15" viewBox="0 0 12 12"><path d="M2.4 6.2l2.3 2.3L9.6 3.4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg> : i + 1}
                        </span>
                        <div className="grid gap-2 min-w-0">
                          <span className="text-[15px] font-semibold leading-[1.4] text-ink break-words">{c.text}<span className="sr-only">: {both ? "met, both sides ticked it" : one ? "one side has ticked it" : "not ticked by either side yet"}</span></span>
                          <span className="flex flex-wrap items-center gap-1.5">
                            {side(c.holder, holder, job.holder_handle, parties.holder?.logo)}
                            {side(c.poster, job.poster_name, job.poster_handle, parties.poster.logo)}
                          </span>
                        </div>
                        {canTick && (
                          <ActForm action={tickCriterionAction} submit={mine ? "Untick" : "Tick on my side"} tone={mine ? "quiet" : "line"} follow={false} silent /* the chip and the button change: no sentence under it; a refusal still shows */ className="col-span-2 sm:col-span-1 justify-self-start sm:justify-self-end [&>div]:mt-0">
                            <input type="hidden" name="jobId" value={job.id} /><input type="hidden" name="criterion" value={i} /><input type="hidden" name="on" value={mine ? "0" : "1"} />
                          </ActForm>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
              {job.holder_name && <Delivered items={deliveries} who={job.viewerIsHolder ? "you" : job.holder_name} />}
              {/* how it closes (the two sides' confirmations, once "Two ticks close this" lower down): confirming ticks every check left on
                  that side, and the two together close the job and release what is held */}
              {job.holder_name && !["handed_back", "withdrawn", "expired"].includes(job.state) && (() => {
                const sign = (t: typeof holderTick, who: string, handle: string | null, logo: string | null | undefined) => (
                  <span className="inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full bg-sunk text-[13px] min-w-0 max-w-full max-sm:flex-wrap max-sm:h-auto max-sm:min-h-9 max-sm:py-1.5 max-sm:gap-y-0.5 max-sm:rounded-[16px]">
                    {handle ? <CompanyMark handle={handle} logo={logo} size={24} /> : <span className="size-6" />}
                    <span className="font-semibold text-ink truncate max-w-[18ch]">{who}</span>
                    {t ? <span className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-verified-deep"><svg aria-hidden width="12" height="12" viewBox="0 0 12 12"><path d="M2.4 6.2l2.3 2.3L9.6 3.4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>Confirmed {day(t.at)}</span>
                      : <span className="text-ink-3 whitespace-nowrap">Waiting</span>}
                  </span>
                );
                return (
                  <div className="grid gap-3 pt-4 border-t border-line">
                    <div className="flex items-baseline justify-between gap-3 flex-wrap">
                      <span className="text-[15px] font-semibold text-ink">To close it, both sides confirm</span>
                      <span className="text-[13px] text-ink-3 tabular-nums">{confirmations.length} of 2 confirmed</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {sign(holderTick, job.holder_name!, job.holder_handle, parties.holder?.logo)}
                      {sign(posterTick, job.poster_name, job.poster_handle, parties.poster.logo)}
                    </div>
                    {[holderTick?.note && { who: job.holder_name, note: holderTick.note }, posterTick?.note && { who: job.poster_name, note: posterTick.note }].filter((x): x is { who: string; note: string } => !!x).map((x) => (
                      <p key={x.who} className="text-[13px] text-ink-2"><b className="text-ink font-semibold">{x.who}:</b> {x.note}</p>
                    ))}
                    {/* if you do not agree (2026-11-25): only to the side that can act on it now, in its own words, with the way to the move. The holder
                        before delivery hands it back; the poster once it is delivered, before confirming, disputes it. Nobody else sees it */}
                    {(() => {
                      const canAct = !!actor && allowed(actor, "company.act", null).ok;
                      const way = !canAct ? null
                        : job.state === "accepted" && job.viewerIsHolder ? { says: "You can hand it back before you deliver, with the reason on the record. Handing back before delivery is not a failure.", go: "Hand it back" }
                        : job.state === "delivered" && job.viewerIsPoster && !iConfirmed ? { says: "If a check is not met, dispute it against the criteria instead of confirming. An operator then decides: release, refund or split, and both sides are told.", go: "Dispute it" }
                        : null;
                      return way && (
                        <Fold label="If you do not agree">
                          <div className="grid gap-3">
                            <p className="text-[13px] text-ink-2 leading-[1.5]">{way.says}</p>
                            <JumpLink href="#act" className="justify-self-start inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-surface text-[13px] font-semibold text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-colors hover:bg-sunk focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">{way.go}<span aria-hidden>→</span></JumpLink>
                          </div>
                        </Fold>
                      );
                    })()}
                  </div>
                );
              })()}
            </Card>
          </Section>

          <Section className="jp-rise">
            <H level={2}>The price</H>
            {/* one road for the money (2026-11-25, "they say the same"; redrawn 2026-12-08 with no sentences): the amount and whose move, the
                five stops, the facts as chips; where held money sits is the rail chip, shown to the two sides only (26 C-9) */}
            <Card className="grid gap-4">
              {seeMoney ? <MoneyRoad hold={hold} holds={holdsFunds} jobState={job.state} poster={job.poster_name} holder={holder} invoice={invoice?.number ?? null} ticks={{ poster: !!posterTick, holder: !!holderTick }} tz={tz} />
                : <span className="font-display font-[800] text-[20px] leading-none tracking-[-0.03em]">{holdsFunds ? "Shown to the two sides" : "Paid outside Pantara"}</span>}
              {strays.map((s) => <p key={s.ref} className="text-[13px] text-ink-2">{strayLine(s)}</p>)}
            </Card>
            <Card tone="sunk" className="grid gap-2">
              <Label tone={moves.length ? "var(--color-disputed-deep)" : undefined}>{moves.length ? "The terms have moved since it was posted" : "The terms have not moved"}</Label>
              {moves.length === 0 ? <p className="text-[13px] text-ink-3">{job.posted_at ? `Posted ${day(job.posted_at)} at this price${job.deadline ? " and this date, and neither has" : ", and it has not"} been changed since.` : "Not posted yet."}</p>
                : moves.map((m) => (
                  <div key={m.key} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 items-baseline">
                    <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[12px] font-semibold bg-disputed-room text-disputed-deep">{m.tag}</span>
                    <span className="text-[13px] flex gap-2 flex-wrap items-baseline">{m.from !== null && <><span className="line-through text-ink-3">{m.from}</span><span aria-hidden className="text-ink-3">→</span></>}<b>{m.to}</b><span className="text-[11.5px] text-ink-3">{m.at}</span></span>
                  </div>
                ))}
            </Card>
          </Section>

          {changes && (job.state === "accepted" || job.state === "delivered" || changes.length > 0) && (
            <Changes jobId={job.id} changes={changes} canAsk={job.state === "accepted"} criteria={job.criteria.map((c) => c.text)} tz={tz}
              priceLocked={!hold || ["pending", "cancelled"].includes(hold.state) ? null
                : hold.state === "held" ? (hold.rail === "usdc" ? "The money is held in USDC, where the price cannot change after it is paid in. Change the deadline or the checklist, or agree extra work as a new job." : null)
                : "The money for this job has already moved on, so the price stays."}
              gate={actor ? allowed(actor, "job.party", { companyId: job.company_id, holderCompanyId: job.holder_company_id }) : { ok: false, why: "Sign in to act." }} />
          )}
          {onTop && <Extras jobId={job.id} extras={onTop.extras} payer={onTop.payer} canBonus={onTop.canBonus} currency={onTop.currency} tz={tz}
            bonusFee={`${fmt(onTop.feeOn(10_000n), onTop.currency)} on a bonus of ${fmt(10_000n, onTop.currency)}, ${fmt(onTop.feeOn(100_000n), onTop.currency)} on ${fmt(100_000n, onTop.currency)}`}
            gate={actor ? allowed(actor, "job.poster", { companyId: job.company_id }) : { ok: false, why: "Sign in to act." }} />}

          {(job.state === "disputed" || decided) && (
            <Disagreement raisedBy={facts.disputedBy} against={holder} at={day(facts.disputedAt)} outside={!seeBetween}
              reason={seeBetween ? String((disputedEv?.data as { reason?: string } | null)?.reason ?? "") || null : null}
              decided={decided ? { decision: String((decided.data as { decision?: string } | null)?.decision ?? ""), reason: String((decided.data as { reason?: string } | null)?.reason ?? ""), at: day(decided.at), noMoney: !!(decided.data as { noMoney?: boolean } | null)?.noMoney } : null}
              held={!!hold && !["pending", "cancelled"].includes(hold.state)} roomHref={party && job.room_id ? `/inbox/${job.room_id}` : null} />
          )}

          <div id="threads" className="grid gap-10 scroll-mt-24">
            <JobThreads job={job} actor={actor} tz={tz} />
          </div>


          {sits?.project && ( /* pantara1 draws Where it sits only for a job that belongs to something; a lone job has nothing to place */
            <Section className="jp-rise">
              <H level={2} sub={`Part of ${sits.project.title}, which is ${sits.project.done} of ${sits.project.total} closed.`}>Where it sits</H>
              <ProjectRoll code={sits.project.code} title={sits.project.title} jobs={sits.project.jobs} at={sits.project.at} total={sits.project.total} done={sits.project.done} />
              <div className="grid gap-5">
                  <div className="grid gap-2.5">
                    <Label tone={sits.beforeOpen > 0 ? "var(--color-delivered-deep)" : undefined}>{sits.before.length ? (sits.beforeOpen > 0 ? "Must close before this can start" : "Closed before this could start") : "Nothing comes first"}</Label>
                    {sits.before.length === 0 ? <p className="text-[13px] text-ink-3">{nothingFirstLine(job.state)}</p> : sits.before.map((d) => <JobRow key={d.code} j={d} />)}
                  </div>
                  <div className="grid gap-2.5">
                    <Label>{sits.after.length ? "Waiting on this one" : "Nothing waits on it"}</Label>
                    {sits.after.length === 0 ? <p className="text-[13px] text-ink-3">Finishing late costs the two sides. It costs no other job its start.</p> : <>
                      <p className="text-[13px] text-ink-2"><b>{sits.after.length}</b> {sits.after.length === 1 ? "job cannot start" : "jobs cannot start"} until this one closes.</p>
                      {sits.after.slice(0, 4).map((d) => <JobRow key={d.code} j={d} />)}
                    </>}
                  </div>
                  {sits.unseen > 0 && <p className="text-[12.5px] text-ink-3">{sits.unseen} more linked {sits.unseen === 1 ? "job is" : "jobs are"} not visible to you.</p>}
              </div>
            </Section>
          )}

          {canPost.ok && job.state === "open" && (
            <Section className="jp-rise">
              <H level={2}>Suppliers who have delivered this kind of work</H>
              <Card>
                {suppliers.length === 0 ? <p className="text-[13px] text-ink-3">Nobody has delivered confirmed work in this field yet, so there is nobody to suggest.</p> : (
                  <ul className="grid gap-2 text-[13px]">{suppliers.map((s) => <li key={s.id} className="flex items-center gap-2 flex-wrap"><Link className="underline" href={`/record/${s.handle}`}>{s.name}</Link>{links[s.id] && <> · {LINK_WORDS[links[s.id]!]}</>} · {s.n} delivered{s.same_type > 0 && <>, {s.same_type} of this type</>}{s.score !== null && <> · score {s.score}</>}{s.available && <Pill>available</Pill>}<ActForm action={inviteAction} submit="Offer it to them" tone="line" follow={false}><input type="hidden" name="jobId" value={job.id} /><input type="hidden" name="companyId" value={s.id} /></ActForm></li>)}</ul>
                )}
              </Card>
            </Section>
          )}

          {firstSaw.length > 0 && (
            <Section className="jp-rise">
              <H level={2}>Who in {job.society_name ?? "the society"} saw it first</H>
              <Card>
                <p className="text-[13px] text-ink-2 pb-2">Members with a strong link to you were told before the rest of the society. Only you see this list.</p>
                <ul className="grid gap-1.5 text-[13px]">{firstSaw.map((f) => <li key={f.handle}><Link className="underline font-semibold" href={`/record/${f.handle}`}>{f.name}</Link>{f.why ? ` · ${f.why}` : ""}</li>)}</ul>
              </Card>
            </Section>
          )}

          {/* the job's record of events, who and when (SPEC §Posting · 7, U5): an edit says "the history shows it", so it must (review of #36) */}
          <Section className="jp-rise">
            <H level={2}>History</H>
            <Card>
              <ul className="grid gap-1.5 text-[13px]">
                {history.filter((e) => !BETWEEN_TWO.has(e.name) || job.viewerIsPoster || job.viewerIsHolder || actor?.operator || (!!actor?.companyHandle && e.actor_handle === actor.companyHandle)).map((e) => (
                  <li key={e.id} className="flex gap-x-3 gap-y-0.5 flex-wrap"><span className="text-ink-3 w-[150px] shrink-0">{when(e.at)}</span><span className="font-semibold w-[170px] shrink-0">{HISTORY[e.name] ?? e.name}</span><span className="text-ink-2 min-w-0">{e.who}{e.actor_company && e.actor_name && <span className="text-ink-3"> ({e.actor_name})</span>/* names only to the two sides and operators (24 E-7) */}{describe(e.name, e.data as Record<string, unknown>, seeBetween)}</span></li>
                ))}
              </ul>
            </Card>
          </Section>

        </div>

        <div className="grid gap-5 min-w-0 max-lg:contents">
          {/* who is on it and the price, at the top right: the decision sits beside the card (on a phone, straight after it) */}
              <div className="grid gap-4 min-w-0 max-lg:-order-1 jp-in jp-in-r">
                {/* the two sides (2026-11-25: no heading; logos, people and names, the status in a box, Report a button with its flag) */}
                <Card className="mk-lift grid gap-4">
                  <h2 className="sr-only">Who is on it</h2>{/* the heading for a screen reader; the eye reads the two sides */}
                  <Party label="Posted by" name={job.poster_name} handle={job.poster_handle} score={parties.poster.score} confirmed={parties.poster.confirmed} face={parties.poster.face} logo={parties.poster.logo} person={parties.poster.person} />
                  <div className="border-t border-line" />
                  {job.holder_name && job.holder_handle && parties.holder ? <Party label={job.state === "handed_back" && !decided ? "Handed back by" : "Taken by"} name={job.holder_name} handle={job.holder_handle} score={parties.holder.score} confirmed={parties.holder.confirmed} face={parties.holder.face} logo={parties.holder.logo} person={parties.holder.person} />
                    : <div className="grid gap-2"><span className="text-[13px] font-medium text-ink-3">Taken by</span><span className="flex items-center gap-3 text-[13.5px] text-ink-2"><span aria-hidden className="size-11 rounded-[10px] border-[1.5px] border-dashed border-line" />Nobody has taken it yet</span></div>}
                  {(waitingOn || decided || closedTicks) && (() => {
                    // where it stands, as a row of the card under a hairline (2026-11-25: "one section"): its sign in a circle of the state's colour,
                    // the word over the sentence; amber while it waits, green once both ticked, the ink's when an operator decided
                    const tone = waitingOn ? { bg: "var(--color-delivered-room)", ink: "var(--color-delivered-deep)" } : decided ? { bg: "var(--color-sunk)", ink: "var(--color-ink-2)" } : { bg: "var(--color-verified-room)", ink: "var(--color-verified-deep)" };
                    return (
                      <div className="flex items-center gap-3 pt-4 border-t border-line">
                        {wait && (wait.side === "poster" || wait.side === "holder") ? (
                          // the side it waits on wears the same mark as its row above: the company's logo, its person's initials on the corner
                          // when named; on your own side the words say "You" and the mark stays your account's own (2026-11-25)
                          <span aria-hidden className="relative shrink-0">
                            <CompanyMark handle={wait.side === "poster" ? job.poster_handle : job.holder_handle!} logo={(wait.side === "poster" ? parties.poster : parties.holder)?.logo} size={44} />
                            {(wait.side === "poster" ? parties.poster : parties.holder)?.person && <span className="absolute -bottom-1.5 -right-1.5"><PersonDot name={(wait.side === "poster" ? parties.poster : parties.holder)!.person!} /></span>}
                          </span>
                        ) : (
                        <span aria-hidden className="grid place-items-center size-11 shrink-0 rounded-[10px]" style={{ background: tone.bg, color: tone.ink }}>
                          {waitingOn
                            ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9" /></svg>
                            : decided ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" /></svg>
                            : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>}
                        </span>
                        )}
                        <span className="grid gap-0.5 min-w-0">
                          <span className="text-[13px] font-medium" style={{ color: tone.ink }}>{waitingOn ? "Waiting on" : "Closed by"}</span>
                          <span className="text-[14px] font-semibold leading-snug text-ink">{waitingOn ? waitingOn : decided ? "An operator’s decision on the dispute" : "Both parties ticked it"}</span>
                        </span>
                      </div>
                    );
                  })()}
                  {/* reporting a job reports its poster, with the job's code as the evidence: an operator reads it (moderation.reportCompany). The card's
                      foot: one red button across it, its flag beside the words; open, the form sits under it in the same card */}
                  {actor?.companyId && !job.viewerIsPoster && (
                    <details className="group text-[13px]">
                      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden flex w-full items-center justify-center gap-1.5 h-11 px-5 rounded-full text-[14px] font-semibold transition-colors bg-[color-mix(in_srgb,var(--color-disputed)_12%,var(--color-surface))] text-disputed-deep shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-disputed)_35%,transparent)] hover:bg-disputed hover:text-white group-open:bg-disputed group-open:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></svg><span>Report this job</span>
                      </summary>
                      <ActForm gate={allowed(actor, "company.act", null)} action={reportCompanyAction} submit="Send the report" tone="line" follow={false} className="grid gap-2 mt-3">
                        <input type="hidden" name="companyId" value={job.company_id} /><input type="hidden" name="evidence" value={`Job ${job.code}: ${job.title}`} />
                        <Field label="What is wrong with it"><Textarea name="reason" rows={3} minLength={10} maxLength={2000} required /></Field>
                        <p className="text-[12px] text-ink-3">The report names {job.poster_name} and this job. An operator reads it, and you are told when it is decided.</p>
                      </ActForm>
                    </details>
                  )}
                </Card>

                <aside className="mk-lift rounded-[24px] bg-surface p-5 md:p-6 grid gap-5 min-w-0" aria-label="The price and the next move">
                  <div className="grid gap-1" data-price={job.price.toString()}>
                    <span className="text-[13px] font-medium text-ink-3">The price</span>
                    <Money minor={job.price} currency={job.currency} size={40} weight={800} className="font-display" />
                  </div>
                  {/* how it is paid (2026-11-25): what it is paid in (a bare "USDC" under "$232k" read as the price's own unit, 2026-10-23), who
                      pays Pantara's fee (Take-Rate §3, §5.8), and the up-front split, each a row with its sign; the split in the brand's tint when
                      something comes up front */}
                  {(() => {
                    const rows: { k: string; v: string; brand?: boolean; sign: React.ReactNode }[] = [
                      { k: "Paid in", v: kinds.charAt(0).toUpperCase() + kinds.slice(1), sign: <><rect x="3" y="6" width="18" height="12" rx="2.5" /><path d="M3 10h18M7 15h3" /></> },
                      ...(feeLine ? [{ k: "Fee", v: feeLine, sign: <><circle cx="12" cy="12" r="8.5" /><path d="M9 15l6-6" /><circle cx="9.5" cy="9.5" r=".9" fill="currentColor" /><circle cx="14.5" cy="14.5" r=".9" fill="currentColor" /></> }] : []),
                      { k: "Terms", v: payLine, brand: upfront > 0n, sign: <><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M4 10h16M9 3v4M15 3v4" /></> },
                      { k: "Visible to", v: visibleTo, sign: <><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.6" /></> },
                    ];
                    return (
                      <ul className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]" aria-label="How it is paid">
                        {rows.map((r) => (
                          <li key={r.k} className="flex items-start gap-3 bg-surface px-4 py-3 min-w-0">
                            <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[10px]" style={r.brand ? { background: "var(--tint-brand)", color: "var(--color-brand-ink)" } : { background: "var(--color-sunk)", color: "var(--color-ink-2)" }}>
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{r.sign}</svg>
                            </span>
                            <span className="grid gap-0.5 min-w-0">
                              <span className="text-[12.5px] text-ink-3">{r.k}</span>
                              <span className="text-[13.5px] font-semibold leading-snug text-ink [overflow-wrap:anywhere]">{r.v}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    );
                  })()}
                  {/* the clock is the picture's chip and the Due tile's; what is left is the stepper's, the checks' and the money road's (2026-11-25) */}
                  {primary && (primary.href.startsWith("#") ? <JumpLink href={primary.href as `#${string}`} className={clsx(PRIMARY, "w-full")}>{primary.label}</JumpLink> : <Link href={primary.href} className={clsx(PRIMARY, "w-full")}>{primary.label}</Link>)}
                  {/* the other answer to an open job: take it on different terms (JobControls #counter, opened as it is landed on) */}
                  {(primary?.label === "Take it" || primary?.label === "Ask to take it") && <JumpLink href="#counter" className={clsx(SECONDARY, "w-full")}>Propose a different offer</JumpLink>}
                </aside>
              </div>
          {/* what jobs like it settled for (2026-11-25 restyle): the title and the typical price, the settled jobs as one list cut by hairlines
              (the title and the price; the code is in the link), then the field's prices as a door */}
          <Card className="mk-lift grid gap-4">
            <div className="grid gap-0.5">
              <span className="text-[15px] font-semibold text-ink">What {job.job_type_name ? "this type" : job.field_name} settles for</span>
              {!typical.thin && <span className="text-[12.5px] text-ink-3">Typical <Amount minor={typical.p50!} currency={typical.currency} />, from {typical.n} settled {typical.n === 1 ? "job" : "jobs"}</span>}
            </div>
            {comps.length > 0 && (
              <ul className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]" aria-label="Jobs like it that settled">
                {comps.map((c) => (
                  <li key={c.code}>
                    <Link href={`/jobs/${c.code}`} className="group flex items-center gap-3 bg-surface px-4 py-3 min-w-0 transition-colors hover:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink">
                      <span className="flex-1 min-w-0 text-[13.5px] font-medium text-ink truncate">{c.title}</span>
                      <Money minor={c.price} currency={c.currency} size={14} />
                      <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"><path d="m9 6 6 6-6 6" /></svg>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href={`/prices?field=${job.field_id}`} className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-full bg-surface text-[14px] font-semibold text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-colors hover:bg-sunk focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">{job.field_name} prices<span aria-hidden>→</span></Link>
          </Card>
          {/* the decision first (2026-10-28): the offers waiting and this reader's own moves at the rail's top, where #act lands;
              who is on it and what happens on its own follow, context under decision */}
          {offers.length > 0 && <div className={clsx("grid min-w-0", lift && "max-lg:order-first")}><OfferBoard offers={offers} job={job} stats={offerStats} gate={canPost.ok ? allowed(actor, "company.act", null) : canPost} tz={tz} picks={picks} notReady={ready?.terms && !ready.readiness.ready ? "Nobody can be approved until the job is ready to work." : null} /></div>}

          <Card id="act" tabIndex={-1} className={clsx("mk-lift grid gap-4 scroll-mt-24", lift && "max-lg:order-first")}>
            {/* this reader's moves (2026-11-25 restyle): the title beside its sign in the brand's tint; the folded moves are rows (Fold) */}
            <div className="flex items-center gap-3">
              <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[10px]" style={{ background: "var(--tint-brand)", color: "var(--color-brand-ink)" }}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" /></svg>
              </span>
              <h2 className="text-[15px] font-semibold text-ink">Your options</h2>
            </div>
            {step && job.state === "open" && !job.viewerIsPoster && <p className="text-[13px] leading-[1.45] pl-3" style={{ boxShadow: "inset 3px 0 0 var(--color-delivered)" }}>It cannot be taken yet: it waits on earlier steps of its project, <JumpLink href="#why" className="underline">listed at the top</JumpLink>.</p>}
            {step && job.state === "accepted" && job.viewerIsHolder && <p className="text-[13px] leading-[1.45] pl-3" style={{ boxShadow: "inset 3px 0 0 var(--color-delivered)" }}>{stepWords(step, true)}</p>}
            <JobControls job={{ ...job, sentSaid, myAsk }} actor={actor} acceptGate={step && job.state === "open" ? { ok: false, why: "" } /* the step's sentence above says why (26 C-12) */ : acceptGate} invitationId={invitation?.state === "sent" ? invitation.id : null} iConfirmed={iConfirmed} saved={saved} stack unfunded={hold?.state === "pending"} />
            {canPost.ok && (
              <div className="grid gap-3">
                {job.state === "open" && !job.holder_company_id && <div><ButtonLink href={`/jobs/${job.code}/edit`} tone="line">Edit</ButtonLink></div>}
                {job.state === "open" && (
                  // folded, as the brick's "Your side" draws its moves: the reason box opens only for whoever means to withdraw
                  <Fold label="Withdraw it">
                    <ActForm action={withdrawAction} submit="Withdraw" tone="line" confirm={`Withdraw this job? It comes off the market at once; the reason is recorded, and you can re-post it later.${sentSaid ? " You said the transfer was sent: if it arrives after this, an operator sends it back." : ""}`} /* destructive acts ask first (26 C-25) */ className="grid gap-2"><input type="hidden" name="jobId" value={job.id} /><Field label="Why (recorded on the job)"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>
                  </Fold>
                )}
                {["withdrawn", "handed_back", "expired"].includes(job.state) && !mayPost.ok && <p className="text-[13px] text-ink-2">{mayPost.why}</p>}
                {["withdrawn", "handed_back", "expired"].includes(job.state) && mayPost.ok && (
                  <ActForm action={repostAction} submit="Re-post" tone="dark" className="grid gap-2"><input type="hidden" name="jobId" value={job.id} /><Field label="New deadline (optional)"><Input name="deadline" type="datetime-local" /></Field>{!job.criteria?.length && <Field label="What 'done' means, one per line (this job has none; re-posting needs at least one)"><Textarea name="criteria" rows={3} required /></Field>}</ActForm>
                )}
                <Fold label="Save it as a template">
                  <ActForm action={saveTemplateAction} submit="Save as template" tone="line" className="grid gap-2" follow={false}><input type="hidden" name="jobId" value={job.id} /><Field label="Template name"><Input name="name" maxLength={120} required /></Field></ActForm>
                </Fold>
              </div>
            )}
            {actor?.companyId && !party && job.state !== "open" && <p className="text-[13px] text-ink-2">This job is between {job.poster_name} and {holder}; there is nothing here for you to move.</p>}
            {actor && !actor.companyId && <p className="text-[13px] text-ink-3">Pick a company in Settings to act on jobs.</p>}
            {!actor && <p className="text-[13px] text-ink-3"><Link className="underline" href={`/enter?to=/jobs/${job.code}`}>Sign in</Link> to accept it, ask a question or propose different terms.</p>}
          </Card>

          {job.state === "open" && (
            <Card className="mk-lift grid gap-4">
              <div className="flex items-center justify-between gap-3"><Label>This week</Label>{looking === null && <span className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold op-badge">Operator</span>}</div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-[16px] bg-sunk p-4 grid gap-1 content-start">
                  {looking === null ? <>
                    {/* the figure itself is the plan's; what is drawn here stands in for it, and says so to a screen reader */}
                    <span aria-hidden className="font-display font-[800] text-[26px] leading-none blur-[7px] select-none">00</span>
                    <span className="text-[12px] text-ink-2">companies looked<span className="sr-only">: comes with Operator</span></span>
                  </> : <Fig value={looking} size={26} label={`compan${looking === 1 ? "y" : "ies"} looked`} />}
                </div>
                <div className="rounded-[16px] bg-sunk p-4 grid gap-1 content-start"><Fig value={savedN} size={26} label="saved it" /></div>
              </div>
              {looking === null && <Link href="/premium" className="inline-flex items-center justify-center gap-2 rounded-full h-10 px-4 text-[13.5px] font-semibold op-badge op-row"><svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>See who looks, with Operator</Link>}
            </Card>
          )}

        </div>
      </div>
    </div>
  );
}

function describe(name: string, data: Record<string, unknown>, between: boolean): string {
  if (name === "job.disputed" && data.reason && between) return ` · ${String(data.reason)}`; // the poster's reason is the two sides' business
  if (name === "job.edited" && data.changed && typeof data.changed === "object") return ` · changed ${Object.keys(data.changed as object).join(", ")}`;
  if (name === "job.withdrawn" && data.reason) return ` · ${String(data.reason)}`;
  if (name === "job.cancelled") return ` · ${data.by === "both" ? "by both sides" : "by the poster"}${data.reason ? ` · ${String(data.reason)}` : ""}`;
  if (name === "job.reposted" && data.from) return ` · from ${String(data.from)}`;
  if (name === "job.handed_back" && data.reason) return `${data.takenBack ? " · taken back by the poster" : ""} · ${String(data.reason)}`;
  return "";
}
