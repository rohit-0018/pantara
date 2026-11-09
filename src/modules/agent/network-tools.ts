// The Studio takes up what the Assistant could not do (client call 2026-11-07, P17): search the member's own network, and draft a message the member sends themselves.
import { db } from "@/core/db/client";
import { likeTerm } from "@/core/text";
import { reach, reachDepth } from "@/modules/network/queries";
import { companyNamed, type Tool } from "@/modules/assistant/tools";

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
export const NETWORK_LINE = "For \"who in my network does X\" call my_network; for \"write to / draft a message to a company\" call draft_message with the text you wrote and show that text in your reply, saying it is not sent: the member sends it themselves.";
