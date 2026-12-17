// outcomes.share / outcomes.stopSharing — a result shared by a link back to Pantara, only when the owner says so (Checklist Part 5 item 74):
// the free business check, the live website's latest check, a finished milestone. Private until shared; stopping kills the link at once,
// and sharing again makes a new one, so an old link never opens again.
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { env } from "@/core/env";
import { shareable, shareHref } from "../share-queries";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
/** Twelve random letters and digits (about 70 bits): a link that cannot be guessed. */
export const newShareId = () => Array.from(randomBytes(12), (b) => ALPHABET[b % ALPHABET.length]).join("");
const KIND = z.enum(["business_check", "website", "milestone"]);
export const ShareInput = z.object({ kind: KIND, subject: z.string().trim().min(1).max(300) });
const WHAT: Record<z.infer<typeof KIND>, string> = { business_check: "The business check", website: "The website's check", milestone: "The milestone" };
const url = (id: string) => `${env().APP_URL.replace(/\/$/, "")}${shareHref(id)}`;

export const share = defineAct({
  name: "outcomes.share",
  input: ShareInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.share", null);
    const co = actor.companyId!;
    const live = await tx.selectFrom("shares").select("id").where("company_id", "=", co).where("kind", "=", input.kind).where("subject", "=", input.subject).where("stopped_at", "is", null).forUpdate().executeTakeFirst();
    if (live) return did(`${WHAT[input.kind]} is shared already: ${url(live.id)}`, { href: shareHref(live.id), shows: { id: live.id, href: shareHref(live.id) } });
    const ok = await shareable(co, input.kind, input.subject);
    if (ok !== true) throw new Refused(ok, "not-shareable");
    const id = newShareId();
    await tx.insertInto("shares").values({ id, company_id: co, kind: input.kind, subject: input.subject, created_by: actor.personId }).execute();
    await emit({ name: "outcomes.shared", subjectType: "company", subjectId: co, data: { kind: input.kind, shareId: id } });
    return did(`${WHAT[input.kind]} is public at ${url(id)} : anyone with the link can open it, with a link back to Pantara. Stop sharing to close it.`, { href: shareHref(id), shows: { id, href: shareHref(id) } });
  },
});

export const stopSharing = defineAct({
  name: "outcomes.stopSharing",
  input: ShareInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.share", null);
    const co = actor.companyId!;
    const r = await tx.updateTable("shares").set({ stopped_at: new Date(), stopped_by: actor.personId }).where("company_id", "=", co).where("kind", "=", input.kind).where("subject", "=", input.subject).where("stopped_at", "is", null).returning("id").executeTakeFirst();
    if (!r) return did(`${WHAT[input.kind]} is private already.`, {});
    await emit({ name: "outcomes.unshared", subjectType: "company", subjectId: co, data: { kind: input.kind, shareId: r.id } });
    return did(`${WHAT[input.kind]} is private again: the old link no longer opens.`, {});
  },
});
