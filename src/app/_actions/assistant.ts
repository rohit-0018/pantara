"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { ask } from "@/modules/assistant/acts/ask";
import { askHelp } from "@/modules/assistant/acts/help";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
import { viewer } from "@/core/session";
import { quote } from "@/modules/assistant/queries";
const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
export async function askAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return ask({ threadId: str(d, "threadId") || null, question: str(d, "question"), screen: str(d, "screen") || null }); }
export async function helpAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return askHelp({ question: str(d, "question"), screen: str(d, "screen") || null }); }
/** What the assistant panel says a question costs, for the company the viewer acts as now; null with no company (help only, free). */
export async function quoteAction(): Promise<{ credits: number; draft: number; cut: number; balance: number } | null> {
  const actor = await viewer();
  return actor?.companyId ? quote(actor.companyId) : null;
}
