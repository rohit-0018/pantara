"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { startCheck } from "@/modules/verification/acts/start";
import { recordResult } from "@/modules/verification/acts/record";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function startCheckAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return startCheck({ kind: str(d, "kind"), note: str(d, "note") });
}
export async function recordResultAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return recordResult({ checkId: str(d, "checkId"), result: str(d, "result"), notes: str(d, "notes"), internal: str(d, "internal") || undefined });
}
