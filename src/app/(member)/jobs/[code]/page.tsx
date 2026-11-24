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
import { jobByCode, historyOf, invitationFor, confirmationsOf, criterionTicksOf, isSaved, lookingNow, viewerPlan, acceptGateFor, situationFacts, invitationsOf, wireOffersOn, offersOf } from "@/modules/jobs/queries";
import { partiesOf, savedCount, settledByCodes, whereItSits, daysTo, offerersOf } from "@/modules/jobs/job-queries";
import { OfferBoard } from "@/modules/jobs/ui/job/OfferBoard";
import { Disagreement } from "@/modules/jobs/ui/job/Disagreement";
import { allFields } from "@/modules/companies/queries";
import { JobSituation } from "@/modules/jobs/ui/JobSituation";
import { StateStrip } from "@/modules/jobs/ui/StateStrip";
import { JobControls } from "@/modules/jobs/ui/JobControls";
import { JobThreads } from "@/modules/jobs/ui/JobThreads";
import { Card, Section, WhatIsLeft, TimelineH, Party, TickRow, JobRow, ProjectRoll, MoneyRoad, custodySentence, type Step } from "@/modules/jobs/ui/job/parts";
import { ClampText } from "@/modules/jobs/ui/job/ClampText";
import { PostFace } from "@/modules/jobs/ui/market/PostFace";
import { paysWords, vsTypical, LOCKED } from "@/modules/jobs/ui/market/words";
import { reportCompanyAction } from "@/app/_actions/moderation";
import { holdForJob, invoiceForJob } from "@/modules/money/queries";
import { canOpen, otherInThread } from "@/modules/messages/queries";
import { suppliersFor } from "@/modules/directory/queries";
import { PairLink } from "@/modules/pairs/ui/PairLink";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { Pill, Mono, DemoMark, Field, Textarea, Input, ButtonLink } from "@/ui/prim";
import { Label, H, Fig, Money, StateMark, Chip, Deplete, Clock, StackBar, stateHue } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { fiatWords, cardOn } from "@/core/rail-words";
import { withdrawAction, repostAction, saveTemplateAction, inviteAction, tickCriterionAction } from "@/app/_actions/jobs";
import { stateWord } from "@/ui/labels";
import { HISTORY } from "@/modules/jobs/history-words";
import { stepNote, stepWords } from "@/modules/projects/queries";
import { StepWhy } from "@/modules/projects/ui/StepWhy";
import { raiseRatings } from "@/modules/jobs/market-queries";
import { FundedMark } from "@/modules/jobs/ui/FundedMark";
import { Competition, CompetitionMark } from "@/modules/jobs/ui/job/Competition";
import { entriesFor } from "@/modules/jobs/competition-queries";
import { myAskOn } from "@/modules/jobs/ask-queries";
import { RaiseRatings, RiskWarning } from "@/modules/jobs/ui/job/RaiseRatings";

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

/** One job, laid out as the prototype's brick: a room in the state's hue with what is left before it pays, then the record of it
 *  on the left (done, price, threads, what happened, the two ticks, where it sits) and who and what next on the right. */
const PRIMARY = "jp-sheen relative overflow-hidden inline-flex items-center justify-center rounded-full bg-brand text-[#1b1420] hover:bg-brand-lo px-6 py-3 text-[15px] font-semibold";
const SECONDARY = "inline-flex items-center justify-center rounded-full px-6 py-3 text-[15px] font-semibold text-ink bg-sunk hover:bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)] transition-colors";

export default async function JobPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^J-[A-Z0-9]{2,8}$/i.test(code)) notFound();
  const actor = await viewer();
  const job = await jobByCode(code, actor);
  if (!job) {
    if (!actor) redirect(`/enter?to=${encodeURIComponent(`/jobs/${code}`)}`); // a members-only job, or none: a stranger meets the sign-in gate, not a dead end
    notFound();
  }
  const [history, invitation, confirmations, saved, hold, ticks] = await Promise.all([historyOf(job.id, actor), actor?.companyId ? invitationFor(job.id, actor.companyId) : null, confirmationsOf(job.id), isSaved(job.id, actor?.companyId ?? null), holdForJob(job.id), criterionTicksOf(job.id, actor)]);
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
  const ended = history.filter((e) => ["job.withdrawn", "job.handed_back", "job.expired"].includes(e.name)).at(-1)?.at ?? null;
  const canPost = actor ? allowed(actor, "job.poster", { companyId: job.company_id }) : { ok: false as const, why: "Sign in to act." };
  const mayPost = allowed(actor, "job.post", null); // a restricted company is not offered Re-post; the reason sits where the button was (27 R-4, spec 636)
  const suppliers = canPost.ok && job.state === "open" ? await suppliersFor(job.id, 10, actor) : [];
  if (actor?.companyId) await look({ jobId: job.id }, { actor }); // counted, never listed
  const [looking, typical, parties, sits, savedN, fields] = await Promise.all([viewerPlan(actor?.companyId).then((p) => (p?.features.look_counts ? lookingNow(job.id) : null)), typicalPrice(job.field_id, job.job_type_code, job.currency, actor), partiesOf({ posterId: job.company_id, holderId: job.holder_company_id }, actor), whereItSits(job.id, actor), savedCount(job.id), allFields()]); // looks: Operator and House (Plans p2 "How many people are viewing a brick")
  const step = await stepNote(job.id, actor);
  // a raise carries its ratings and the set risk warning (Pantara-Capital-Tab.pdf); rating needs the investor's company to have opened it
  const ratings = job.field_id === "CP" ? await raiseRatings(job.id, actor) : null;
  const canRate = !!ratings && !!actor?.companyId && !job.viewerIsPoster && allowed(actor, "company.act", null).ok && ratings.looked;
  const rateWhy = !ratings ? null : job.viewerIsPoster ? "Checked investors rate your raise here; you read what they say, without their names." : !actor?.companyId ? null : !ratings.looked ? "Rating is for investors who read the raise while it was open." : null;
  // the offers waiting on the poster, weighed in one place (pantara1 brick "N people have offered to fill this")
  const offers = job.viewerIsPoster && job.state === "open" && !job.holder_company_id ? (await offersOf(job.id, actor)).filter((o) => o.state === "proposed") : [];
  const offerStats = await offerersOf(offers.map((o) => o.by_company_id), job.field_id, actor); // a step of a project that waits on another, said to whoever could take it (QA D8)
  const comps = await settledByCodes(typical.sample.filter((c) => c !== job.code).slice(0, 6), actor);
  const tz = actor?.settings ?? DEFAULT_FMT;
  const when = (d: Date | null) => d ? fmtDateTime(d, tz) : null;
  const day = (d: Date | null) => d ? fmtDate(d, tz) : null;
  const overdue = job.deadline && job.deadline < new Date() && ["open", "accepted", "delivered"].includes(job.state); // the same rule as the work list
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
  const live = ["open", "accepted", "delivered"].includes(job.state);
  const holder = job.holder_name ?? "the holder";
  // a direct offer is seen by the two sides and the companies it was offered to, whatever its stored visibility (design/22 C6)
  const visibleTo = job.direct ? "the poster and the companies it was offered to" : job.visibility === "public" ? "everyone" : job.visibility === "members" ? "members" : job.society_name ? `the members of ${job.society_name}` : "one society";
  const room = job.visibility === "society" && job.society_slug ? { name: job.society_name!, href: `/societies/${job.society_slug}` } : null; // pantara1's society chip
  const days = job.deadline ? daysTo(job.deadline) : null;

  // ── what is left before it pays, at the door: every criterion, the delivery, the two ticks, the release ──
  const holderName = () => job.holder_name ?? "the holder";
  // nobody holds an open job, so its rows wait on nobody nameable: said as pantara1's "unclaimed", not "waits on nobody yet"
  const waitsOnHolder = (name: string | null) => (name ? { who: name } : { say: "nobody has taken it" });
  // a decided dispute has nothing left to tick: what remains is the operator's confirmation, said in the money road (verify C/D)
  const listLeft = !decided && (["open", "accepted", "delivered"].includes(job.state) || (job.state === "confirmed" && moneyShown));
  // each criterion carries a tick from each side; it is met when both have ticked it (a confirmation ticks every one on its side)
  const tickOf = (i: number, companyId: string | null) => ticks.find((t) => t.criterion === i && t.by_company_id === companyId) ?? null;
  const crit = job.criteria.map((c, i) => ({ text: c.text, holder: tickOf(i, job.holder_company_id), poster: tickOf(i, job.company_id) }));
  const met = crit.filter((c) => (c.holder && c.poster) || closedTicks).length;
  const mySide = job.viewerIsHolder ? "holder" : job.viewerIsPoster ? "poster" : null;
  const canTick = !!mySide && !iConfirmed && !!actor && allowed(actor, "company.act", null).ok && (job.state === "delivered" || (mySide === "holder" && job.state === "accepted"));
  const left = [
    // the money comes first: nothing is held, so nothing can be released, until it is in; a job ticked before it was paid in still waits on it (27 M-1)
    ...(moneyShown && hold && hold.state !== "cancelled" ? [{ key: "f", label: sentSaid ? "The transfer the poster says is sent arrives" : "The poster pays the money in", done: hold.state !== "pending", who: sentSaid ? "an operator" : job.poster_name }] : []),
    // one line for the criteria here; each one, with each side's tick, is listed once under What counts as done
    ...(crit.length ? [{ key: "c", label: <><a className="underline" href="#done">Criteria met by both sides</a> · {met} of {crit.length}</>, done: met === crit.length, ...waitsOnHolder(crit.some((c) => !c.holder) ? job.holder_name : crit.some((c) => !c.poster) ? job.poster_name : null) }] : []),
    { key: "d", label: "The holder marks it delivered", done: !!job.delivered_at, ...waitsOnHolder(job.holder_name) },
    { key: "h", label: "The holder ticks that it was delivered as agreed", done: !!holderTick, ...waitsOnHolder(job.holder_name) },
    { key: "p", label: "The poster ticks that it is done", done: !!posterTick, who: job.poster_name },
    // both ticks release the hold at once; what is left is the operator's confirmation into the holder's balance, said as that (26 C-10:
    // "1 thing left" stood over a list whose every line read done, beside "Released £1,170")
    ...(moneyShown ? [hold?.releasePending ? { key: "r", label: `An operator confirms the released money into ${possessive(holderName())} balance`, done: job.state === "paid", who: "an operator" } : { key: "r", label: "The held money is released", done: job.state === "paid" || !!hold?.rail_release_ref, say: "on both ticks" }] : []),
  ];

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
  const rest = job.price - upfront;
  // the shape of the payment beside the figure, in pantara1's words: what comes on signing and what after; how the hold works is under The price
  const payLine = !holdsFunds ? (upfront > 0n ? `${fmt(upfront, job.currency)} up front, the rest after · paid outside Pantara, as agreed` : "Paid outside Pantara, as agreed")
    // an up-front share is the agreed term; held money is not released early yet, so it is never said as paid on signing (walkthrough 2026-10-23)
    : upfront > 0n ? `${fmt(upfront, job.currency)} agreed up front · all ${fmt(job.price, job.currency)} held until you both tick it` : `Nothing up front · all ${fmt(job.price, job.currency)} after the work`;
  // the take rate as the poster's form says it (Take-Rate §3 display): on a held fiat job only; a raise, a job paid outside and a USDC
  // escrow job carry other terms
  // paid outside, the fee is still the poster's: Pantara invoices it when the job is taken (Take-Rate §5.8, money/owed.ts)
  const feeLine = job.field_id === "CP" || job.price <= 0n ? null
    : !holdsFunds ? (job.viewerIsPoster ? `Pantara's fee, ${fmt(takeRate(job.price), job.currency)}, is invoiced to you when it is taken` : `Worker receives ${fmt(job.price, job.currency)} from the poster; Pantara's fee is the poster's`)
    : job.paymentTerms.kinds.some((k) => k !== "usdc") ? (job.viewerIsPoster ? takeRateSays(job.price, job.currency) : `Worker receives ${fmt(job.price, job.currency)}; Pantara's fee is paid by the poster on top`) : null;
  const kinds = job.paymentTerms.kinds.map((k) => KIND[k] ?? k).join(" or ");
  const heldNow = hold && ["held", "frozen"].includes(hold.state) ? hold.amount : 0n;
  const releasedNow = hold && ["released", "split"].includes(hold.state) ? BigInt(hold.payee_minor ?? hold.amount) : 0n;
  const outstanding = !hold ? job.price : hold.state === "pending" ? hold.amount : 0n;

  // ── whether the terms moved since posting: edits of the price or the date, and (for the two sides) a counter-offer agreed ──
  const val = (k: string, v: unknown) => v === null || v === undefined || v === "" ? "none" : k === "price" && /^\d+$/.test(String(v)) ? fmt(String(v), job.currency) : k === "deadline" ? (day(new Date(String(v))) ?? String(v)) : String(v);
  const moves = history.flatMap((e): { key: string; tag: string; from: string | null; to: string; at: string | null }[] => {
    const data = (e.data ?? {}) as { changed?: Record<string, { from: unknown; to: unknown }>; decision?: string; price?: string; deadline?: string | null };
    if (e.name === "job.edited" && data.changed) return (["price", "deadline"] as const).filter((k) => data.changed![k]).map((k) => ({ key: `${e.id}${k}`, tag: k === "price" ? "price changed" : "date moved", from: val(k, data.changed![k]!.from), to: val(k, data.changed![k]!.to), at: day(e.at) }));
    if (e.name === "job.counter_decided" && data.decision === "accepted" && seeBetween) return [{ key: e.id, tag: "counter-offer", from: null, to: `${data.price ? fmt(data.price, job.currency) : "same price"}${data.deadline ? `, by ${day(new Date(data.deadline))}` : ""}`, at: day(e.at) }];
    return [];
  });

  // ── who it waits on, said once ──
  const waitingOn = job.state === "open" ? "A company to accept it. Nobody has taken it, so there is no tick to wait for."
    : job.state === "accepted" ? (sentSaid ? "An operator to see the transfer arrive" : seeMoney && hold?.state === "pending" ? `${job.poster_name} to fund the hold` : `${holder} to deliver`)
    : job.state === "delivered" ? (!holderTick && !posterTick ? "Both sides' ticks" : !holderTick ? `${possessive(holder)} tick` : `${possessive(job.poster_name)} tick`)
    : job.state === "confirmed" && unpaid ? (sentSaid ? "An operator to see the transfer arrive; it is released as soon as it does" : `${job.poster_name} to pay the money in; it is released as soon as it arrives`)
    : job.state === "confirmed" && moneyShown ? "The held money to reach the holder"
    : job.state === "disputed" ? "An operator to decide the dispute"
    : null;


  // ── what happened, and when: the five steps, then how it left the road if it did ──
  const takenNote = !seeMoney ? "A company accepted it." : job.paymentTerms.hold === "on_accept" ? "A company accepted it. Accepting asks the poster to fund the hold, and the clock runs to the deadline."
    : job.paymentTerms.hold === "on_post" ? (hold && hold.state !== "pending" && hold.state !== "cancelled" ? "A company accepted it. The money was held from posting." : "A company accepted it. The terms hold the money from posting, and it is not paid in yet.") /* a re-post makes its own hold, which may still be unfunded (27 S-3) */ : "A company accepted it. No money is held through Pantara.";
  const steps: Step[] = [
    { label: "Posted", at: day(job.posted_at), who: job.poster_name, note: `Visible to ${visibleTo}.`, done: !!job.posted_at, state: "open" },
    { label: "Taken", at: day(job.accepted_at), who: job.holder_name, note: takenNote, done: !!job.accepted_at, state: "accepted" },
    { label: "Delivered", at: day(job.delivered_at), who: job.holder_name, note: "The holder marks it delivered. This releases nothing on its own.", done: !!job.delivered_at, state: "delivered" },
    decided
      ? { label: "Decided by an operator", at: day(decided.at), who: "Pantara", note: seeMoney ? `The dispute was decided: ${(decided.data as { noMoney?: boolean } | null)?.noMoney ? ((decided.data as { decision?: string }).decision === "release" ? "the holder's account stands; nothing was held" : "the poster's account stands; nothing was held") : String((decided.data as { decision?: string } | null)?.decision ?? "")}. ${String((decided.data as { reason?: string } | null)?.reason ?? "")}`.trim() : "An operator decided a dispute between the two sides.", done: true, state: "confirmed", tick: false }
      : { label: "Confirmed", at: day(job.confirmed_at), who: confirmations.map((c) => c.name).join(" and ") || null, note: "Both sides confirm against the criteria. Two ticks close the job, and that is what writes the record.", done: !!job.confirmed_at, state: "confirmed", tick: true },
    ...(moneyShown ? [{ label: "Settled", at: day(job.paid_at), who: job.holder_name, note: "The held money reaches the holder.", done: !!job.paid_at, state: "paid" }] : []),
    ...(!ON_ROAD.has(job.state) ? [{ label: STATE_LABEL[job.state] ?? job.state, at: day(job.state === "disputed" ? facts.disputedAt : ended), who: job.state === "disputed" ? facts.disputedBy : null, note: job.state === "disputed" ? (!seeMoney ? "An operator decides the dispute; both sides are told." : heldNow > 0n ? "An operator decides: release, refund or split; both sides are told." : "An operator decides whose account of the work stands; both sides are told.") : job.state === "expired" ? "The deadline passed with nobody holding it." : job.state === "handed_back" ? (facts.takenBack ? "The poster took it back: it was not delivered." : "The holder gave it back.") : "The poster took it down.", done: true, state: job.state }] : []),
  ];

  // ── the money's road, drawn across under The price: held money and its release to the two sides; to anyone else the road the work
  //    walks to its two ticks (whether money is held is the two sides' business: 26 C-9) ──
  const agreed: Step = { label: "Price agreed", at: day(job.posted_at), who: null, note: `${fmt(job.price, job.currency)}${upfront > 0n ? `, ${job.paymentTerms.upfrontPct}% up front` : ", nothing up front"}.`, done: !!job.posted_at, state: "open" };
  const heldSeen = !!hold && !["pending", "cancelled"].includes(hold.state);
  const payRoad: Step[] = moneyShown ? [
    agreed,
    { label: job.paymentTerms.hold === "on_post" ? "Held from posting" : "Held on acceptance", at: null, who: null, note: hold?.state === "pending" ? (hold.payer_sent_at ? "Said to be sent; an operator confirms it arrived." : "Not paid in yet.") : "Pantara holds it; neither side can move it alone.", done: heldSeen, state: "accepted" },
    { label: "Delivered", at: day(job.delivered_at), who: job.holder_name, note: "Delivery releases nothing on its own.", done: !!job.delivered_at, state: "delivered" },
    { label: "Both tick", at: day(job.confirmed_at), who: null, note: "Two ticks against the criteria release it.", done: !!job.confirmed_at, state: "confirmed", tick: true },
    { label: "Paid to the holder", at: day(job.paid_at), who: job.holder_name, note: hold?.releasePending ? "Released; an operator confirms it into their balance." : "The held money reaches them, less the fee.", done: job.state === "paid", state: "paid" },
  ] : [
    agreed,
    { label: "Taken", at: day(job.accepted_at), who: job.holder_name, note: "A company accepts it on these terms.", done: !!job.accepted_at, state: "accepted" },
    { label: "Delivered", at: day(job.delivered_at), who: job.holder_name, note: "The holder marks it delivered.", done: !!job.delivered_at, state: "delivered" },
    { label: "Both tick", at: day(job.confirmed_at), who: null, note: "Two ticks against the criteria close it.", done: !!job.confirmed_at, state: "confirmed", tick: true },
    holdsFunds
      ? { label: "Released to the holder", at: null, who: null, note: "How the money stands is shown to the two sides.", done: false, state: "paid" }
      : { label: "Settled outside Pantara", at: null, who: null, note: "The two sides pay it directly, as agreed; Pantara does not see it.", done: closedTicks, state: "paid" },
  ];
  const vs = vsTypical(job.price, job.currency, typical);
  const pays = paysWords(job.paymentTerms, !!sits?.project);

  return (
    <div className="job-page grid gap-10 pt-2 min-w-0">
      <div className="grid gap-3 min-w-0">
        {/* the way back, said plainly: a job is read from the market, and the market is one press away */}
        <Link href="/market" className="justify-self-start inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:underline"><span aria-hidden>←</span> Market</Link>
        {/* the door (2026-11-09): the job's own card as the Market draws it, beside the brief in full; who is on it and the price, the
            clock and the one move at the right. Drawn on the theme's own surfaces, so it reads at night and in the light theme */}
        <section id="job" aria-labelledby="job-title" className="grid gap-4 min-w-0">
          <div className="jp-top flex gap-2.5 flex-wrap items-center">
            {decided ? <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold bg-sunk text-ink-2">Decided by an operator</span> : ON_ROAD.has(job.state) ? <StateStrip state={shownState} holdsFunds={moneyShown} noHold={false} className="" /> : <StateMark state={shownState} />}
            <Chip href={`/market?field=${job.field_id}`} hue={fieldHue}>{job.field_name}</Chip>
            {room && <Chip href={room.href}>{room.name}</Chip>}
            {job.job_type_code && !job.job_type_name && <span title={job.job_type_name ?? undefined} className="inline-flex items-center min-h-8 px-3.5 rounded-full font-mono text-[11.5px] font-semibold whitespace-nowrap bg-sunk text-ink-2">{job.job_type_code}</span>}
            {job.job_type_name && <span className="inline-flex items-center min-h-8 px-3.5 rounded-full text-[13px] font-semibold bg-sunk text-ink-2">{job.job_type_name}</span>}
            {/* Funded (Take-Rate §6): the whole price paid in and held before anyone starts; a competition (0081) is entered, never accepted */}
            {job.state === "open" && hold?.state === "held" && <FundedMark size="md" />}
            {competing && <CompetitionMark size="md" />}
            {job.demo && <DemoMark />}{/* a demonstration row says so on its own page too (demo=true rule) */}
          </div>
        </section>
      </div>

      {/* on a phone the two columns dissolve into one list, so the move this reader came to make can sit under the door, not below
          the whole record (audit: "on phone the right column, offer board included, comes after the whole left column") */}
      <div className="grid lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] gap-8 items-start min-w-0">
        <div className="grid gap-10 min-w-0 max-lg:contents">
          {/* the job's own card and its brief, first in the record's column (on a phone, first of all) */}
              <div className="mk-lift rounded-[28px] bg-surface p-3 md:p-4 grid md:grid-cols-[minmax(0,340px)_minmax(0,1fr)] gap-5 min-w-0 max-lg:-order-2 jp-in jp-in-l">
                <div className="rounded-[22px] overflow-hidden min-w-0">
                  <PostFace cardBg={job.card_bg} code={job.code} hue={fieldHue} fieldId={job.field_id} fieldName={job.field_name ?? job.field_id} title={job.title}
                    tag={<span title={sits?.project ? `Part of ${sits.project.title}` : "Not part of a project"}>{sits?.project ? "Project job" : "Solo job"}</span>}
                    locked={job.state === "open" ? null : decided ? "Decided" : LOCKED[shownState] ?? STATE_LABEL[shownState] ?? shownState}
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
                <div className="grid gap-3 content-start min-w-0 md:py-2 md:pr-2">
                  <Mono className="font-semibold">{job.code}</Mono>
                  <h1 id="job-title" className="sr-only">{job.title}</h1>
                  <Label>The brief</Label>
                  {job.description ? <ClampText text={job.description} lines={6} className="text-[15px] leading-[1.6] text-ink-2" /> : <p className="text-[14px] text-ink-3">No brief was written. The checks under What counts as done say what done means.</p>}
                  {job.withdrawn_reason && !decided && <p className="text-[13px]"><b>{job.state === "handed_back" ? "Handed back" : "Withdrawn"}:</b> {job.withdrawn_reason}</p>}
                  {/* an open job's next move is the price panel's (Take it, or propose a different offer); every later state still says where it stands */}
                  {job.state !== "open" && <JobSituation job={{ ...job, state: shownState }} hold={seeMoney ? hold : null} tz={tz} signedIn={!!actor} waitsOnStep={!!step} canAct={!!actor && allowed(actor, "company.act", null).ok} needsCheck={!!acceptGate && !acceptGate.ok && !!acceptGate.identityOnly} blocked={(!!acceptGate && !acceptGate.ok) || (!!step && job.state === "open")} facts={{ ...facts, offeredTo, wireOffers, invoiceNumber: seeMoney ? invoice?.number ?? null : null, iConfirmed, posterTicked: !!posterTick, holderTicked: !!holderTick, confirmedBy: confirmations.map((c) => c.name), endedAt: ended, decided: decided ? { decision: String((decided.data as { decision?: string } | null)?.decision ?? ""), reason: String((decided.data as { reason?: string } | null)?.reason ?? "") } : null }} />}
                  {step && job.state === "open" && !job.viewerIsPoster && <StepWhy n={step} />}
                  {cutFrom && <p className="text-[13px]">Agreed in your conversation{cutWith ? ` with ${cutWith.name}` : ""} · <Link className="underline" href={`/inbox/${cutFrom}`}>open the thread</Link></p>}
                  {job.room_id && (job.viewerIsPoster || job.viewerIsHolder) && <p className="text-[13px]"><Link className="underline" href={`/inbox/${job.room_id}`}>Open the room with {job.viewerIsPoster ? job.holder_name : job.poster_name}</Link> · {job.state === "handed_back" ? "it stays open for what was said; they no longer hold the job" : "it opened on acceptance, with both parties"}</p>}
                  {job.holder_handle && (job.viewerIsPoster || job.viewerIsHolder) && <p className="text-[13px]"><PairLink handle={job.viewerIsPoster ? job.holder_handle! : job.poster_handle} /></p>}
                </div>
              </div>

          {/* a competition's entries, and a raise's risk warning and ratings: each rises in like the sections under it */}
          {comp && <div className="jp-rise min-w-0"><Competition job={job} e={comp} funded={hold?.state === "held" || hold?.state === "released"} open={compOpen} closed={!compOpen} gate={sayOnce(actor ? allowed(actor, "company.act", null) : { ok: false, why: "Sign in to act." })} canEnter={enterGate ?? null} tz={tz} /></div>}
          {ratings && <div className="jp-rise grid gap-4 min-w-0"><RiskWarning /><RaiseRatings jobId={job.id} ratings={ratings} canRate={canRate} why={rateWhy} tz={tz} hue={sh.solid} /></div>}
          <Section className="jp-rise">
            <span id="done" className="block scroll-mt-20" aria-hidden /><H level={2}>What counts as done</H>
            <Card className="grid gap-4">
              <div className="flex items-center gap-4 flex-wrap">
                <span className="inline-flex items-baseline gap-2"><Fig value={met} size={32} tone="var(--color-verified-deep)" /><span className="text-[15px] text-ink-3">of {job.criteria.length} met by both sides</span></span>
                {job.criteria.length > 0 && <StackBar className="flex-1 min-w-[140px]" legend={false} total={job.criteria.length} parts={[{ label: "met", value: met, hue: "var(--color-verified)" }, { label: "open", value: job.criteria.length - met, hue: "var(--color-sunk)" }]} />}
              </div>
              {job.criteria.length === 0 ? <p className="text-[13px] text-ink-3">No criteria were written. Both sides confirm against the description.</p>
                : <p className="text-[13px] text-ink-2 leading-[1.5]">Both sides tick each criterion. Money moves only when both sides confirm.</p>}
              {job.criteria.length > 0 && (
                <ol className="grid gap-2.5" aria-label="Criteria and each side's tick">
                  {crit.map((c, i) => {
                    const mine = mySide === "holder" ? c.holder : mySide === "poster" ? c.poster : null;
                    const mark = (t: typeof c.holder, who: string) => <span className="inline-flex flex-wrap items-center gap-x-1 min-w-0 text-[11.5px] font-semibold" style={{ color: t || closedTicks ? "var(--color-verified-deep)" : "var(--color-ink-3)" }}><span aria-hidden>{t || closedTicks ? "✓" : "○"}</span>{who}{t ? <span className="font-normal text-ink-3 whitespace-nowrap">· {t.person ? `${t.person}, ` : ""}{day(t.at)}</span> : closedTicks ? null : <span className="font-normal">· not yet</span>}</span>;
                    return (
                      <li key={i} className="grid gap-3 rounded-[18px] bg-sunk p-4">
                        <div className="flex gap-3 items-start">
                          {(() => { const done = (c.holder && c.poster) || closedTicks; return <span aria-hidden className="grid place-items-center w-8 h-8 rounded-full font-mono text-[13px] font-bold shrink-0" style={done ? { background: "var(--color-verified)", color: "#fff" } : { background: "var(--color-surface)", color: "var(--color-ink-2)", boxShadow: "inset 0 0 0 1.5px var(--color-line)" }}>{done ? "✓" : i + 1}</span>; })()}
                          <div className="grid gap-1 min-w-0 pt-0.5">
                            <span className="text-[15px] font-semibold leading-[1.45] break-words">{c.text}</span>
                            <span className="text-[12px] text-ink-3">{(c.holder && c.poster) || closedTicks ? "Met: both sides ticked it" : c.holder || c.poster ? "One side has ticked it" : "Not ticked by either side yet"}</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pl-11">
                          {mark(c.holder, holder)}{mark(c.poster, job.poster_name)}
                          {canTick && (
                            <ActForm action={tickCriterionAction} submit={mine ? "Untick" : "Tick on my side"} tone={mine ? "quiet" : "line"} follow={false} className="ml-auto">
                              <input type="hidden" name="jobId" value={job.id} /><input type="hidden" name="criterion" value={i} /><input type="hidden" name="on" value={mine ? "0" : "1"} />
                            </ActForm>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Card>
          </Section>

          <Section className="jp-rise">
            <H level={2}>The price</H>
            <Card className="grid gap-5">
              {/* the money's road, step by step, with where it stands now */}
              <TimelineH steps={payRoad} label="How the money moves" />
              <div className="grid gap-1.5 border-t border-line pt-4">
                {upfront > 0n && <div className="flex justify-between gap-3 text-[13px]"><span><b>Up front</b> · {job.paymentTerms.upfrontPct}%, as agreed</span><Money minor={upfront} currency={job.currency} size={14} /></div>}
                <div className="flex justify-between gap-3 text-[13px]"><span><b>{holdsFunds ? "On both ticks" : "As agreed"}</b> · {holdsFunds ? "against every criterion" : "paid outside Pantara"}</span><Money minor={rest} currency={job.currency} size={14} /></div>
              </div>
              {seeMoney && <div className="grid gap-2"><Label>Where the money is</Label><MoneyRoad hold={hold} holds={holdsFunds} jobState={job.state} poster={job.poster_name} holder={holder} invoice={invoice?.number ?? null} ticks={{ poster: !!posterTick, holder: !!holderTick }} /></div>}
              {holdsFunds && seeMoney && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-[2px] rounded-[14px] overflow-hidden">
                  {[{ k: "Held", v: heldNow, note: "held now" }, { k: hold?.releasePending ? "Being released" : "Released", v: releasedNow, note: hold?.releasePending ? "to the holder after the fee; an operator confirms it" : "to the holder" }, { k: "Outstanding", v: outstanding, note: hold?.state === "pending" ? (hold.payer_sent_at ? "said to be sent, not arrived" : "not funded yet") : "promised, not held" }].map((x) => (
                    <div key={x.k} className="grid gap-0.5 px-4 py-3.5" style={{ background: x.v > 0n ? "var(--color-sunk)" : "transparent" }}>
                      <Label>{x.k}</Label>
                      <Money minor={x.v} currency={job.currency} size={20} tone={x.v > 0n ? "var(--color-ink)" : "var(--color-ink-3)"} />
                      <span className="text-[11.5px] text-ink-3">{x.note}</span>
                    </div>
                  ))}
                </div>
              )}
              {holdsFunds && !seeMoney && <p className="text-[13px] text-ink-3">How the money stands is shown to the two sides.</p>}
              <ul className="text-[13.5px] grid gap-1">
                <li>Funds {job.paymentTerms.hold === "none" ? "are not held through Pantara" : job.paymentTerms.hold === "on_post" ? "held from posting" : "held when accepted"}.</li>
                <li>Paid in {job.paymentTerms.kinds.map((k) => KIND[k] ?? k).join(", ")}.</li>
                {job.paymentTerms.upfrontPct > 0 && <li>{job.paymentTerms.upfrontPct}% up front.</li>}
                {hold && seeMoney && <li>Hold: {fmt(hold.amount, hold.currency)} · {hold.state === "split" ? `split: ${fmt(BigInt(hold.payee_minor ?? 0), hold.currency)} to the payee, the rest back${hold.releasePending ? ", release pending" : ""}` : hold.state === "refunded" ? (hold.rail_release_ref ? "refunded to the payer" : "refund owed to the payer; an operator sends it and both sides are told") : hold.releasePending ? "release pending" : stateWord("hold_prose", hold.state)}{hold.decision_reason && <> · {hold.decision_reason}</>}{hold.rail_ref && hold.rail !== "stripe" && (hold.state === "held" || hold.state === "pending") && <> · reference <Mono>{hold.rail_ref}</Mono></>}{hold.state === "pending" && hold.payer_sent_at ? <> · {job.viewerIsPoster ? "you said it is sent" : "the payer says it is sent"}; an operator confirms it arrived</> : hold.state === "pending" && job.viewerIsPoster && <> · <Link className="underline" href="/money#fund">{saysItIsSent(hold) ? "say it is sent" : "fund it"}</Link></>}</li>}
                <li>Visible to {visibleTo}.</li>
              </ul>
            </Card>
            <Card tone="sunk" className="grid gap-2">
              <Label tone={moves.length ? "var(--color-disputed-deep)" : undefined}>{moves.length ? "The terms have moved since it was posted" : "The terms have not moved"}</Label>
              {moves.length === 0 ? <p className="text-[13px] text-ink-3">{job.posted_at ? `Posted ${day(job.posted_at)} at this price${job.deadline ? " and this date, and neither has" : ", and it has not"} been changed since.` : "Not posted yet."}</p>
                : moves.map((m) => (
                  <div key={m.key} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 items-baseline">
                    <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-bold uppercase tracking-[0.06em] bg-disputed-room text-disputed-deep">{m.tag}</span>
                    <span className="text-[13px] flex gap-2 flex-wrap items-baseline">{m.from !== null && <><span className="line-through text-ink-3">{m.from}</span><span aria-hidden className="text-ink-3">→</span></>}<b>{m.to}</b><span className="text-[11.5px] text-ink-3">{m.at}</span></span>
                  </div>
                ))}
            </Card>
            {moneyShown && ( /* custody is the two sides' business (26 C-9) */
              <Card tone="sunk" className="grid gap-2.5">
                <div className="flex justify-between gap-3 flex-wrap items-center">
                  <Label>Custody{hold && seeMoney ? ` · ${stateWord("rail", hold.rail)}` : ""}</Label>
                  {hold && seeMoney && <span className="inline-flex items-center gap-1.5 min-h-7 px-3 rounded-full bg-surface text-[12.5px] font-semibold"><span aria-hidden className="w-[3px] h-[10px] rounded-[2px]" style={{ background: heldNow > 0n ? "var(--color-open)" : "var(--color-verified)" }} /><Money minor={hold.amount} currency={hold.currency} size={12.5} /> {hold.releasePending ? "release pending" : stateWord("hold", hold.state).toLowerCase()}</span>}
                </div>
                <p className="text-[13px] text-ink-2 leading-[1.5]">{custodySentence(hold && hold.state !== "pending" ? hold.rail : null, job.currency, cardOn())}</p>
              </Card>
            )}
          </Section>

          {(job.state === "disputed" || decided) && (
            <Disagreement raisedBy={facts.disputedBy} against={holder} at={day(facts.disputedAt)} outside={!seeBetween}
              reason={seeBetween ? String((disputedEv?.data as { reason?: string } | null)?.reason ?? "") || null : null}
              decided={decided ? { decision: String((decided.data as { decision?: string } | null)?.decision ?? ""), reason: String((decided.data as { reason?: string } | null)?.reason ?? ""), at: day(decided.at), noMoney: !!(decided.data as { noMoney?: boolean } | null)?.noMoney } : null}
              held={!!hold && !["pending", "cancelled"].includes(hold.state)} roomHref={party && job.room_id ? `/inbox/${job.room_id}` : null} />
          )}

          <div id="threads" className="grid gap-10 scroll-mt-24">
            <JobThreads job={job} actor={actor} tz={tz} />
          </div>

          <Section id="timeline" className="jp-rise">
            <H level={2}>What happened, and when</H>
            <TimelineH steps={steps} label="What happened, and when" />
            {!["handed_back", "withdrawn", "expired"].includes(job.state) && ( // ended without delivery: there is nothing left to tick
            <Card className="grid gap-1">
              <div className="flex justify-between items-center gap-3 pb-1">
                <Label>Two ticks close this</Label>
                <span className="text-[12px] text-ink-3 tabular-nums">{confirmations.length} of 2 ticked</span>
              </div>
              {job.holder_name ? (
                <div className="grid">
                  <TickRow name={job.holder_name} role="the holder" ticked={!!holderTick} at={holderTick ? day(holderTick.at) : null} says="it was delivered as agreed" note={holderTick?.note} />
                  <TickRow name={job.poster_name} role="the poster" ticked={!!posterTick} at={posterTick ? day(posterTick.at) : null} says="it is done" note={posterTick?.note} />
                </div>
              ) : <p className="text-[13px] text-ink-3 py-2">Nobody holds it yet, so there is no tick to give.</p>}
              {confirmations.length > 0 && <p className="text-[13px] pt-1">Confirmed by {confirmations.map((c) => c.name).join(" and ")}.</p>}
              <details className="border-t border-line pt-3 mt-1 text-[13px]">
                <summary className="cursor-pointer font-semibold">If you do not agree</summary>
                <p className="mt-2 text-ink-2 leading-[1.5]">Before delivery the holder can hand it back, with the reason on the record; that is not a failure before delivery. Once it is delivered, the poster can dispute it against the criteria instead of confirming. An operator then decides: release, refund or split, and both sides are told.</p>
              </details>
            </Card>
            )}
          </Section>

          {sits?.project && ( /* pantara1 draws Where it sits only for a job that belongs to something; a lone job has nothing to place */
            <Section className="jp-rise">
              <H level={2} sub={`Part of ${sits.project.title}, which is ${sits.project.done} of ${sits.project.total} closed.`}>Where it sits</H>
              <ProjectRoll code={sits.project.code} title={sits.project.title} jobs={sits.project.jobs} at={sits.project.at} total={sits.project.total} done={sits.project.done} />
              <div className="grid gap-5">
                  <div className="grid gap-2.5">
                    <Label tone={sits.beforeOpen > 0 ? "var(--color-delivered-deep)" : undefined}>{sits.before.length ? (sits.beforeOpen > 0 ? "Must close before this can start" : "Closed before this could start") : "Nothing comes first"}</Label>
                    {sits.before.length === 0 ? <p className="text-[13px] text-ink-3">It can be taken the moment somebody wants it.</p> : sits.before.map((d) => <JobRow key={d.code} j={d} />)}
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
                  <ul className="grid gap-2 text-[13px]">{suppliers.map((s) => <li key={s.id} className="flex items-center gap-2 flex-wrap"><Link className="underline" href={`/record/${s.handle}`}>{s.name}</Link> · {s.n} delivered{s.same_type > 0 && <>, {s.same_type} of this type</>}{s.score !== null && <> · score {s.score}</>}{s.available && <Pill>available</Pill>}<ActForm action={inviteAction} submit="Offer it to them" tone="line" follow={false}><input type="hidden" name="jobId" value={job.id} /><input type="hidden" name="companyId" value={s.id} /></ActForm></li>)}</ul>
                )}
              </Card>
            </Section>
          )}

          {/* the job's record of events, who and when (SPEC §Posting · 7, U5): an edit says "the history shows it", so it must (review of #36) */}
          <Section className="jp-rise">
            <H level={2} sub="Every event on this job, with when and who.">History</H>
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
                <Card className="mk-lift grid gap-4">
                  <Label>Who is on it</Label>
                  <Party label="Posted by" name={job.poster_name} handle={job.poster_handle} score={parties.poster.score} confirmed={parties.poster.confirmed} face={parties.poster.face} />
                  {job.holder_name && job.holder_handle && parties.holder ? <Party label={job.state === "handed_back" && !decided ? "Handed back by" : "Taken by"} name={job.holder_name} handle={job.holder_handle} score={parties.holder.score} confirmed={parties.holder.confirmed} face={parties.holder.face} />
                    : <div className="grid gap-1"><Label>Taken by</Label><span className="text-[13px] text-ink-3">Nobody has taken it</span></div>}
                  {waitingOn ? <div className="grid gap-1"><Label>Waiting on</Label><span className="text-[13px] text-ink-3">{waitingOn}</span></div>
                    : decided ? <div className="grid gap-1"><Label>Closed by</Label><span className="text-[13px]">An operator&apos;s decision on the dispute</span></div>
                    : closedTicks ? <div className="grid gap-1"><Label>Closed by</Label><span className="text-[13px] text-verified-deep">Both parties ticked it</span></div> : null}
                  {/* reporting a job reports its poster, with the job's code as the evidence: an operator reads it (moderation.reportCompany) */}
                  {actor?.companyId && !job.viewerIsPoster && (
                    <details className="group border-t border-line pt-3 text-[13px]">
                      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden inline-flex items-center gap-1.5 font-semibold text-ink-2 hover:text-ink">
                        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></svg>Report this job
                      </summary>
                      <ActForm gate={allowed(actor, "company.act", null)} action={reportCompanyAction} submit="Send the report" tone="line" follow={false} className="grid gap-2 mt-2.5">
                        <input type="hidden" name="companyId" value={job.company_id} /><input type="hidden" name="evidence" value={`Job ${job.code}: ${job.title}`} />
                        <Field label="What is wrong with it"><Textarea name="reason" rows={3} minLength={10} maxLength={2000} required /></Field>
                        <p className="text-[12px] text-ink-3">The report names {job.poster_name} and this job. An operator reads it, and you are told when it is decided.</p>
                      </ActForm>
                    </details>
                  )}
                </Card>

                <aside className="mk-lift rounded-[24px] bg-surface p-5 md:p-6 grid gap-4 min-w-0" aria-label="The price, the clock and what is left">
                  <div className="grid gap-1" data-price={job.price.toString()}>
                    <Money minor={job.price} currency={job.currency} size={40} weight={800} className="font-display" />
                    <span className="text-[13px] text-ink-2">Paid in {kinds}</span>{/* a bare "USDC" under "$232k" read as the price's own unit (2026-10-23) */}
                    {feeLine && <span className="text-[12.5px] text-ink-2">{feeLine}</span>}{/* who pays Pantara's fee (Take-Rate §3, §5.8) */}
                  </div>
                  <span className={clsx("inline-flex items-center rounded-full px-3 py-1.5 text-[13px] font-semibold max-w-full justify-self-start", upfront > 0n ? "bg-brand text-[#1b1420]" : "bg-sunk text-ink-2")}>{payLine}</span>
                  {job.deadline ? (
                    <div className="grid gap-1.5">
                      {live && <Deplete from={job.accepted_at ?? job.posted_at} to={job.deadline} height={8} hue={sh.solid} />}
                      <span className="text-[12.5px] text-ink-2">
                        {live ? <><Clock to={job.deadline} fallback={days! >= 0 ? `${days} ${days === 1 ? "day" : "days"} left` : `${-days!} ${days === -1 ? "day" : "days"} past the deadline`} /> · due {when(job.deadline)}</> : <>{job.delivered_at ? `Delivered ${day(job.delivered_at)} · was due` : "Was due"} {day(job.deadline)}</> /* off the road the clock says nothing; when it was due and delivered does */}{overdue && <Pill className="ml-1">overdue</Pill>}
                      </span>
                    </div>
                  ) : <span className="text-[12.5px] text-ink-2">No deadline. It stays open until it is taken or withdrawn.</span>}
                  {primary && (primary.href.startsWith("#") ? <JumpLink href={primary.href as `#${string}`} className={clsx(PRIMARY, "w-full")}>{primary.label}</JumpLink> : <Link href={primary.href} className={clsx(PRIMARY, "w-full")}>{primary.label}</Link>)}
                  {/* the other answer to an open job: take it on different terms (JobControls #counter, opened as it is landed on) */}
                  {(primary?.label === "Take it" || primary?.label === "Ask to take it") && <JumpLink href="#counter" className={clsx(SECONDARY, "w-full")}>Propose a different offer</JumpLink>}
                  {listLeft && <div className="border-t border-line pt-4"><WhatIsLeft rows={left} end={holdsFunds ? "this pays" : "this closes"} stack /></div>}
                </aside>
              </div>
          <Card className="mk-lift grid gap-1 p-0 overflow-hidden">
            <div className="px-5 pt-4 pb-2"><Label>What {job.job_type_name ? "this type" : job.field_name} settles for</Label></div>
            {comps.map((c) => (
              <Link key={c.code} href={`/jobs/${c.code}`} className="flex justify-between items-center gap-3 px-5 py-2 border-t border-line hover:bg-sunk">
                <span className="min-w-0 grid"><span className="font-mono text-[11.5px] text-ink-3 whitespace-nowrap">{c.code}</span><span className="text-[13px] truncate">{c.title}</span></span>
                <Money minor={c.price} currency={c.currency} size={14} />
              </Link>
            ))}
            <Link href={`/prices?field=${job.field_id}`} className="flex justify-between items-center gap-3 px-5 py-2.5 border-t border-line text-[13px] hover:bg-sunk"><span className="text-ink-2">Read next: what this costs</span><b>{job.field_name} prices →</b></Link>
            <p className="px-5 pt-2 pb-4 text-[12px] text-ink-3 border-t border-line">{typical.thin ? `Typical price for ${job.field_name}: too few settled jobs to say yet (${typical.n} so far).` : <>Typical price for {job.field_name}: <Amount minor={typical.p50!} currency={typical.currency} />, from {typical.n} settled jobs</>}</p>
          </Card>
          {/* the decision first (2026-10-28): the offers waiting and this reader's own moves at the rail's top, where #act lands;
              who is on it and what happens on its own follow, context under decision */}
          {offers.length > 0 && <div className={clsx("grid min-w-0", lift && "max-lg:order-first")}><OfferBoard offers={offers} job={job} stats={offerStats} gate={canPost.ok ? allowed(actor, "company.act", null) : canPost} tz={tz} /></div>}

          <Card tone="soft" id="act" tabIndex={-1} className={clsx("grid gap-3 scroll-mt-24", lift && "max-lg:order-first")}>
            <Label tone="var(--color-brand-ink)">Your options</Label>
            {step && job.state === "open" && !job.viewerIsPoster && <p className="text-[13px] leading-[1.45] pl-3" style={{ boxShadow: "inset 3px 0 0 var(--color-delivered)" }}>It cannot be taken yet: it waits on earlier steps of its project, <JumpLink href="#why" className="underline">listed at the top</JumpLink>.</p>}
            {step && job.state === "accepted" && job.viewerIsHolder && <p className="text-[13px] leading-[1.45] pl-3" style={{ boxShadow: "inset 3px 0 0 var(--color-delivered)" }}>{stepWords(step, true)}</p>}
            <JobControls job={{ ...job, sentSaid, myAsk }} actor={actor} acceptGate={step && job.state === "open" ? { ok: false, why: "" } /* the step's sentence above says why (26 C-12) */ : acceptGate} invitationId={invitation?.state === "sent" ? invitation.id : null} iConfirmed={iConfirmed} saved={saved} stack unfunded={hold?.state === "pending"} />
            {canPost.ok && (
              <div className="grid gap-3">
                {job.state === "open" && !job.holder_company_id && <div><ButtonLink href={`/jobs/${job.code}/edit`} tone="line">Edit</ButtonLink></div>}
                {job.state === "open" && (
                  // folded, as the brick's "Your side" draws its moves: the reason box opens only for whoever means to withdraw
                  <details className="group rounded-[14px] bg-surface/70 px-3 py-2 text-[13px]">
                    <summary className="cursor-pointer font-semibold list-none [&::-webkit-details-marker]:hidden flex justify-between items-center gap-2">Withdraw it<span className="text-ink-3 font-normal group-open:hidden">opens</span></summary>
                    <ActForm action={withdrawAction} submit="Withdraw" tone="line" confirm={`Withdraw this job? It comes off the market at once; the reason is recorded, and you can re-post it later.${sentSaid ? " You said the transfer was sent: if it arrives after this, an operator sends it back." : ""}`} /* destructive acts ask first (26 C-25) */ className="grid gap-2 mt-2"><input type="hidden" name="jobId" value={job.id} /><Field label="Why (recorded on the job)"><Textarea name="reason" rows={2} maxLength={1000} required /></Field></ActForm>
                  </details>
                )}
                {["withdrawn", "handed_back", "expired"].includes(job.state) && !mayPost.ok && <p className="text-[13px] text-ink-2">{mayPost.why}</p>}
                {["withdrawn", "handed_back", "expired"].includes(job.state) && mayPost.ok && (
                  <ActForm action={repostAction} submit="Re-post" tone="dark" className="grid gap-2"><input type="hidden" name="jobId" value={job.id} /><Field label="New deadline (optional)"><Input name="deadline" type="datetime-local" /></Field>{!job.criteria?.length && <Field label="What 'done' means, one per line (this job has none; re-posting needs at least one)"><Textarea name="criteria" rows={3} required /></Field>}</ActForm>
                )}
                <details className="group rounded-[14px] bg-surface/70 px-3 py-2 text-[13px]">
                  <summary className="cursor-pointer font-semibold list-none [&::-webkit-details-marker]:hidden flex justify-between items-center gap-2">Save it as a template<span className="text-ink-3 font-normal group-open:hidden">opens</span></summary>
                  <ActForm action={saveTemplateAction} submit="Save as template" tone="line" className="grid gap-2 mt-2" follow={false}><input type="hidden" name="jobId" value={job.id} /><Field label="Template name"><Input name="name" maxLength={120} required /></Field></ActForm>
                </details>
              </div>
            )}
            {actor?.companyId && !party && job.state !== "open" && <p className="text-[13px] text-ink-2">This job is between {job.poster_name} and {holder}; there is nothing here for you to move.</p>}
            {actor && !actor.companyId && <p className="text-[13px] text-ink-3">Pick a company in Settings to act on jobs.</p>}
            {!actor && <p className="text-[13px] text-ink-3"><Link className="underline" href={`/enter?to=/jobs/${job.code}`}>Sign in</Link> to accept it, ask a question or propose different terms.</p>}
          </Card>

          {job.state === "open" && (
            <Card className="mk-lift grid gap-4">
              <div className="flex items-center justify-between gap-3"><Label>This week</Label>{looking === null && <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-[0.04em] uppercase bg-brand text-[#1b1420]">Operator</span>}</div>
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
              {looking === null && <Link href="/premium" className="inline-flex items-center justify-center gap-2 rounded-full h-10 px-4 text-[13.5px] font-semibold bg-brand text-[#1b1420] hover:bg-brand-lo"><svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>See who looks, with Operator</Link>}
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
  if (name === "job.reposted" && data.from) return ` · from ${String(data.from)}`;
  if (name === "job.handed_back" && data.reason) return `${data.takenBack ? " · taken back by the poster" : ""} · ${String(data.reason)}`;
  return "";
}
