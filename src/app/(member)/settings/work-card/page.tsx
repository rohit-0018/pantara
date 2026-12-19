// Your work card's settings (Checklist 78-79, design/58): who sees each line, and what you sell and at what price; and the card as others
// see it. The rest of the card (fields, licences, past work, what clients wrote, the score) comes from your company's record. A work card
// needs no Pantara Life card.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { myWorkCard, workCardFor } from "@/modules/records/work-card";
import { WorkCard, WorkCardEditor } from "@/modules/records/ui/WorkCard";

export const metadata = { title: "Your work card" };

export default async function WorkCardSettings() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/settings/work-card");
  const [mine, card] = await Promise.all([myWorkCard(actor.personId), workCardFor(actor.personId, actor)]);
  return (
    <div className="grid gap-5 pt-2">
      <div className="grid gap-2.5"><h1 className="text-[28px] font-[750] tracking-[-0.03em] text-ink">Your work card</h1><p className="text-[14px] text-ink-2 max-w-[640px]">What people see when they hire you or are hired by you, in the Market and the Directory. Your Pantara Life card is apart from it, on <Link href="/life" className="underline underline-offset-2">Pantara Life</Link>.</p></div>
      {card ? <WorkCard card={card} tz={actor.settings} /> : <p className="text-[13px] text-ink-2">Your work card shows once you are on a company: set one up from <Link href="/start" className="underline underline-offset-2">Get started</Link>.</p>}
      <WorkCardEditor shown={mine.shown} offers={mine.offers} />
    </div>
  );
}
