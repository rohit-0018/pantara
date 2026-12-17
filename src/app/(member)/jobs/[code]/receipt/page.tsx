import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { receiptOf } from "@/modules/jobs/receipt-queries";
import { ReceiptView } from "@/modules/jobs/ui/Receipt";
import { libraryFor } from "@/modules/outcomes/queries";
import { librarySays } from "@/modules/outcomes/words";

export const metadata: Metadata = { title: "Receipt" };

// A receipt for a finished job (Checklist 50, Part 5 items 67-68): what was asked, who did it, who checked it and which checks passed, what
// was paid and when, and the result measured afterwards, with what work like it did elsewhere. Whoever may see the job sees it.
export default async function JobReceipt({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/jobs/${code}/receipt`);
  const r = await receiptOf(code, actor);
  if (!r) notFound();
  const lib = await libraryFor(r.of.fieldId, r.of.typeCode, r.of.currency);
  return <ReceiptView r={r} tz={actor.settings} library={librarySays(lib)} />;
}
