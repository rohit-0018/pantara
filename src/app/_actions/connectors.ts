"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { disconnectGoogle, sendMail } from "@/modules/connectors/acts/google";
import { opFrom } from "@/core/op";
import { viewer } from "@/core/session";
import { driveView, type DriveView } from "@/modules/connectors/queries";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function disconnectGoogleAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return disconnectGoogle({}); }
export async function sendMailAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return sendMail({ to: str(d, "to"), subject: str(d, "subject"), body: str(d, "body"), draftId: str(d, "draftId"), share: d.getAll("share").filter((x) => typeof x === "string") }); }
export async function driveViewAction(fileId: string): Promise<DriveView> { return driveView(await viewer(), fileId); }
