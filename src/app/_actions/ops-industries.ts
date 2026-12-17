"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { decideIndustryProposal } from "@/modules/companies/acts/industry";
import { opFrom } from "@/core/op";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" && (d.get(k) as string).trim() ? (d.get(k) as string) : undefined);

/** An operator accepts words enough members wrote as a new sub-bracket, or declines them (client checklist, item 74). */
export async function decideIndustryAction(_: Outcome | null, d: FormData): Promise<Outcome> {
  opFrom(d);
  return decideIndustryProposal({ id: str(d, "id"), accept: str(d, "accept") === "yes", name: str(d, "name"), bracketId: str(d, "bracketId") });
}
