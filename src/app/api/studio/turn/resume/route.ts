// GET /api/studio/turn/resume?threadId=… — a tab that comes back to a conversation whose turn is still running follows it (design/31 G8):
// everything the turn has sent so far, then the rest as it comes, as the same Server-Sent Events the turn route sends. The person's own
// conversation only; a turn that ended answers 204 and the page reads the kept answer.
import { viewer } from "@/core/session";
import { followRun, type RunEvent } from "@/core/agent/running";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const actor = await viewer();
  if (!actor) return new Response(null, { status: 401 });
  const threadId = new URL(req.url).searchParams.get("threadId") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(threadId)) return new Response(null, { status: 400 });
  const enc = new TextEncoder();
  let stop: (() => void) | null = null;
  let ended = false;
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      const on = (e: RunEvent | null) => {
        if (ended) return;
        if (!e) { ended = true; stop?.(); try { c.close(); } catch { /* gone */ } return; }
        try { c.enqueue(enc.encode(`event: ${e.event}\ndata: ${JSON.stringify(e.data)}\n\n`)); } catch { ended = true; stop?.(); }
      };
      stop = followRun(threadId, actor.personId, on);
      if (!stop) { ended = true; c.close(); }
      req.signal.addEventListener("abort", () => { ended = true; stop?.(); try { c.close(); } catch { /* gone */ } });
    },
    cancel() { ended = true; stop?.(); },
  });
  if (ended) return new Response(null, { status: 204 });
  return new Response(stream, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store, no-transform", "x-accel-buffering": "no" } });
}
