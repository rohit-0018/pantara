// A society in the directory, made easy to read at a glance (the owner 2026-12-07: "remodify this section, should be very easy to
// understand"): its sign, name and owner, what it is for, who is in it, who can join in plain words, and one clear action at its foot:
// Open, Join or Apply, Application sent, or what the reader still needs.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { ButtonLink, DemoMark } from "@/ui/prim";
import { Icon } from "@/ui/icons";
import { applyAction } from "@/app/_actions/societies";
import type { DirectoryRoom } from "../society-queries";
import { IdentitySquare } from "@/ui/IdentitySquare";
import { Faced } from "@/ui/FaceName";
import { JoinBox } from "./JoinBox";
import { CHIP as PILL, initials } from "./type";
import "./societies.css";

type Gate = { ok: true } | { ok: false; why: string };

export function RoomCard({ s, gate }: { s: DirectoryRoom; gate: Gate }) {
  const members = Number(s.member_count);
  const faces = s.seats.slice(0, 4);
  return (
    <article className="soc-card rounded-[20px] bg-surface p-5 grid grid-rows-[auto_auto_auto_auto_1fr] gap-4 min-w-0 h-full">
      <div className="flex items-start gap-3 min-w-0">
        <span aria-hidden className="grid place-items-center size-11 shrink-0 rounded-[13px] bg-brand-soft text-brand-ink font-display font-[800] text-[16px] tracking-[-0.02em]">{initials(s.name)}</span>
        <div className="grid gap-0.5 min-w-0">
          <span className="flex items-center gap-2 flex-wrap min-w-0">
            <Link href={`/societies/${s.slug}`} className="font-display font-[800] text-[17px] tracking-[-0.025em] leading-tight hover:underline underline-offset-2">{s.name}</Link>
            {s.demo && <DemoMark />}
          </span>
          <span className="text-[12.5px] text-ink-3 truncate">By <Faced face={s.owner_face}>{s.owner_name}</Faced></span>
        </div>
      </div>
      <p className="text-[13.5px] leading-[1.5] text-ink-2 line-clamp-2">{s.purpose}</p>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="inline-flex items-center gap-2 mr-1">
          {faces.length > 0 && <span className="flex -space-x-1.5">{faces.map((m) => <span key={m.handle} title={m.name} className="block rounded-[8px] ring-2 ring-surface overflow-hidden"><IdentitySquare handle={m.handle} size={24} /></span>)}</span>}
          <span className="text-[13px] font-semibold text-ink tabular-nums">{members} {members === 1 ? "member" : "members"}</span>
        </span>
        {s.openWork !== null && s.openWork > 0 && <span className={`${PILL} bg-brand-soft text-brand-ink`}>{s.openWork} open {s.openWork === 1 ? "job" : "jobs"}</span>}
      </div>
      {/* the joining requirement in its own box, with whether the reader meets it (JoinBox) */}
      <JoinBox kind={s.door_kind} params={s.door_params} verdict={s.verdict} settled={s.member || s.waiting} />
      <div className="self-end flex items-center justify-between gap-3 flex-wrap pt-4 border-t border-line text-[13px]">
        {s.member ? <><span className={`${PILL} bg-verified-room text-verified-deep`}><Icon name="check" size={12} />You&apos;re a member</span><ButtonLink href={`/societies/${s.slug}`} tone="line" size="sm">Open</ButtonLink></>
          : s.waiting ? <span className={`${PILL} bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink`}>Application sent</span> /* said here as on the room's page (25 T-2) */
          : !s.verdict ? <Link href={`/join?to=${encodeURIComponent(`/societies/${s.slug}`)}`} className="font-semibold underline underline-offset-4">Join Pantara to take part</Link>
          : s.verdict.clears && s.full ? <><span className="text-ink-2">Your plan&apos;s society limit is reached</span><ButtonLink href="/premium" tone="line" size="sm">See plans</ButtonLink></> /* the plan's seats, with what lifts them (Plans p3) */
          : s.verdict.clears ? <ActForm gate={gate} action={applyAction} submit={s.verdict.auto ? "Join" : "Apply"} tone="brand" follow={false} className="[&>div]:mt-0"><input type="hidden" name="societyId" value={s.id} /></ActForm>
          : null}
        {!s.member && <Link href={`/societies/${s.slug}`} className="ml-auto font-semibold text-ink-2 hover:text-ink underline-offset-4 hover:underline">View</Link>}
      </div>
    </article>
  );
}
