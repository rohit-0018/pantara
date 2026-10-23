import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { moneyBoard } from "@/modules/money/money-queries";
import { moneyStates, VIEW_TILES } from "@/modules/money/state-queries";
import { MoneyView, isMoneyView } from "@/modules/money/ui/money/MoneyView";

const NAMES: Record<string, string> = { owed: "Owed to you", owing: "You owe", held: "Held", settled: "Settled", assets: "Paid in what", cascade: "The cascade", pending: "Still to come" };
export async function generateMetadata({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  return { title: NAMES[view] ? `${NAMES[view]} · Money` : "Money" };
}

// One view of Money: the jobs behind one figure, or one way of reading the whole (legacy money/[view]/page.tsx).
export default async function MoneyView_({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  if (!isMoneyView(view)) notFound();
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/money/${view}`);
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Money" />;
  const [d, s] = await Promise.all([moneyBoard(actor.companyId), moneyStates(actor.companyId, VIEW_TILES)]);
  return <MoneyView view={view} d={d} s={s} />;
}
