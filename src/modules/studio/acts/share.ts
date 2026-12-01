// studio.shareWork / studio.unshareWork — a finished piece shared by a link, only when the company says so (owner 2026-11-28, "like
// Claude's artifacts"): private until shared, public at /p/<handle>/<id> once shared, and the link dies the moment sharing stops.
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";

const ShareInput = z.object({ workId: z.string().uuid() });
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"; // 56 letters and digits, none that read alike
/** Twelve random letters and digits (about 70 bits): a link that cannot be guessed. */
export const shareId = () => Array.from(randomBytes(12), (b) => ALPHABET[b % ALPHABET.length]).join("");
export { shareHref, shareUrl } from "../share-link";
import { shareHref, shareUrl } from "../share-link";

export const shareWork = defineAct({
  name: "studio.shareWork",
  input: ShareInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const w = await tx.selectFrom("studio_ai_works as w").innerJoin("companies as c", "c.id", "w.company_id").select(["w.id", "w.plan_id", "w.state", "w.title", "w.share_id", "w.kind", "c.handle"])
      .where("w.id", "=", input.workId).where("w.company_id", "=", actor.companyId!).forUpdate("w").executeTakeFirst();
    if (!w) throw new Refused("No such piece.", "not-found");
    if (w.state !== "done") throw new Refused("Only a finished piece can be shared.", "not-done");
    if (w.share_id) return did(`${w.title} is already shared: ${shareUrl(w.handle, w.share_id)}`, { href: shareHref(w.handle, w.share_id), shows: { workId: w.id, href: shareHref(w.handle, w.share_id) } });
    const id = shareId();
    await tx.updateTable("studio_ai_works").set({ share_id: id, shared_at: new Date() }).where("id", "=", w.id).execute();
    await emit({ name: "studio.ai_work_shared", subjectType: "studio_plan", subjectId: w.plan_id, data: { workId: w.id } });
    return did(`${w.title} is public at ${shareUrl(w.handle, id)} : anyone with the link can open it. Stop sharing to close the link.`, { href: shareHref(w.handle, id), shows: { workId: w.id, href: shareHref(w.handle, id) } });
  },
});

export const unshareWork = defineAct({
  name: "studio.unshareWork",
  input: ShareInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const w = await tx.selectFrom("studio_ai_works").select(["id", "plan_id", "title", "share_id"]).where("id", "=", input.workId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
    if (!w) throw new Refused("No such piece.", "not-found");
    if (!w.share_id) return did(`${w.title} is private already.`, { shows: { workId: w.id } });
    await tx.updateTable("studio_ai_works").set({ share_id: null, shared_at: null }).where("id", "=", w.id).execute();
    await emit({ name: "studio.ai_work_unshared", subjectType: "studio_plan", subjectId: w.plan_id, data: { workId: w.id } });
    return did(`${w.title} is private again: the old link no longer opens.`, { shows: { workId: w.id } });
  },
});
