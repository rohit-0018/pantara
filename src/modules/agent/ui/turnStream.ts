// What the Studio's turn route streams and how a chat folds it into the live turn, shared by StudioChat and the project's Studio column (AskStudio).
import type { Part } from "@/core/agent/turns";
import { YES } from "../ask";
import type { ChatTurn } from "./TurnParts";

type Data = Record<string, unknown>;

/** Reads the event stream to its end, calling `on` for each frame. */
export async function readTurn(res: Response, on: (event: string, data: Data) => void) {
  const reader = res.body!.getReader(); const dec = new TextDecoder(); let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (value) buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const frame = buf.slice(0, i); buf = buf.slice(i + 2);
      const ev = /^event: (.+)$/m.exec(frame)?.[1]; const data = /^data: (.+)$/m.exec(frame)?.[1];
      if (ev && data) { try { on(ev, JSON.parse(data)); } catch { /* a frame cut short */ } }
    }
    if (done) break;
  }
}

/** Cards drawn in a reply streamed in this tab: only these may start by themselves, never one read back on a reload (user 2026-11-26). */
export const FRESH = new Set<string>();

/** Folds one frame into the live turn; `thread` is the caller's own. */
export function foldTurn(event: string, data: Data, edit: (f: (t: ChatTurn) => ChatTurn) => void, setStatus: (s: string | null) => void) {
  if (event === "status") setStatus(String(data.line));
  else if (event === "text") { setStatus(null); edit((t) => { const ps = [...t.parts]; const last = ps[ps.length - 1]; if (last?.type === "text") ps[ps.length - 1] = { type: "text", text: last.text + String(data.delta) }; else ps.push({ type: "text", text: String(data.delta) }); return { ...t, parts: ps }; }); }
  else if (event === "part") { if (data.type === "proposal") FRESH.add(String(data.id)); setStatus(null); edit((t) => ({ ...t, parts: [...t.parts, data as unknown as Part] })); }
  else if (event === "done" && Array.isArray(data.parts)) edit((t) => ({ ...t, parts: data.parts as Part[] })); // the turn as kept: words that only restated a card are gone (quietCards)
  else if (event === "refused") edit((t) => ({ ...t, parts: [...t.parts.filter((x) => x.type !== "text" || x.text.trim()), typeof data.href === "string" ? { type: "did", act: "refused", says: String(data.says), ok: false, href: data.href } : { type: "text", text: String(data.says) }] }));
}

/** The one card waiting for a go-ahead that a typed "yes" presses; two waiting cards (a piece and a plan to post) are named by neither, so "yes" is sent as words (review of #38). */
export function waitingCard(latest: ChatTurn | undefined, typed: string): HTMLElement | undefined {
  const drawn = YES.test(typed) && latest?.role === "assistant" ? latest.parts.flatMap((x) => (x.type === "proposal" ? [x.id] : [])) : [];
  const tappable = drawn.map((id) => document.getElementById(`card-${id}`)).filter((c): c is HTMLElement => c?.dataset.card === "pending" && !c.dataset.tier);
  return tappable.length === 1 ? tappable[0] : undefined;
}
