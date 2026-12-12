"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { askIntroduction, setAvailability } from "@/modules/network/acts/network";
import { scanNetwork, watchScans } from "@/modules/network/acts/scan";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k); return v === undefined || v === "" ? undefined : v; };
export async function askIntroductionAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return askIntroduction({ viaCompanyId: str(d, "viaCompanyId"), toCompanyId: str(d, "toCompanyId"), body: str(d, "body") }); }
export async function availabilityAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setAvailability({ available: d.get("available") === "on", note: opt(d, "note"), fields: d.getAll("fields").map(String).filter(Boolean), until: opt(d, "until") ?? null }); }
export async function scanNetworkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return scanNetwork({}); }
export async function watchScansAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return watchScans({ on: str(d, "on") }); }
