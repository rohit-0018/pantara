// GET /api/v1/work/{id} — a piece of work this key sent (Checklist Part 5 item 75): waiting for the owner, or the job it became and where
// it stands, what was delivered, and once it is finished its receipt (what was asked, who did it, who checked it and which checks passed,
// what was paid and when, the result measured afterwards). Another key's work, or any other job, reads as not found.
import { workOf } from "@/modules/api/queries";
import { deliveriesOf } from "@/modules/jobs/queries";
import { receiptOf } from "@/modules/jobs/receipt-queries";
import { env } from "@/core/env";
import { json, keyed, refusal, receiptJson } from "../../_lib";

export const dynamic = "force-dynamic";

const STATE_WORDS: Record<string, string> = { open: "Posted: waiting for someone to take it", accepted: "Taken: being done", delivered: "Delivered: waiting for the checks", disputed: "In dispute", confirmed: "Finished: both sides confirmed it", paid: "Finished and paid", withdrawn: "Withdrawn", expired: "Expired", handed_back: "Handed back" };

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const k = await keyed(req);
  if (k instanceof Response) return k;
  const { id } = await params;
  const w = await workOf(id, k.keyId);
  if (!w) return refusal(404, "not-found", "No work with that id was sent with this key.");
  const base = env().APP_URL.replace(/\/$/, "");
  if (!w.job) return json({ id: w.id, title: w.title, sentAt: w.sentAt.toISOString(), state: "waiting_for_owner", says: "Kept as a draft: the company's owner has not posted it yet.", job: null, delivered: [], receipt: null });
  const [delivered, receipt] = await Promise.all([deliveriesOf(w.job.id, k.actor), receiptOf(w.job.code, k.actor)]);
  return json({
    id: w.id, title: w.title, sentAt: w.sentAt.toISOString(), state: w.job.state, says: STATE_WORDS[w.job.state] ?? w.job.state,
    job: { code: w.job.code, url: `${base}/jobs/${w.job.code}` },
    delivered: delivered.map((d) => ({ at: d.at.toISOString(), note: d.note, link: d.link, file: d.fileId ? `${base}/f/${d.fileId}` : null })),
    receipt: receipt ? { ...receiptJson(receipt), url: `${base}/jobs/${w.job.code}/receipt` } : null,
  });
}
