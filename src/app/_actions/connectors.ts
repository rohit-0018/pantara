"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { disconnectGoogle, sendMail, writeDoc } from "@/modules/connectors/acts/google";
import { linkTelegram, disconnectTelegram, sendTelegram } from "@/modules/connectors/acts/telegram";
import { setConnectorPrefs, allowConnectorRead } from "@/modules/connectors/acts/prefs";
import { disconnectX, postX, sendXDm } from "@/modules/connectors/acts/x";
import { disconnectWhatsApp, sendWhatsApp } from "@/modules/connectors/acts/whatsapp";
import { opFrom } from "@/core/op";
import { viewer } from "@/core/session";
import { driveView, docForEdit, type DriveView, type DocEditView } from "@/modules/connectors/queries";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function disconnectGoogleAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return disconnectGoogle({}); }
export async function sendMailAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return sendMail({ to: str(d, "to"), subject: str(d, "subject"), body: str(d, "body"), draftId: str(d, "draftId"), share: d.getAll("share").filter((x) => typeof x === "string") }); }
export async function linkTelegramAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return linkTelegram({}); }
export async function disconnectTelegramAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return disconnectTelegram({}); }
export async function sendTelegramAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return sendTelegram({ draftId: str(d, "draftId"), chatId: str(d, "chatId"), text: str(d, "text") }); }
export async function disconnectXAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return disconnectX({}); }
export async function postXAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return postX({ draftId: str(d, "draftId"), text: str(d, "text"), replyTo: str(d, "replyTo") || undefined }); }
export async function sendXDmAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return sendXDm({ draftId: str(d, "draftId"), toId: str(d, "chatId"), to: str(d, "to"), text: str(d, "text") }); }
export async function disconnectWhatsAppAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return disconnectWhatsApp({}); }
export async function sendWhatsAppAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return sendWhatsApp({ draftId: str(d, "draftId"), chatId: str(d, "chatId"), text: str(d, "text") }); }
export async function setConnectorPrefsAction(app: string, change: { enabled?: boolean; reads?: string }): Promise<Outcome> { return setConnectorPrefs({ app, ...change }); }
export async function allowConnectorReadAction(app: string, threadId: string, always: boolean): Promise<Outcome> { return allowConnectorRead({ app, threadId, always }); }
export async function driveViewAction(fileId: string): Promise<DriveView> { return driveView(await viewer(), fileId); }
export async function docForEditAction(fileId: string): Promise<DocEditView> { return docForEdit(await viewer(), fileId); }
// the editor's document arrives as JSON text: ProseMirror's attrs objects are not plain, and React would pass them as references (owner 2026-12-05)
export async function writeDocAction(file: string, revision: string, json: string): Promise<Outcome> {
  let doc: unknown = null;
  try { doc = typeof json === "string" && json.length <= 1_000_000 ? JSON.parse(json) : null; } catch { /* the act refuses a missing document */ }
  return writeDoc({ file, revision, doc });
}
