"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
// Records a page crash and returns the code the member sees.
import { recordFault } from "@/core/faults";
import { viewer } from "@/core/session";
import { headers } from "next/headers";
import { within } from "@/core/rate";

export async function reportFault(message: string, stack: string | null, digest: string | null, path: string | null = null): Promise<string> {
  const actor = await viewer().catch(() => null);
  // only a crash Next itself digested is recorded, once per subject within the window; anything else is noise or a flood
  if (!digest || !/^[0-9a-f]+$/i.test(digest)) return "";
  const subject = actor?.personId ?? (await headers()).get("x-real-ip") ?? "guest";
  const v = await within("faults.report", subject);
  if (!v.ok) return "";
  return recordFault({ route: path ? `page:${path.slice(0, 120)}` : "page", message: message.slice(0, 500), stack: stack?.slice(0, 4000) ?? null, requestId: digest, personId: actor?.personId ?? null });
}
