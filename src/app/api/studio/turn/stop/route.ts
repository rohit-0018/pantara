// POST /api/studio/turn/stop — the member's Stop (design/31 G8): a turn runs on when the tab closes, so stopping it is said, not implied by
// leaving. Only the person's own conversation; what was shown before the stop is kept and the stop is not charged (the turn route).
import { viewer } from "@/core/session";
import { sameOrigin } from "@/core/same-origin";
import { stopRun } from "@/core/agent/running";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false }, 403);
  const actor = await viewer();
  if (!actor) return json({ ok: false }, 401);
  const b = (await req.json().catch(() => null)) as { threadId?: unknown } | null;
  const threadId = typeof b?.threadId === "string" && /^[0-9a-f-]{36}$/.test(b.threadId) ? b.threadId : null;
  return json({ ok: !!threadId && stopRun(threadId, actor.personId) });
}
