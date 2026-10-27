import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { raceBoard, isBoard } from "@/modules/race/race-queries";
import { boardsFor } from "@/modules/race/ui/boards";
import { Hero } from "@/modules/race/ui/Hero";
import { Field } from "@/modules/race/ui/Field";
import { Aside } from "@/modules/race/ui/Aside";
import { EmptyState } from "@/ui/EmptyState";
import { readParams } from "@/core/params";

export const metadata = { title: "The Race" };

export default async function Race({ searchParams }: { searchParams: Promise<{ b?: string; w?: string; cur?: string; more?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  const r = await raceBoard(actor);
  const id = isBoard(sp.b) ? sp.b : "height"; // an unknown board reads Height, never a crash
  const boards = boardsFor({ weighted: id === "height" && sp.w === "1", cur: sp.cur, currencies: r.currencies });
  const board = boards.find((b) => b.id === id)!;
  const canAct = allowed(actor, "company.record", null); // joining or leaving publishes payouts and the face: an owner; others read the reason
  return (
    <div className="grid gap-8 pt-2">
      <Hero r={r} board={board} boards={boards} more={sp.more} canAct={canAct} />
      {r.entrants === 0 ? <EmptyState title="No entrants yet" what="A company appears once it has opted in and a counterparty has confirmed its work." /> : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] items-start">
          <Field r={r} board={board} />
          <Aside r={r} boards={boards} />
        </div>
      )}
    </div>
  );
}
