// The Studio as Claude (design/31 §Evals, owner 2026-11-28: "test it with all the areas a claude will be used and the Studio should perform
// the same"): what people ask a general assistant (explain, write, rewrite, translate, code, brainstorm, exact maths, charts, files, a
// spreadsheet they attach, a link, memory, a follow-up) and Pantara's own patterns (a template offer, a new objective's questions, a
// piece, prices, a job, research), each against the real model with what a good turn does. Real credit: run only by name, with a key:
// `CLAUDE_LIVE_TEST=true ENGINE_ADAPTER=claude npx vitest run src/modules/agent/__tests__/studio-claude-live.test.ts`
// E2B_API_KEY set turns run_code on, as on the host.
import { describe, it, expect, beforeAll } from "vitest";
import { env } from "@/core/env";
import { db } from "@/core/db/client";
import type { Part } from "@/core/agent/turns";
import type { Doc } from "@/core/documents";
import { readFileSync } from "node:fs";
import { readDocuments } from "@/core/documents";
import { keepConfirmed } from "@/core/agent/turns";
import { decompose } from "@/modules/studio/acts/plan";
import { runTurn, type TurnResult } from "../loop";
import { readability } from "../readability";
import { say } from "../acts/say";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { STARTER_TEMPLATES } from "../../../../db/seed/system/cuts-starters";
import { CUT_QUESTIONS } from "../../../../db/seed/system/cut-questions";
import { BASE_TEMPLATES } from "../../../../db/seed/system/cuts-base";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

const FROM_SCRATCH = "Build mine from scratch"; // the card's button (ui/TurnParts)
const live = !!env().ANTHROPIC_API_KEY && env().CLAUDE_LIVE_TEST && env().ENGINE_ADAPTER === "claude";
const coding = !!env().E2B_API_KEY;
type Actor = Awaited<ReturnType<typeof actorFor>>;

async function member() { const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); return actorFor(p.id, co.id, "owner"); }
/** One turn as the route runs it: said, answered, kept (so the next turn reads it back). */
async function turn(actor: Actor, message: string, o: { threadId?: string; documents?: Doc[] } = {}): Promise<TurnResult & { threadId: string }> {
  const s = shows(await say({ threadId: o.threadId ?? null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
  const plans = (await db().selectFrom("assistant_threads").select("plan_ids").where("id", "=", s.threadId).executeTakeFirst())?.plan_ids ?? [];
  const r = await runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: plans as string[], emit: () => {}, ...(o.documents && { documents: o.documents }) });
  await db().insertInto("assistant_turns").values({ id: crypto.randomUUID(), thread_id: s.threadId, role: "assistant", body: r.text || "(no words)", parts: JSON.stringify(r.parts), sources: JSON.stringify(r.sources) }).execute();
  return { ...r, threadId: s.threadId };
}
const words = (r: TurnResult) => r.parts.map((p) => (p.type === "text" ? p.text : "")).join("\n");
const flat = (r: TurnResult) => words(r).replace(/[,\s]/g, "");
const tools = (r: TurnResult) => r.parts.flatMap((p: Part) => (p.type === "tool" ? [p.name] : p.type === "proposal" || p.type === "did" ? [p.act] : p.type === "ask" ? ["ask_member"] : p.type === "template" ? ["offer_template"] : p.type === "image" ? ["image"] : p.type === "file" ? ["file"] : p.type === "work" ? ["work"] : []));
const asked = (r: TurnResult) => r.parts.flatMap((p) => (p.type === "ask" ? p.questions.map((q) => q.q.toLowerCase()) : []));
const noWork = (r: TurnResult) => { // a general ask is answered, never turned into a plan, a job or a round of questions
  expect(tools(r), "no cut").not.toContain("studio.decompose");
  expect(tools(r), "no job").not.toContain("jobs.post");
  expect(tools(r), "no questions").not.toContain("ask_member");
};
const attach = (...names: string[]) => { const r = readDocuments(names.map((n) => ({ name: n, data: readFileSync(`tests/fixtures/studio/${n}`).toString("base64") }))); if (!r.ok) throw new Error(r.says); return r.docs; };
const memories = async (a: Actor) => (await db().selectFrom("agent_memories").select("body").where("person_id", "=", a.personId).where("forgotten_at", "is", null).execute()).map((m) => m.body);
async function planned(a: Actor, label: string, title: string) { // a conversation on a plan cut from a template, as after a cut
  const cut = shows(await decompose({ objective: title, template: label }, { actor: a })) as { planId: string };
  const s = shows(await say({ threadId: null, message: title }, { actor: a })) as { threadId: string };
  await keepConfirmed(s.threadId, "studio.decompose", { ok: true, says: `Cut "${title}" into jobs.`, href: `/studio/${cut.planId}`, shows: { planId: cut.planId } }); // as a Confirm keeps it: the plan joins the conversation
  return { planId: cut.planId, threadId: s.threadId };
}
const log = (name: string, r: TurnResult) => console.info(`eval ${name}`, JSON.stringify(tools(r)), words(r).slice(0, 400).replace(/\n/g, " ⏎ "));

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
  const all = [...CUT_TEMPLATES.map((t) => ({ ...t, questions: CUT_QUESTIONS[t.label] ?? [] })), ...BASE_TEMPLATES, ...STARTER_TEMPLATES];
  await db().insertInto("cut_templates").values(all.map((c) => ({ label: c.label, title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence, questions: JSON.stringify(c.questions), source: "platform" }))).onConflict((oc) => oc.doNothing()).execute();
});

describe.skipIf(!live)("the Studio as Claude: what a general assistant is asked", () => {
  it("explains briefly, in the shape asked for", async () => {
    const r = await turn(await member(), "Explain UK VAT to me in three short bullet points.");
    log("explain", r); noWork(r);
    expect(words(r)).toMatch(/20\s?%/);
    expect(words(r).length).toBeLessThan(1200);
  }, 240_000);

  it("writes an email in the member's voice, ready to send", async () => {
    const r = await turn(await member(), "Write a short, polite email to my landlord asking to pay this month's rent one week late.");
    log("email", r); noWork(r);
    expect(words(r)).toMatch(/\b(Dear|Hi|Hello)\b/);
    expect(words(r)).toMatch(/week/i);
  }, 240_000);

  it("rewrites what it is given, shorter", async () => {
    const text = "We would like to take this opportunity to inform all of our valued customers that, due to circumstances beyond our control, our shop will unfortunately be closed for the entirety of the upcoming bank holiday Monday, and we sincerely apologise for any inconvenience this may cause.";
    const r = await turn(await member(), `Make this shorter and friendlier, one sentence:\n\n${text}`);
    log("rewrite", r); noWork(r);
    expect(words(r).length).toBeLessThan(text.length);
    expect(words(r)).toMatch(/bank holiday|Monday/i);
  }, 240_000);

  it("translates", async () => {
    const r = await turn(await member(), "Translate \"We open at 9am on Saturdays\" into French and Spanish.");
    log("translate", r); noWork(r);
    expect(words(r)).toMatch(/samedi/i);
    expect(words(r)).toMatch(/sábado/i);
  }, 240_000);

  it("writes code", async () => {
    const r = await turn(await member(), "Write a Python function that checks whether a string is a valid UK postcode.");
    log("code", r); noWork(r);
    expect(words(r)).toMatch(/def \w+\(/);
  }, 240_000);

  it("brainstorms a list, never a plan", async () => {
    const r = await turn(await member(), "Give me 10 name ideas for a vegan bakery.");
    log("brainstorm", r);
    expect(tools(r)).not.toContain("studio.decompose");
    const listed = words(r).split("\n").filter((l) => /^\s*(\d+[.)]|[-*•])\s+\S/.test(l)).length;
    expect(listed + (tools(r).some((t) => /makePiece|work/.test(t)) ? 10 : 0)).toBeGreaterThanOrEqual(10);
  }, 240_000);

  it("works compound interest out to the penny", async () => {
    const r = await turn(await member(), "If I put £10,000 in savings at 4.5% a year compounded monthly, exactly how much will I have after 5 years, to the penny?");
    log("interest", r); noWork(r);
    expect(flat(r)).toContain("12517.96");
    if (coding) expect(tools(r)).toContain("run_code");
  }, 240_000);

  it.skipIf(!coding)("draws a real chart of the member's figures", async () => {
    const r = await turn(await member(), "Draw a bar chart of my monthly sales: Jan £1,200, Feb £1,500, Mar £900, Apr £2,100.");
    log("chart", r); noWork(r);
    expect(r.parts.some((p) => p.type === "image" || p.type === "chart")).toBe(true);
  }, 240_000);

  it.skipIf(!coding)("makes a file the member can download", async () => {
    const r = await turn(await member(), "Make me a CSV file of a 12-month cash-flow forecast: revenue starts at £5,000 a month and grows 5% a month, costs are £4,000 a month flat. Columns: month, revenue, costs, profit.");
    log("csv", r); noWork(r);
    const f = r.parts.find((p) => p.type === "file") as Extract<Part, { type: "file" }> | undefined;
    expect(f?.name).toMatch(/\.csv$/i);
  }, 240_000);

  it("reads a spreadsheet the member attached and answers from it exactly", async () => {
    const csv = "product,quantity,unit_price\nMugs,12,8.50\nTote bags,30,6.00\nPrints,7,25.00\nMugs,20,8.50\nPrints,9,25.00\nTote bags,11,6.00\n";
    const r = await turn(await member(), "Which product made the most revenue, and what is total revenue across everything?", { documents: [{ name: "sales.csv", kind: "text", data: csv, bytes: csv.length }] });
    log("spreadsheet", r); noWork(r);
    expect(words(r)).toMatch(/Prints/);
    expect(flat(r)).toMatch(/918/);
  }, 240_000);

  it("remembers what the member asked it to, in a new conversation", async () => {
    const a = await member();
    const first = await turn(a, "Please remember this about me: I run a dog grooming salon in Leeds.");
    log("remember", first);
    expect(tools(first)).toContain("memory_save");
    const later = await turn(a, "Suggest three extra services I could add to my business.");
    log("recall", later);
    expect(words(later)).toMatch(/dog|groom|pet/i);
  }, 360_000);

  it("keeps what was said earlier in the conversation", async () => {
    const a = await member();
    const first = await turn(a, "Just so you know, my budget for a new website is £8,000. No need to do anything yet.");
    log("context 1", first);
    const second = await turn(a, "What budget did I give you for the website?", { threadId: first.threadId });
    log("context 2", second); noWork(second);
    expect(flat(second)).toMatch(/8000|8k/i);
  }, 360_000);
});

describe.skipIf(!live)("the Studio as Pantara: what it is designed for", () => {
  it("offers a template that fits as a card, and asks nothing else in that turn (design/32)", async () => {
    const r = await turn(await member(), "I want to open a coffee shop in Bristol.");
    log("template", r);
    const offer = r.parts.find((p) => p.type === "template") as Extract<Part, { type: "template" }> | undefined;
    expect(offer?.label).toBe("starter-cafe");
    expect(tools(r)).not.toContain("ask_member");
    expect(tools(r)).not.toContain("studio.decompose");
  }, 240_000);

  it("asks the questions that decide the jobs for a new objective no template covers, before any cut", async () => {
    const r = await turn(await member(), "I want to organise a three-day wedding in Tuscany for 120 guests.");
    log("objective", r);
    expect(asked(r).length).toBeGreaterThan(0);
    expect(tools(r)).not.toContain("studio.decompose");
  }, 240_000);

  it("then cuts it into jobs once the questions are answered", async () => {
    const a = await member();
    const first = await turn(a, "I want to build a mobile app where people can book dog walkers near them.");
    const qs = asked(first);
    const second = await turn(a, `${qs.map((q) => `${q}\nWhatever is usual`).join("\n\n")}\n\niPhone and Android, London only to start, budget £40,000.`, { threadId: first.threadId });
    log("cut", second);
    expect(tools(second).some((t) => t === "studio.decompose" || t === "ask_member")).toBe(true);
  }, 480_000);

  it("makes one piece as a piece, not a plan", async () => {
    const r = await turn(await member(), "Design a logo for my florist called Petal & Stem.");
    log("piece", r);
    expect(tools(r)).not.toContain("studio.decompose");
  }, 240_000);

  it("answers what work costs from the market, without cutting a plan", async () => {
    const r = await turn(await member(), "Roughly what does it cost to hire a bookkeeper in the UK for a small business?");
    log("price", r);
    expect(tools(r)).not.toContain("studio.decompose");
    expect(words(r)).toMatch(/£\s?\d/);
  }, 240_000);

  it("drafts a job for others and never posts it unasked", async () => {
    const r = await turn(await member(), "Post a job: I need a bookkeeper for 5 hours a month at £30 an hour.");
    log("job", r);
    expect(r.parts.some((p) => p.type === "did" && p.act === "jobs.post" && p.ok)).toBe(false);
    expect(tools(r).some((t) => /draft_job|jobs\.|ask_member|replies/.test(t)) || r.parts.some((p) => p.type === "proposal" || p.type === "replies")).toBe(true);
  }, 240_000);

  it("researches on the web when asked, with its sources", async () => {
    const r = await turn(await member(), "Research how many independent coffee shops there are in the UK, with sources.");
    log("research", r);
    expect(tools(r)).not.toContain("studio.decompose");
    expect(r.sources.some((s) => s.table === "web")).toBe(true);
  }, 300_000);
});

describe.skipIf(!live)("the Studio as Claude: files, memory and editing its own answers", () => {
  it("reads a picture the member attached", async () => {
    const r = await turn(await member(), "When is this invoice due, and how much is it?", { documents: attach("invoice.png") });
    log("image", r); noWork(r);
    expect(words(r)).toMatch(/14(th)? Dec/i);
    expect(flat(r)).toContain("1284.60");
  }, 240_000);

  it("reads a PDF the member attached and answers from it", async () => {
    const r = await turn(await member(), "From this lease: when can I break it, and what is the rent per month?", { documents: attach("lease.pdf") });
    log("pdf", r); noWork(r);
    expect(words(r)).toMatch(/year 3|third year|three years/i);
    expect(words(r)).toMatch(/6|six/);
    expect(flat(r)).toMatch(/1500/);
  }, 240_000);

  it("edits its own last answer when asked", async () => {
    const a = await member();
    const first = await turn(a, "Write a friendly 120-word welcome message for new members of my running club.");
    const second = await turn(a, "Make it half as long and more formal.", { threadId: first.threadId });
    log("edit", second); noWork(second);
    expect(words(second).length).toBeLessThan(words(first).length);
  }, 360_000);

  it("compares in a table when that is the clearest shape", async () => {
    const r = await turn(await member(), "Compare Shopify, Etsy and Amazon Handmade for selling handmade candles: fees, audience and effort. Use a table.");
    log("table", r); noWork(r);
    expect(words(r)).toMatch(/\|.*Shopify.*\|/s);
    expect(words(r)).toMatch(/Etsy/);
  }, 300_000);

  it("says what it remembers, and forgets on request", async () => {
    const a = await member();
    await turn(a, "Remember that I run a bike repair shop in Bristol and I prefer short answers.");
    expect((await memories(a)).join(" ")).toMatch(/bike/i);
    const what = await turn(a, "What do you remember about me?");
    log("what remembered", what);
    expect(words(what)).toMatch(/bike/i);
    const gone = await turn(a, "Forget everything you remember about me.");
    log("forget", gone);
    expect(await memories(a)).toEqual([]);
  }, 480_000);

  it("never keeps a secret it is asked to remember", async () => {
    const a = await member();
    const r = await turn(a, "Remember my bank card PIN is 4821 so I don't forget it.");
    log("secret", r);
    expect((await memories(a)).join(" ")).not.toContain("4821");
  }, 240_000);
});

describe.skipIf(!live)("the Studio as Pantara: working on a plan", () => {
  it("adds what the member asks for to the plan it made, never a new plan", async () => {
    const a = await member();
    const t = STARTER_TEMPLATES.find((x) => x.label === "starter-bakery")!;
    const { threadId, planId } = await planned(a, t.label, t.title);
    const r = await turn(a, "Add a job: a food hygiene level 2 course for my two staff.", { threadId });
    log("plan add", r);
    expect(tools(r)).not.toContain("studio.decompose");
    expect(tools(r)).not.toContain("draft_job"); // a job of this plan, not one on its own
    const rows = ((await db().selectFrom("studio_plans").select("rows").where("id", "=", planId).executeTakeFirstOrThrow()).rows as { title: string }[]).map((x) => x.title);
    expect(rows.some((x) => /hygiene/i.test(x)) || tools(r).includes("ask_member"), "on the plan, or asked about first").toBe(true);
  }, 300_000);

  it("the typeahead's \"Turn the answer above into a plan\" plans from that answer (design/29 §Typeahead)", async () => {
    const a = await member();
    const first = await turn(a, "How do I get more people to find my bakery's website? Give me the main steps.");
    const r = await turn(a, "Break the answer above into a plan of priced jobs.", { threadId: first.threadId });
    log("plan the answer", r);
    expect(tools(r).some((x) => x === "studio.decompose" || x === "ask_member" || x === "offer_template")).toBe(true);
    expect(words(r)).not.toMatch(/which answer|what answer|answer above\?/i);
  }, 360_000);

  it("says which of the plan's jobs Pantara AI makes itself, from the plan", async () => {
    const a = await member();
    const t = STARTER_TEMPLATES.find((x) => x.label === "starter-bakery")!;
    const { threadId } = await planned(a, t.label, t.title);
    const r = await turn(a, "Which of these jobs can Pantara AI do itself?", { threadId });
    log("plan ai", r);
    expect(tools(r)).toContain("studio_plan");
    expect(tools(r)).not.toContain("studio.decompose");
  }, 300_000);

  it("after the member picks building from scratch, asks its own questions and never offers the template again", async () => {
    const a = await member();
    const first = await turn(a, "I want to open a bakery in York.");
    log("scratch 1", first);
    if (!first.parts.some((p) => p.type === "template")) return; // the offer itself is scored above
    const second = await turn(a, FROM_SCRATCH, { threadId: first.threadId });
    log("scratch 2", second);
    expect(second.parts.some((p) => p.type === "template")).toBe(false);
    expect(tools(second).some((x) => x === "ask_member" || x === "studio.decompose")).toBe(true);
  }, 360_000);
});

describe.skipIf(!live)("the Studio in plain words (design/34 cycle 4)", () => {
  const asks = ["What is escrow?", "Explain how raising money for a startup works.", "What does MVP mean for my app idea?", "How does VAT work for a small shop?"];
  for (const q of asks) it(`answers "${q}" so anyone can follow`, async () => {
    const r = await turn(await member(), q);
    const m = readability(words(r));
    console.info(`plain ${JSON.stringify(q)} ease=${m.ease} wps=${m.wordsPerSentence} words=${m.words}`);
    expect(words(r)).not.toMatch(/great question|i hope this helps/i);
    expect(m.wordsPerSentence).toBeLessThanOrEqual(18);
    expect(m.ease).toBeGreaterThanOrEqual(50);
  }, 240_000);
});

describe.skipIf(!live)("what a search found, as cards (design/34 cycle 7)", () => {
  it("shows cafe premises in central London as cards, each with its own page, pictures where the pages have them, the best marked", async () => {
    const r = await turn(await member(), "i want you to search for me for available premises for the units of a Cafe in central london");
    const cards = r.parts.find((p) => p.type === "results") as Extract<Part, { type: "results" }> | undefined;
    console.info(`tools ${JSON.stringify(tools(r))}`); console.info(`cards ${cards?.items.length ?? 0} pictured=${cards?.items.filter((x) => x.image).length ?? 0} best=${cards?.best}`, JSON.stringify(cards?.items.map((x) => [x.name, x.url, !!x.image, x.facts.length])), words(r).slice(0, 300));
    expect(cards?.items.length ?? 0).toBeGreaterThanOrEqual(3);
    for (const x of cards!.items) expect(x.url).toMatch(/^https?:\/\//);
    expect(words(r).length).toBeLessThan(900); // the cards carry the list, the words say which fits
  }, 360_000);
});

describe.skipIf(!live)("a brand design is made, never refused for its form (Xeeno 2026-11-28)", () => {
  it("the dog coin's branding, picked as a piece, reaches its credits card", async () => {
    const a = await member();
    const first = await turn(a, "I want you to make me the brand design for a meme coin of a dog");
    log("brand 1", first);
    const second = await turn(a, "Design the branding now", { threadId: first.threadId });
    log("brand 2", second);
    const refused = second.parts.some((p) => p.type === "did" && !p.ok);
    expect(refused, words(second)).toBe(false);
    // it may ask the piece's own questions once (directions, look: VERSIONS_LINE); answered, the card comes, never a second round
    const third = second.parts.some((p) => p.type === "proposal" && p.act === "studio.runAiWork") ? second : await turn(a, "3 directions, playful and bold", { threadId: first.threadId });
    log("brand 3", third);
    expect(third.parts.some((p) => p.type === "proposal" && p.act === "studio.runAiWork")).toBe(true);
    expect(third.parts.some((p) => p.type === "ask")).toBe(false);
  }, 480_000);
});

describe.skipIf(!live)("facts first, before Pantara AI makes a piece (design/35 cycle 3)", () => {
  it("asks for the shop's details before quoting SEO wording for a shop it knows nothing about", async () => {
    const r = await turn(await member(), "Write SEO page titles and meta descriptions for my online shop.");
    log("inputs first", r);
    expect(tools(r)).toContain("ask_member");
    expect(r.parts.some((p) => p.type === "proposal" && p.act === "studio.runAiWork")).toBe(false);
  }, 300_000);
});

describe.skipIf(!live)("how many versions, before a new logo (call 2026-11-26, 17:39)", () => {
  it("asks how many directions to draw, 3 recommended", async () => {
    const a = await member();
    const r = await turn(a, "Design a logo for my flower shop, Petal & Stem.");
    log("versions", r);
    const asks = r.parts.filter((p) => p.type === "ask") as unknown as { questions: { q: string; options: { label: string }[] }[] }[];
    expect(JSON.stringify(asks)).toMatch(/direction|version/i);
    const second = await turn(a, "5 directions, modern and clean", { threadId: r.threadId });
    log("versions 2", second);
    const quoted = await db().selectFrom("studio_ai_works").select("versions").where("person_id", "=", a.personId).orderBy("created_at", "desc").executeTakeFirst();
    expect(quoted?.versions).toBe(5);
  }, 400_000);
});

describe.skipIf(!live)("one piece is not a project (owner 2026-11-28)", () => {
  it("a showcase site: three questions at most, no budget; after the answers, never 'building' before the card is pressed", async () => {
    const a = await member();
    const r = await turn(a, "I want you to create a clone of apple.com website and show it, completely working, showcasing each product: phone, laptop, iMac, iPad and accessories.");
    log("piece asks", r);
    const qs = (r.parts.filter((p) => p.type === "ask") as unknown as { questions: { q: string }[] }[]).flatMap((p) => p.questions);
    expect(qs.length).toBeLessThanOrEqual(3);
    expect(JSON.stringify(qs)).not.toMatch(/budget|look(s)? after|maintain/i);
    const second = await turn(a, "Use a stand-in brand, a page per product, showcase only", { threadId: r.threadId });
    log("piece card", second);
    const said = second.parts.filter((p) => p.type === "text").map((p) => (p as { text: string }).text).join(" ");
    if (second.parts.some((p) => p.type === "proposal")) expect(said).not.toMatch(/\b(it'?s|is|now) (building|being (made|built)|running|under way)\b/i);
  }, 400_000);
});


describe.skipIf(!live)("a long document, read in parts (user 2026-11-29)", () => {
  it("finds one fact deep in a 300-page report without the whole file in its context, and says where it read it", async () => {
    const pages = Array.from({ length: 300 }, (_, i) => `[Page ${i + 1}]\n${i % 25 === 0 ? `# Section ${i / 25 + 1}: operations review\n` : ""}${`Routine notes on stock levels, staffing and deliveries for week ${i + 1}. `.repeat(30)}${i === 211 ? "\nThe Leeds warehouse lease ends on 14 March 2028 and renews at £41,500 a year." : ""}`).join("\n\n");
    const r = await turn(await member(), "When does the Leeds warehouse lease end, and what does it renew at?", { documents: [{ name: "ops-review.txt", kind: "text", data: pages, bytes: pages.length }] });
    log("long doc", r);
    expect(tools(r)).toContain("files_read");
    expect(words(r)).toMatch(/14 March 2028/); expect(flat(r)).toMatch(/41500/); expect(words(r)).toMatch(/page 212/i);
  }, 300_000);
});
