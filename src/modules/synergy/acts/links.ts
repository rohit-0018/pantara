// synergy.markLink / synergy.reveal / synergy.introduce — what a member does with a link (Checklist 94, 95.2, 95.5; design/59). Marking it
// useful or not teaches the engine (a link marked not useful is not shown to that company again); a link found from a private project is
// revealed by its owner, and only then does the other side see it; two companies a member knows are introduced with one tap.
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { Refused } from "@/core/errors";
import { notifyCompany } from "@/core/notify";
import { linkSeen, acceptedInvestor } from "@/core/synergy";
import type { Tx } from "@/core/db/client";
import { MarkLinkInput, RevealLinkInput, IntroduceInput } from "../schema";

/** The link, locked, if this company may see it. */
async function seenLink(tx: Tx, linkId: string, companyId: string, personId: string) {
  const investor = await acceptedInvestor(tx, personId, companyId);
  return tx.selectFrom("synergy_links as l").innerJoin("companies as f", "f.id", "l.from_company_id").innerJoin("companies as o", "o.id", "l.to_company_id")
    .select(["l.id", "l.key", "l.kind", "l.from_company_id", "l.to_company_id", "l.for_company_id", "l.via_company_id", "l.private_to_company_id", "l.revealed_at", "l.reasons", "l.led_to", "f.name as from_name", "f.handle as from_handle", "o.name as to_name", "o.handle as to_handle"])
    .where("l.id", "=", linkId).where(linkSeen(companyId, investor)).forUpdate(["l"]).executeTakeFirst();
}

export const markLink = defineAct({
  name: "synergy.markLink",
  input: MarkLinkInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const l = await tx.selectFrom("synergy_links as l").select(["l.id", "l.key", "l.kind"]).where("l.id", "=", input.linkId).where(linkSeen(actor.companyId!, await acceptedInvestor(tx, actor.personId, actor.companyId!))).executeTakeFirst()
      ?? await tx.selectFrom("synergy_links as l").innerJoin("synergy_feedback as fb", "fb.link_key", "l.key").select(["l.id", "l.key", "l.kind"]).where("l.id", "=", input.linkId).where("fb.company_id", "=", actor.companyId!).executeTakeFirst(); // a link marked not useful can be marked again
    if (!l) throw new Refused("That link is not one you can see.", "not-found");
    const row = { kind: l.kind, verdict: input.verdict, person_id: actor.personId, created_at: new Date() };
    await tx.insertInto("synergy_feedback").values({ link_key: l.key, company_id: actor.companyId!, ...row }).onConflict((oc) => oc.columns(["link_key", "company_id"]).doUpdateSet(row)).execute();
    await emit({ name: "synergy.marked", subjectType: "synergy_link", subjectId: l.id, data: { verdict: input.verdict, kind: l.kind } });
    return did(input.verdict === "useful" ? "Marked useful. Links like it count a little more from now on." : "Marked not useful. You will not see it again, and links like it count a little less.", { href: "/network/links" });
  },
});

export const reveal = defineAct({
  name: "synergy.reveal",
  input: RevealLinkInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const l = await seenLink(tx, input.linkId, actor.companyId!, actor.personId);
    if (!l || l.private_to_company_id !== actor.companyId) throw new Refused("Only the company whose plan this link came from can show it to the other side.", "not-yours");
    if (l.revealed_at) throw new Refused("It is shown to them already.", "already");
    await tx.updateTable("synergy_links").set({ revealed_at: new Date() }).where("id", "=", l.id).execute();
    const ev = await emit({ name: "synergy.revealed", subjectType: "synergy_link", subjectId: l.id, data: { to: l.from_company_id } });
    const other = l.from_company_id === actor.companyId ? l.to_company_id : l.from_company_id;
    const says = ((Array.isArray(l.reasons) ? l.reasons : []) as { says?: string }[])[0]?.says ?? "";
    await notifyCompany(tx, other, { category: "links", kind: "synergy.revealed", title: `${actor.companyName ?? "A company"} could use your work`, body: says || "Open the link to see why.", href: `/network/links#l-${l.id}`, names: [actor.companyName], eventId: ev.id });
    return did("Shown to them. They see this link, and why, in their Links list.", { href: `/network/links#l-${l.id}` });
  },
});

export const introduce = defineAct({
  name: "synergy.introduce",
  input: IntroduceInput,
  requires: "company",
  rate: { gate: "invites", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const l = await seenLink(tx, input.linkId, actor.companyId!, actor.personId);
    if (!l || l.kind !== "intro" || l.for_company_id !== actor.companyId) throw new Refused("Only an introduction found for you can be made from here.", "not-intro");
    if (l.via_company_id) throw new Refused("Someone else knows them, not you: ask them for the introduction instead.", "via");
    const says = ((Array.isArray(l.reasons) ? l.reasons : []) as { says?: string }[])[1]?.says ?? "";
    const note = input.note ? ` ${actor.personName ?? actor.companyName} wrote: "${input.note}"` : "";
    const ev = await emit({ name: "synergy.introduced", subjectType: "synergy_link", subjectId: l.id, data: { a: l.from_company_id, b: l.to_company_id } });
    for (const [to, other, handle] of [[l.from_company_id, l.to_name, l.to_handle], [l.to_company_id, l.from_name, l.from_handle]] as const) {
      await notifyCompany(tx, to, { category: "links", kind: "synergy.introduced", title: `${actor.companyName ?? "Someone you know"} thinks you should meet ${other}`, body: `${says}${note}`.trim() || `Open ${other}'s record to see what they do.`, href: `/record/${handle}`, names: [actor.companyName, other], quoted: !!input.note, eventId: ev.id });
    }
    // an introduction made counts for the link, and for any link already found between the two
    await tx.updateTable("synergy_links").set({ led_to: [...new Set([...l.led_to, "intro"])] }).where("id", "=", l.id).execute();
    await tx.updateTable("synergy_links").set((eb) => ({ led_to: eb.fn("array_append", [eb.ref("led_to"), eb.val("intro")]) }))
      .where("kind", "<>", "intro").where((eb) => eb.or([eb.and([eb("from_company_id", "=", l.from_company_id), eb("to_company_id", "=", l.to_company_id)]), eb.and([eb("from_company_id", "=", l.to_company_id), eb("to_company_id", "=", l.from_company_id)])]))
      .where((eb) => eb.not(eb(eb.val("intro"), "=", eb.fn.any("led_to")))).execute();
    return did(`Introduced. ${l.from_name} and ${l.to_name} were each told who the other is and why you think they should meet.`, { href: "/network/links" });
  },
});
