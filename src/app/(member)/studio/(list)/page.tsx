import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { studioDesk } from "@/modules/studio/studio-queries";
import { Desk } from "@/modules/studio/ui/Desk";
import { CutList } from "@/modules/studio/ui/CutList";
import { OwnTrades } from "@/modules/studio/ui/OwnTrades";
import { ownTrades, startingTrades } from "@/modules/studio/queries";

export const metadata = { title: "The Studio" };

export default async function Studio() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/studio");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Studio" />;
  const [d, trades, own] = await Promise.all([studioDesk(actor.companyId), startingTrades(actor.companyId), ownTrades(actor.companyId)]);
  return (
    <div className="grid gap-8 pt-2">
      <Desk d={d} actor={actor} trades={trades} />
      <OwnTrades trades={own} actor={actor} />
      <CutList d={d} actor={actor} />
    </div>
  );
}
