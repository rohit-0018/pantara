import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { brickReceiptOf } from "@/modules/jobs/receipt-queries";
import { ReceiptView } from "@/modules/jobs/ui/Receipt";
import { libraryFor } from "@/modules/outcomes/queries";
import { librarySays } from "@/modules/outcomes/words";

export const metadata: Metadata = { title: "Receipt" };

// The receipt of any finished brick of a plan (Checklist Part 5 items 67-68): a job on the Market opens its own receipt; a piece Pantara AI
// made and the owner's own job done In-House have theirs here. The plan's own company only.
export default async function BrickReceipt({ params }: { params: Promise<{ code: string; id: string; seq: string }> }) {
  const { code, id, seq } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/projects/${code}/plans/${id}/receipt/${seq}`);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d{1,2}$/.test(seq)) notFound();
  const r = await brickReceiptOf(id, Number(seq), actor);
  if (!r) notFound();
  if ("jobCode" in r) redirect(`/jobs/${r.jobCode}/receipt`);
  const lib = await libraryFor(r.of.fieldId, r.of.typeCode, r.of.currency);
  return <ReceiptView r={r} tz={actor.settings} library={librarySays(lib)} />;
}
