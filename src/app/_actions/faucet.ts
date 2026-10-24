"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { deviceFromRequest } from "@/core/session";
import { claim } from "@/modules/faucet/acts/claim";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function claimAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return claim({ address: str(d, "address"), ip: (await deviceFromRequest()).ip }, { actor: null }); }
