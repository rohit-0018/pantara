"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { transferRoom } from "@/modules/admin/acts/rooms";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

/** An operator hands a room with nobody to run it to one of its members (27 S-6). */
export async function transferRoomAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return transferRoom({ societyId: str(d, "societyId"), companyId: str(d, "companyId"), reason: str(d, "reason") }); }
