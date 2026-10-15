import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { boards, standing } from "@/modules/race/queries";
import { Room, Display, Lead, Pill } from "@/ui/prim";
import { Board } from "@/modules/race/ui/Board";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { optInAction, optOutAction } from "@/app/_actions/race";

export const metadata = { title: "The Race" };

export default async function Race() {
  const actor = await viewer();
  const [b, me] = await Promise.all([boards(), actor?.companyId ? standing(actor.companyId) : null]);
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <Display>The Race</Display>
        <Lead className="mt-2">Four boards from confirmed work, for companies that chose to be on them. Only counterparty confirmations move anybody; a company with no confirmed work has no rank.</Lead>
        {me && (
          <div className="mt-4 flex items-center gap-3 flex-wrap text-[13px]">
            {me.optedIn ? <><Pill>you are on the boards</Pill>{me.height && <span>confirmed jobs #{me.height}</span>}{me.breadth && <span>fields delivered #{me.breadth}</span>}{me.flow && <span>settled volume #{me.flow}</span>}{me.chain && <span>projects completed #{me.chain}</span>}{me.face && <Pill>{me.face}</Pill>}<ActForm gate={canAct} action={optOutAction} submit="Leave the boards" tone="line"><span /></ActForm></> : <ActForm gate={canAct} action={optInAction} submit="Join the boards" tone="dark"><span /></ActForm>}
          </div>
        )}
      </Room>
      {b.entrants === 0 ? <EmptyState title="No entrants yet" what="A company appears once it has opted in and a counterparty has confirmed its work." /> : (
        <div className="grid md:grid-cols-2 gap-4">
          <Board title="Height · confirmed jobs" rows={b.height} value={(r) => `${r.height}`} />
          <Board title="Breadth · distinct fields delivered" rows={b.breadth} value={(r) => `${r.breadth}`} />
          <Board title="Flow · settled volume (GBP)" rows={b.flow} value={(r) => fmt(r.flow, "GBP")} />
          <Board title="Chain · projects worked" rows={b.chain} value={(r) => `${r.chain}`} />
        </div>
      )}
      <p className="text-[12px] text-ink-3">Badges are earned at 75 (Cornerstone), 125 (Keystone) and 200 (Pillar) confirmed jobs.</p>
    </div>
  );
}
