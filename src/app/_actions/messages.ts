"use server";
import { deadlineIn, termsFrom } from "@/modules/jobs/form";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { toMinor } from "@/core/money";
import { open, send, read, mute, archive, respondToRequest, toJob, report } from "@/modules/messages/acts/conversations";
import { release, dismiss } from "@/modules/messages/acts/held";
import { bookCall, answerCall, cancelCall } from "@/modules/messages/acts/calls";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };
async function fileOf(d: FormData, k: string): Promise<Buffer | undefined> {
  const f = d.get(k);
  if (!f || typeof f === "string" || !("arrayBuffer" in f) || f.size === 0) return undefined;
  return Buffer.from(await f.arrayBuffer());
}

export async function openAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return open({ toCompanyId: str(d, "toCompanyId"), body: str(d, "body") }); }
export async function sendAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return send({ conversationId: str(d, "conversationId"), body: str(d, "body") ?? "", file: await fileOf(d, "file") }); }
export async function readAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return read({ conversationId: str(d, "conversationId") }); }
/** The thread on screen marks itself read through the act (ui/inbox/MarkRead). */
export async function markReadAction(conversationId: string): Promise<Outcome> { return read({ conversationId }); }
export async function muteAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return mute({ conversationId: str(d, "conversationId"), on: d.get("on") === "1" }); }
export async function archiveAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return archive({ conversationId: str(d, "conversationId"), on: d.get("on") === "1" }); }
export async function reportConversationAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return report({ conversationId: str(d, "conversationId"), reason: str(d, "reason") }); }
export async function releaseAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return release({ messageId: str(d, "messageId") }); }
export async function dismissAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return dismiss({ messageId: str(d, "messageId") }); }
export async function bookCallAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return bookCall({ conversationId: str(d, "conversationId"), startsAt: (await deadlineIn(d, "startsAt")) ?? undefined, note: opt(d, "note"), link: opt(d, "link") }); }
export async function answerCallAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return answerCall({ callId: str(d, "callId"), decision: str(d, "decision"), startsAt: (await deadlineIn(d, "startsAt")) ?? undefined, note: opt(d, "note") }); }
export async function cancelCallAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return cancelCall({ callId: str(d, "callId") }); }
export async function respondRequestAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return respondToRequest({ requestId: str(d, "requestId"), decision: str(d, "decision") }); }
export async function toJobAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const minor = toMinor(str(d, "price") ?? "");
  if (minor === null) return { ok: false, refused: true, says: "price: write a number with up to two decimals", code: "input", field: "price" };
  return toJob({ conversationId: str(d, "conversationId"), title: str(d, "title"), description: opt(d, "description"), fieldId: str(d, "fieldId"), price: minor.toString(), currency: opt(d, "currency") ?? "GBP", deadline: await deadlineIn(d), criteria: d.getAll("criteria").map(String).map((s) => s.trim()).filter(Boolean), paymentTerms: termsFrom(d) });
}
