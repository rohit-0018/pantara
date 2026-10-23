// The disagreement on a disputed job (pantara1 brick "The disagreement": raised by, against, who decides, the claim, "never decided
// automatically", how it can end). The poster's reason is the two sides' business; a third reader sees only that a person decides.
import Link from "next/link";
import { H, Label } from "@/ui/proto";
import { Card, Section } from "./parts";

type Decided = { decision: string; reason: string; at: string | null; noMoney: boolean };

const ENDS_HELD = [
  { k: "Release", v: "the held money goes to the holder" },
  { k: "Refund", v: "it goes back to the poster" },
  { k: "Split", v: "a share to each, said in money" },
];
const ENDS_NONE = [
  { k: "The holder's account", v: "it closes as delivered" },
  { k: "The poster's account", v: "it closes as not delivered" },
];

export function Disagreement({ raisedBy, against, at, reason, decided, held, roomHref, outside }: {
  raisedBy: string | null; against: string; at: string | null; /** null for a reader outside the two sides */ reason: string | null;
  decided: Decided | null; /** money was held through Pantara, so the endings are money endings */ held: boolean; roomHref: string | null;
  /** a reader outside the two sides: how it ends and why are theirs, so only that a person decides is said */ outside: boolean;
}) {
  const ends = held ? ENDS_HELD : ENDS_NONE;
  const outcome = !decided ? null : decided.noMoney ? (decided.decision === "release" ? "the holder's account stands" : "the poster's account stands")
    : decided.decision === "release" ? "released to the holder" : decided.decision === "refund" ? "refunded to the poster" : decided.decision === "split" ? "split between the two" : decided.decision;
  return (
    <Section id="disagreement">
      <H level={2}>The disagreement</H>
      <Card className="grid gap-4" tone="surface">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="grid gap-1 content-start"><Label tone="var(--color-disputed-deep)">Raised by</Label><span className="text-[14px] font-semibold">{raisedBy ?? "The poster"}</span>{at && <span className="text-[12px] text-ink-3">{at}</span>}</div>
          <div className="grid gap-1 content-start"><Label tone="var(--color-disputed-deep)">Against</Label><span className="text-[14px] font-semibold">{against}</span></div>
          <div className="grid gap-1 content-start"><Label tone="var(--color-disputed-deep)">Decided by</Label><span className="text-[14px] font-semibold">{decided ? "An operator" : "An operator, not yet"}</span>{decided?.at && <span className="text-[12px] text-ink-3">{decided.at}</span>}</div>
        </div>
        {reason !== null && (
          <blockquote className="rounded-[12px] bg-disputed-room px-4 py-3 text-[13.5px] leading-[1.5] text-disputed-deep">
            <span className="block text-[11.5px] font-bold uppercase tracking-[0.06em] pb-1">The poster’s reason</span>
            {reason}
          </blockquote>
        )}
        {outside ? null : decided ? (
          <p className="text-[13.5px] leading-[1.5]"><b>Decided: {outcome}.</b>{decided.reason && ` ${decided.reason.replace(/[.!?]*$/, ".")}`}</p>
        ) : (
          <div className="grid gap-2">
            <Label>It ends one of {ends.length === 3 ? "three" : "two"} ways</Label>
            <ul className="grid gap-1.5 text-[13px]">{ends.map((e) => <li key={e.k} className="flex gap-2 flex-wrap"><b className="font-semibold">{e.k}</b><span className="text-ink-2">· {e.v}</span></li>)}</ul>
          </div>
        )}
        <p className="text-[12.5px] text-ink-2 leading-[1.5] rounded-[12px] bg-sunk px-3.5 py-2.5"><b className="font-semibold text-ink">Never decided automatically.</b> A person reads both sides and decides, and both sides are told why.{roomHref && !decided && <> Add anything new in <Link className="underline" href={roomHref}>the room</Link>.</>}</p>
      </Card>
    </Section>
  );
}
