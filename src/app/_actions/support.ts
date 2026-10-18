"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { openTicket } from "@/modules/support/acts/tickets";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function openTicketAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return openTicket({ email: str(d, "email"), subject: str(d, "subject"), body: str(d, "body"), faultCode: str(d, "faultCode") });
}
