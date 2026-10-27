// Rooms to join at sign-up, in the fields just chosen, with Join or Apply in place; the plan's seats are said instead when full (Milestones p1 §5).
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { applyAction } from "@/app/_actions/societies";
import type { Actor } from "@/core/session";
import { suggestedRooms } from "../queries";
import { doorWord, doorSpec } from "./door";
import { plural } from "@/ui/words";
import { allowed } from "@/core/authz";

export async function SuggestedRooms({ actor, fields }: { actor: Actor; fields: string[] }) {
  const { rooms, full } = await suggestedRooms(actor, fields);
  if (!rooms.length) return null;
  const gate = allowed(actor, "company.act", null);
  return (
    <section className="grid gap-3 rounded-[22px] border border-line p-5" aria-labelledby="wiz-rooms">
      <p id="wiz-rooms" className="text-[22px] font-bold tracking-[-0.01em]">{rooms.length === 1 ? "A society" : `${rooms.length} societies`} in your sectors whose door you clear now.</p>
      <p className="text-[13.5px] text-ink-2">Optional: join one now or later from Societies. {full ?? ""}</p>
      <ul className="grid gap-2.5">
        {rooms.map((r) => (
          <li key={r.id} className="rounded-[16px] bg-sunk p-3.5 grid gap-1.5 min-w-0">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <span className="grid gap-0.5 min-w-0">
                <Link href={`/societies/${r.slug}`} className="text-[15px] font-semibold hover:underline">{r.name}</Link>
                <span className="text-[12.5px] text-ink-2">{plural(Number(r.member_count), "member")} · door: {doorWord(r.door_kind)}{doorSpec(r.door_kind, r.door_params)}{r.verdict.gauge ? ` · your score ${r.verdict.gauge.value}` : ""}</span>
              </span>
              {!full && <ActForm gate={gate} action={applyAction} submit={r.verdict.auto ? "Join" : "Apply"} tone="dark" follow={false} className="[&>div]:mt-0"><input type="hidden" name="societyId" value={r.id} /></ActForm>}
            </div>
            <p className="text-[13px] leading-[1.4] line-clamp-2">{r.purpose}</p>
          </li>
        ))}
      </ul>
      {full && <Link href="/premium" className="text-[13px] underline font-semibold w-fit">See the plans</Link>}
    </section>
  );
}
