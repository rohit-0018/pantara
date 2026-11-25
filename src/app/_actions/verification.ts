"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { startCheck } from "@/modules/verification/acts/start";
import { recordResult } from "@/modules/verification/acts/record";
import { attachDocument, removeDocument } from "@/modules/verification/acts/documents";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function startCheckAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return startCheck({ kind: str(d, "kind"), note: str(d, "note"), ...proofFrom(d) });
}
export async function recordResultAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return recordResult({ checkId: str(d, "checkId"), result: str(d, "result"), notes: str(d, "notes"), internal: str(d, "internal") || undefined, ...proofFrom(d), documentsChecked: str(d, "documentsChecked") || undefined });
}
/** What an investor or raiser check rests on, from the form (0090); the act's schema reads blanks as not given. */
const proofFrom = (d: FormData) => ({ region: str(d, "region"), country: str(d, "country"), basis: str(d, "basis"), statementAt: str(d, "statementAt"), minInvestmentUsd: str(d, "minInvestmentUsd") });
async function fileOf(d: FormData, k: string): Promise<Buffer | undefined> {
  const f = d.get(k);
  if (!f || typeof f === "string" || !("arrayBuffer" in f)) return undefined;
  return Buffer.from(await f.arrayBuffer());
}
export async function attachCheckDocumentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return attachDocument({ checkId: str(d, "checkId"), label: str(d, "label"), file: await fileOf(d, "file") });
}
export async function removeCheckDocumentAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeDocument({ documentId: str(d, "documentId") }); }
