// The Studio takes up what the Assistant could not do (client call 2026-11-07, P17): search the member's own network, and draft a message the member sends themselves.
import { db } from "@/core/db/client";
import { sql } from "kysely";
import { likeTerm } from "@/core/text";
import { reach, reachDepth } from "@/modules/network/queries";
import { companyNamed, type Tool } from "@/modules/assistant/tools";
import { investorBadgeSql } from "@/core/trust";

const STOP = new Set(["who", "the", "and", "has", "have", "with", "that", "does", "any", "anyone", "company", "companies", "business", "businesses", "network", "someone", "somebody", "find", "for", "from", "are", "can", "does", "do"]);
/** The words of a question worth matching a company's trade or description on. */
export const termsOf = (q: string) => [...new Set(q.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP.has(w)))].slice(0, 6);

export const NETWORK_READ: Tool = {
  name: "my_network", description: "Search the companies in the asking company's own network (people it has worked with and, as far as its plan reaches, the people they have worked with) by what they do: 'shipping', 'brand design'. Returns names, trade, place and how many steps away. Read only.",
  input_schema: { type: "object", properties: { q: { type: "string", description: "what the companies do, in a few words" } }, required: ["q"] },
  async run(i, actor) {
    const terms = termsOf(String(i.q ?? ""));
    if (!actor.companyId || !terms.length) return { rows: 0, thin: true, sources: [], text: "Say what kind of company to look for, like shipping or brand design." };
    const near = await reach(actor.companyId, await reachDepth(actor.companyId));
    if (!near.length) return { rows: 0, thin: true, sources: [], text: "Your network is empty so far: it grows as jobs are taken and confirmed." };
    const rows = await db().selectFrom("companies").select(["id", "handle", "name", "trade", "location"]).where("id", "in", near.map((n) => n.id)).where("state", "=", "active")
      .where((eb) => eb.or(terms.flatMap((t) => [eb("trade", "ilike", `%${likeTerm(t)}%`), eb("description", "ilike", `%${likeTerm(t)}%`), eb("name", "ilike", `%${likeTerm(t)}%`)]))).limit(10).execute();
    const hops = new Map(near.map((n) => [n.id, n.hops]));
    if (!rows.length) return { rows: 0, thin: true, sources: [], text: `Nobody among the ${near.length} companies in your network lists ${terms.join(" or ")} as what they do.` };
    return { rows: rows.length, thin: false, sources: rows.map((r) => ({ table: "companies", id: r.id, label: r.name, href: `/record/${r.handle}` })),
      text: rows.map((r) => `${r.name} (@${r.handle})${r.trade ? `, ${r.trade}` : ""}${r.location ? `, ${r.location}` : ""}: ${hops.get(r.id) === 1 ? "worked with directly" : `${hops.get(r.id)} steps away`}`).join("; ") + "." };
  },
};

/** Investors on Pantara a raiser may write to (Kirill, 2026-12-01: "do you want recommendation for a VC inside pantara for you to message
 *  them"). Only a company whose investor badge is public is listed: it passed the checks and chose to show it (Pantara-Capital-Tab.pdf
 *  "Badges"), so nobody is named here who is not already named across Pantara. Whether they take messages is their own setting. */
export const INVESTORS_READ: Tool = {
  name: "find_investors", description: "Investors on Pantara the member could write to: companies showing the investor badge (silver: Investor, gold: Investor Pro), optionally matched on what they say they do or where (`q`: 'food', 'London', 'seed'). Returns name, handle, badge, trade and place. Read only; a message to one is drafted with draft_message and sent by the member.",
  input_schema: { type: "object", properties: { q: { type: "string", description: "a sector, a stage or a place, in a few words; empty for all" } } },
  async run(i, actor) {
    const terms = termsOf(String(i.q ?? ""));
    const base = () => db().selectFrom("companies as c").select(["c.id", "c.handle", "c.name", "c.trade", "c.location", investorBadgeSql(sql.ref("c.id")).as("badge")])
      .where("c.state", "=", "active").where("c.id", "!=", actor.companyId ?? "00000000-0000-0000-0000-000000000000").where(investorBadgeSql(sql.ref("c.id")), "is not", null)
      .orderBy(sql`case when ${investorBadgeSql(sql.ref("c.id"))} = 'gold' then 0 else 1 end`).orderBy("c.name").limit(8);
    const matched = terms.length ? await base().where((eb) => eb.or(terms.flatMap((t) => [eb("c.trade", "ilike", `%${likeTerm(t)}%`), eb("c.description", "ilike", `%${likeTerm(t)}%`), eb("c.location", "ilike", `%${likeTerm(t)}%`)]))).execute() : [];
    const rows = matched.length ? matched : await base().execute();
    if (!rows.length) return { rows: 0, thin: true, sources: [], text: "No investor on Pantara shows the investor badge yet, so none can be named. A capital brick in the Capital tab is where checked investors find a raise." };
    const head = terms.length && !matched.length ? `None of them lists ${terms.join(" or ")}; every investor showing the badge: ` : "";
    return { rows: rows.length, thin: false, sources: rows.map((r) => ({ table: "companies", id: r.id, label: r.name, href: `/record/${r.handle}` })),
      text: head + rows.map((r) => `${r.name} (@${r.handle}), ${r.badge === "gold" ? "Investor Pro" : "Investor"}${r.trade ? `, ${r.trade}` : ""}${r.location ? `, ${r.location}` : ""}`).join("; ") + ". Pantara does not give investment advice: these are investors who chose to be seen, not a recommendation of terms." };
  },
};

export const DRAFT_MESSAGE_READ: Tool = {
  name: "draft_message", description: "Check who a message is for and hand the member the draft you wrote. It is never sent: the member copies it and sends it from the company's record page. `to` is a handle or name, `body` the message you drafted from what they asked.",
  input_schema: { type: "object", properties: { to: { type: "string" }, body: { type: "string", maxLength: 1000 } }, required: ["to", "body"] },
  async run(i) {
    const body = String(i.body ?? "").trim().slice(0, 1000);
    const { row, several } = await companyNamed(String(i.to ?? ""));
    if (!row) return { rows: 0, thin: true, sources: [], text: several.length ? `Which one: ${several.map((s) => `${s.name} (@${s.handle})`).join(", ")}?` : "No listed company answers to that name." };
    if (body.length < 3) return { rows: 0, thin: true, sources: [], text: "Write the message first, then call this with it." };
    return { rows: 1, thin: false, sources: [{ table: "companies", id: row.id, label: row.name, href: `/record/${row.handle}` }], text: `The draft for ${row.name} (@${row.handle}) is yours to send: show it in your reply and say it is not sent; they send it from ${row.name}'s record page.` };
  },
};

/** Guidance lines for the Studio's system prompt (client call 2026-11-07, P16 and P17). */
export const DEALS_LINE = "When the member lists deals they closed (\"I got 5 deals today: ...\") and wants them as bricks, call ask_member once with two questions: \"One block or separate bricks?\" (options \"One block\", \"Separate bricks\"; multi false) and \"Your fee per brick?\" (options like \"The same fee each\", \"A different fee each\", \"I will set them\"; multi false). Then, with their answer and the fees they typed or named, call studio_planFromDeals with a deal per brick and each fee as written; never invent a fee: leave it out when they gave none and ask for it with suggest_replies. Say it is saved and not posted; posting is the card they confirm.";
/** Kirill, 2026-12-01: "if I say 'i want to raise capital for my coffee shop' it should ask several questions, like do you want recommendation for a VC
 *  inside pantara for you to message them or to make a capital brick, and if so how much. Then suggests to make pitch documents and presentation plans". */
export const CAPITAL_ASK_LINE = "When the member wants to raise money (capital, investment, investors, a VC, a raise), first call ask_member with: \"How do you want to raise it?\" (single choice: \"Find investors on Pantara to message\", \"Make a capital brick in the Capital tab\", \"Both\" recommended), and \"How much do you want to raise?\" with bands that fit the business and \"I don't know\", unless they already said; then stop. Once answered: for investors, call find_investors (with the sector or place if known) and list them, and offer to draft a first message to any of them with draft_message; for a capital brick, add a capital job (field CP) with the amount to the plan here, or cut it as a new objective when there is none, as the planning rules say. Then, in one line, offer what a raise needs that Pantara AI makes: a pitch deck, a one-page summary and a financial model, each made for that raise with studio_makePiece. Never advise on terms or valuation.";
export const NETWORK_LINE = "For \"who in my network does X\" call my_network; for \"write to / draft a message to a company\" call draft_message with the text you wrote and show that text in your reply, saying it is not sent: the member sends it themselves.";
