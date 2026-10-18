"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { openTo } from "@/modules/pairs/acts/access";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
export async function openToAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return openTo({ otherCompanyId: str(d, "otherCompanyId"), audience: str(d, "audience") }); }
