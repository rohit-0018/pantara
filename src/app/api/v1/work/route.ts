// POST /api/v1/work — another AI tool sends a piece of work (Checklist Part 5 item 75): kept as the company's draft, then posted to the
// Market at once when the key's owner allowed that; otherwise it waits for the owner. GET /api/v1/work — the work this key sent.
import { sendWork, type SendShows } from "@/modules/api/acts/work";
import { post } from "@/modules/jobs/acts/post";
import { workSent } from "@/modules/api/queries";
import { env } from "@/core/env";
import { json, keyed, refusal, opOf } from "../_lib";

export const dynamic = "force-dynamic";

const STATUS: Record<string, number> = { "no-key": 401, "rate-limited": 429, "input": 422, "bad-field": 422, "nobody": 401, "unverified": 403, "terms": 403 };

export async function POST(req: Request) {
  const k = await keyed(req);
  if (k instanceof Response) return k;
  let body: unknown;
  try { body = await req.json(); } catch { return refusal(400, "not-json", "Send the work as a JSON object."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return refusal(400, "not-json", "Send the work as a JSON object.");
  const idem = req.headers.get("idempotency-key");
  const sent = await sendWork({ ...(body as Record<string, unknown>), __keyId: k.keyId }, { actor: k.actor, opId: opOf(k.keyId, idem, "send") });
  if (!sent.ok) return refusal(STATUS[sent.code] ?? 422, sent.code, sent.says, sent.field);
  const s = sent.shows as SendShows;
  const b = body as { title: string; description?: string; fieldId: string; jobTypeCode?: string; currency: string; deadline?: string; criteria: string[] };
  const owner = `${env().APP_URL.replace(/\/$/, "")}/jobs/new?draft=${s.draftId}`;
  if (!s.mayPost) return json({ id: s.workId, state: "waiting_for_owner", says: "Kept as a draft for the company's owner to post. Fetch it later to see when it is posted and finished.", owner }, 201);
  const posted = await post({ title: b.title, description: b.description ?? "", fieldId: String(b.fieldId).toUpperCase(), jobTypeCode: b.jobTypeCode, price: s.priceMinor, currency: b.currency, deadline: b.deadline ? `${b.deadline}T23:59:59Z` : null, criteria: b.criteria.map((text) => ({ text })), draftId: s.draftId },
    { actor: k.actor, opId: opOf(k.keyId, idem, "post") });
  if (!posted.ok) return json({ id: s.workId, state: "waiting_for_owner", says: `Kept as a draft for the owner: it could not go on the Market yet. ${posted.says}`, owner }, 201);
  const job = posted.shows as { code: string };
  return json({ id: s.workId, state: "posted", job: { code: job.code, url: `${env().APP_URL.replace(/\/$/, "")}/jobs/${job.code}` }, says: posted.says }, 201);
}

export async function GET(req: Request) {
  const k = await keyed(req);
  if (k instanceof Response) return k;
  const rows = await workSent(k.keyId);
  return json({ work: rows.map((w) => ({ id: w.id, title: w.title, sentAt: w.sentAt.toISOString(), state: w.job ? w.job.state : w.state, job: w.job ? { code: w.job.code } : null })) });
}
