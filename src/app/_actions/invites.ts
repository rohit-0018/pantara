"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { acceptInvite } from "@/modules/companies/acts/members";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
export async function acceptInviteAction(_: Outcome | null, d: FormData): Promise<Outcome> { return acceptInvite({ token: str(d, "token") }); }
