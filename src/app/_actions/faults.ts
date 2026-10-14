"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
// Records a page crash and returns the code the member sees.
import { recordFault } from "@/core/faults";
import { viewer } from "@/core/session";

export async function reportFault(message: string, stack: string | null, digest: string | null): Promise<string> {
  const actor = await viewer().catch(() => null);
  return recordFault({ route: "page", message, stack, requestId: digest, personId: actor?.personId ?? null });
}
