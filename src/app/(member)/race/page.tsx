import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { raceBoard, isBoard } from "@/modules/race/race-queries";
import { BOARDS } from "@/modules/race/ui/boards";
import { Hero } from "@/modules/race/ui/Hero";
import { Field } from "@/modules/race/ui/Field";
import { Aside } from "@/modules/race/ui/Aside";
import { EmptyState } from "@/ui/EmptyState";
import { readParams } from "@/core/params";

export const metadata = { title: "The Race" };

export default async function Race({ searchParams }: { searchParams: Promise<{ b?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  const r = await raceBoard(actor?.companyId ?? null);
  const board = BOARDS.find((b) => b.id === (isBoard(sp.b) ? sp.b : "height"))!; // an unknown board reads Height, never a crash
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-8 pt-2">
      <Hero r={r} board={board} canAct={canAct} />
      {r.entrants === 0 ? <EmptyState title="No entrants yet" what="A company appears once it has opted in and a counterparty has confirmed its work." /> : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] items-start">
          <Field r={r} board={board} />
          <Aside r={r} />
        </div>
      )}
    </div>
  );
}
