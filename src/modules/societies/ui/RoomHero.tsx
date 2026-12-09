// One society's head, as a record's head is drawn (2026-12-07, the owner: "do this page as well same way"): a cover in Pantara's ink with
// the faces of the companies in it, the society's sign standing over its foot, its name, who runs it and how many are in it, what it is
// for, and the reader's place: a member posts a job here or leaves; anyone else reads who can join in its own box (JoinBox), with Join or
// Apply when they qualify, or what became of their application. What its members have produced is the strip of figures at its foot.
import Link from "next/link";
import { compact } from "@/ui/proto";
import { ButtonLink, DemoMark } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { Icon } from "@/ui/icons";
import * as A from "@/app/_actions/societies";
import type { SocietyRoom } from "../society-queries";
import { noun } from "@/ui/words";
import { JoinBox } from "./JoinBox";
import { Faced } from "@/ui/FaceName";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { CHIP, initials } from "./type";
import "./societies.css";

type Gate = { ok: true } | { ok: false; why: string };
const ROLE: Record<string, string> = { owner: "You run this society", admin: "You are an admin here", member: "You are a member" };

export function RoomHero({ s, gate }: { s: SocietyRoom; gate: Gate }) {
  const vol = compact(s.produced.gbp, "GBP", false, true);
  const n = Number(s.member_count);
  const figs = [
    { v: n.toLocaleString("en-GB"), l: noun(n, "Member") },
    { v: s.produced.jobs.toLocaleString("en-GB"), l: `${noun(s.produced.jobs, "Job")} completed` },
    { v: s.produced.fields.toLocaleString("en-GB"), l: `${noun(s.produced.fields, "Field")} covered` },
    ...(s.produced.gbp ? [{ v: `${vol.symbol}${vol.figure}${vol.unit}`, l: "Confirmed volume" }] : []),
  ];
  const v = s.verdict;
  const waiting = s.myApplication?.state === "waiting";
  return (
    <header className="soc-head grid rounded-[24px] bg-surface overflow-hidden min-w-0">
      {/* the cover (the user, 2026-12-03: "societies are dry"): the faces of the companies in it popping in one after another */}
      <div aria-hidden className="soc-cover">
        <span className="soc-cover-faces">
          {s.members.slice(0, 12).map((m, i) => <span key={m.company_id} className="soc-cover-face" style={{ "--i": i } as React.CSSProperties}><IdentitySquare handle={m.handle} size={40} /></span>)}
          {s.members.length > 12 && <span className="soc-cover-more">+{s.members.length - 12}</span>}
        </span>
      </div>
      <div className="grid gap-4 px-5 md:px-7 pb-5 md:pb-6 min-w-0">
        <div className="flex items-end justify-between gap-3 -mt-9 min-w-0">
          <span aria-hidden className="soc-sign relative z-[1] grid place-items-center size-[72px] shrink-0 rounded-[20px] bg-brand-soft text-brand-ink font-display font-[800] text-[26px] tracking-[-0.02em]">{initials(s.name)}</span>
          {s.me ? <span className={`${CHIP} mb-1 bg-verified-room text-verified-deep`}><Icon name="check" size={12} />{ROLE[s.me] ?? "You are a member"}</span>
            : waiting ? <span className={`${CHIP} mb-1 bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink`}>Application sent</span> : null}
        </div>
        <div className="grid gap-1.5 min-w-0">
          <h1 className="font-display font-[800] text-[28px] md:text-[36px] leading-[1] tracking-[-0.035em] break-words">{s.name}{s.demo && <DemoMark />}</h1>
          <span className="flex items-center gap-x-2 gap-y-1 flex-wrap text-[13.5px] text-ink-2">
            {s.owner && <>By <Link href={`/record/${s.owner.handle}`} className="font-semibold text-ink hover:underline underline-offset-2"><Faced face={s.owner.face}>{s.owner.name}</Faced></Link><span aria-hidden className="text-ink-4">·</span></>}
            <span>{n.toLocaleString("en-GB")} {noun(n, "member")}</span>
          </span>
        </div>
        <p className="text-[15px] leading-[1.5] text-ink max-w-[72ch]">{s.purpose}</p>
        {s.me ? (
          <div className="flex gap-2 flex-wrap items-center [&>form>div]:mt-0">
            <ButtonLink href={`/jobs/new?society=${s.id}`} tone="brand">Post a job to this society</ButtonLink>
            <ActForm gate={gate} action={A.leaveAction} submit="Leave" tone="line" confirm={`Leave ${s.name}? You lose its posts and its room-only work, and come back only through its door.`}><input type="hidden" name="societyId" value={s.id} /></ActForm>
          </div>
        ) : (
          // outside: who can join and where the reader stands, then the one act open to them
          <div className="grid gap-3 max-w-[560px] min-w-0">
            <JoinBox kind={s.door_kind} params={s.door_params} verdict={v} settled={waiting} />
            {/* a refusal or a removal says what the runners wrote and when to come back */}
            {!waiting && (v?.refused || v?.removed) && <p className="text-[13.5px] leading-[1.45] text-ink-2">{v.says} {v.wouldPass}</p>}
            {!waiting && s.myApplication?.state === "refused" && !v?.refused && <p className="text-[13.5px] leading-[1.45] text-ink-2">Refused: {(s.myApplication.reason ?? "no reason written").replace(/[.!?\s]+$/, "")}.</p>}
            {waiting ? (s.full && <p className="text-[13px] text-ink-2">{s.full}</p>)
              : v?.clears && s.full ? <div className="flex items-center gap-3 flex-wrap text-[13.5px]"><span className="text-ink-2">{s.full}</span><ButtonLink href="/premium" tone="line" size="sm">See the plans</ButtonLink></div> /* the plan's seats, with what lifts them (Plans p3) */
              : v?.clears ? <div className="[&>form>div]:mt-0"><ActForm gate={gate} action={A.applyAction} submit={v.auto ? "Join" : "Apply"} tone="brand" follow={false}><input type="hidden" name="societyId" value={s.id} /></ActForm></div>
              : null}
          </div>
        )}
      </div>
      <ul className={`grid grid-cols-2 ${figs.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"} gap-px bg-line border-t border-line`}>
        {figs.map((f, i) => (
          <li key={f.l} className={`bg-surface grid gap-1 px-5 md:px-7 py-4 min-w-0 ${figs.length % 2 && i === figs.length - 1 ? "col-span-2 lg:col-span-1" : ""}`}>
            <b className="font-display font-[800] text-[24px] leading-none tracking-[-0.03em] tabular-nums text-ink">{f.v}</b>
            <span className="text-[13px] text-ink-2">{f.l}</span>
          </li>
        ))}
      </ul>
    </header>
  );
}
