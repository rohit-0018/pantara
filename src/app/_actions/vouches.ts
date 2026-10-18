"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { offer, confirm, ignore, withdraw } from "@/modules/vouches/acts/vouch";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function offerVouchAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return offer({ toCompanyId: str(d, "toCompanyId"), fieldId: str(d, "fieldId"), year: str(d, "year") }); }
export async function confirmVouchAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return confirm({ vouchId: str(d, "vouchId") }); }
export async function ignoreVouchAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return ignore({ vouchId: str(d, "vouchId") }); }
export async function withdrawVouchAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return withdraw({ vouchId: str(d, "vouchId") }); }
