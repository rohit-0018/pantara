"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { openTo } from "@/modules/pairs/acts/access";
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
export async function openToAction(_: Outcome | null, d: FormData): Promise<Outcome> { return openTo({ otherCompanyId: str(d, "otherCompanyId"), audience: str(d, "audience") }); }
