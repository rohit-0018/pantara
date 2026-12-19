// The way in for other AI tools (Checklist Part 5 item 75; design/55): one key check, one rate gate per key, and one JSON shape for answers
// and refusals, shared by every /api/v1 route. A route reads through modules and acts like any page; nothing here touches the database.
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { actorForApiKey, type KeyActor } from "@/core/api-keys";
import { within } from "@/core/rate";
import { fmt } from "@/core/money";
import type { Receipt } from "@/modules/jobs/receipt-queries";

export const NO_STORE = { "cache-control": "no-store" };
export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
export const refusal = (status: number, code: string, says: string, field?: string) => json({ error: { code, says, ...(field ? { field } : {}) } }, status);

/** The key the request carries, past its rate gate; or the refusal to send back. */
export async function keyed(req: Request): Promise<KeyActor | Response> {
  const k = await actorForApiKey(req.headers.get("authorization"));
  if (!k) return refusal(401, "no-key", "Send a live key as Authorization: Bearer <key>. An owner makes one on Pantara in Settings → Other AI tools.");
  const gate = await within("api.request", k.keyId);
  if (!gate.ok) return refusal(429, "rate-limited", gate.says);
  return k;
}

/** A receipt as JSON: money as minor units and as written, dates as ISO. */
export function receiptJson(r: Receipt) {
  const d = (x: Date | null) => (x ? x.toISOString() : null);
  return {
    asked: { title: r.title, scope: r.asked.scope, checks: r.asked.criteria },
    doneBy: r.doneBy ? { name: r.doneBy.name, kind: r.doneBy.kind, record: r.doneBy.handle ? `/record/${r.doneBy.handle}` : null } : null,
    checks: r.checks.map((c) => ({ check: c.text, passed: c.passed, tickedBy: c.by })),
    confirmedBy: r.confirmedBy ? { name: r.confirmedBy.name, at: d(r.confirmedBy.at) } : null,
    paid: r.paid ? { minor: r.paid.minor.toString(), currency: r.paid.currency, written: fmt(r.paid.minor, r.paid.currency), paidAt: d(r.paid.at), held: r.paid.held, says: r.paid.says ?? null } : null,
    result: r.measured ? { says: r.measured.says, kind: r.measured.kind, before: r.measured.before, after: r.measured.after, unit: r.measured.unit, waiting: r.measured.waiting } : null,
    startedAt: d(r.postedAt), finishedAt: d(r.finishedAt),
  };
}

/** The caller's Idempotency-Key as the op id an act replays on, fixed per key and step: the same work sent twice is sent once. */
export function opOf(keyId: string, idem: string | null, part: string): string | null {
  if (!idem || idem.length > 200) return null;
  const h = createHash("sha256").update(`${keyId}:${idem}:${part}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16]!, 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
