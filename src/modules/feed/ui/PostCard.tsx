// One post: the company's confirmed record next to its name, and every act the viewer may take (SPEC §The feed · 1–5, 7).
import { Amount } from "@/ui/Approx";
import { fmtDateTime, DEFAULT_FMT } from "@/core/when";
import Link from "next/link";
import type { Actor } from "@/core/session";
import { Card, Pill, Mono, Input, DemoMark } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { allowed } from "@/core/authz";
import * as A from "@/app/_actions/feed";
import type { feed } from "../queries";

export type FeedPost = Awaited<ReturnType<typeof feed>>[number];

export function PostCard({ p, actor, full = false, quiet = false }: { p: FeedPost; actor: Actor | null; full?: boolean; /** on a list the page says the reason once */ quiet?: boolean }) {
  const can = allowed(actor, "company.act", null);
  const gate = can.ok || !quiet ? can : { ok: false as const, why: "" }; // a viewer reads the Wire; the controls give way to the reason
  const mine = !!actor?.companyId && actor.companyId === p.company_id;
  const tz = actor?.settings ?? DEFAULT_FMT;
  return (
    <Card tone={p.tombstone ? "sunk" : "paper"} className="py-3 text-[13.5px]">
      <div className="text-[12.5px] text-ink-3 flex gap-2 flex-wrap items-center">
        <Link className="font-semibold text-ink hover:underline" href={`/record/${p.company_handle}`}>{p.company_name}</Link>{p.demo && <DemoMark />}
        <span>{p.company_score !== null && <>score {p.company_score} · </>}{p.delivered} delivered</span>{p.person_name && <span>· {p.person_name}</span>}
        <span>· {fmtDateTime(p.created_at, tz)}</span>
        {p.edited_at && <Pill>edited</Pill>}{p.field_name && <Pill hue={{ room: p.hue_room!, deep: p.hue_deep! }}>{p.field_name}</Pill>}{p.topic && <Link href={`/wire?topic=${p.topic}`} scroll={full ? undefined : false}><Pill>#{p.topic}</Pill></Link>}
      </div>
      {p.tombstone ? <p className="mt-1 text-ink-3 italic">This post was removed.</p> : <p className="mt-1 whitespace-pre-wrap">{full ? p.body : <Link href={`/wire/${p.parent_id ?? p.id}`} className="hover:underline">{p.body}</Link>}</p>}
      {p.quote_of_id && <Card tone="sunk" className="mt-2 py-2 text-[13px]">{p.quote_deleted ? <span className="italic text-ink-3">quoted post removed</span> : <><b>{p.quote_company}</b> · {p.quote_body}</>}</Card>}
      {p.job_code && <div className="mt-2 text-[13px]"><Mono className="whitespace-nowrap">{p.job_code}</Mono> · <Link className="underline" href={`/jobs/${p.job_code}`}>{p.job_title}</Link> · {p.job_price !== null && <Amount minor={p.job_price} currency={p.job_currency ?? "GBP"} />} · {p.job_state}</div>}
      {!p.tombstone && actor?.companyId && (
        <div className="mt-2 flex gap-2 flex-wrap items-start text-[12.5px]">
          {p.liked ? <ActForm gate={gate} action={A.unlikeAction} submit={`Liked · ${p.like_count}`} tone="line" follow={false}><input type="hidden" name="postId" value={p.id} /></ActForm> : <ActForm gate={gate} action={A.likeAction} submit={`Like · ${p.like_count}`} tone="line" follow={false}><input type="hidden" name="postId" value={p.id} /></ActForm>}
          {!p.parent_id && <Link href={`/wire/${p.id}`} className="self-center underline">{p.reply_count} repl{p.reply_count === 1 ? "y" : "ies"}</Link>}
          {full && <ActForm gate={gate} action={A.quoteAction} submit="Quote" tone="line" className="flex gap-1 items-end"><input type="hidden" name="quoteOfId" value={p.id} /><Input name="body" aria-label="Body" placeholder="Your words" className="py-1" maxLength={2000} required /></ActForm>}
          {full && p.job_id && !mine && p.job_state === "open" && <ActForm gate={gate} action={A.offerAction} submit="Offer to fill it" tone="dark" follow={false} className="flex gap-1 items-end"><input type="hidden" name="postId" value={p.id} /><Input name="body" aria-label="Body" placeholder="Your offer" className="py-1" maxLength={1000} required /></ActForm>}
          {full && mine && <ActForm gate={gate} action={A.editPostAction} submit="Save edit" tone="line" follow={false} className="flex gap-1 items-end"><input type="hidden" name="postId" value={p.id} /><Input name="body" aria-label="Body" defaultValue={p.body} className="py-1" maxLength={2000} /></ActForm>}
          {full && mine && <ActForm gate={gate} action={A.deletePostAction} submit="Delete" tone="line"><input type="hidden" name="postId" value={p.id} /></ActForm>}
          {full && !mine && <ActForm gate={gate} action={A.reportPostAction} submit="Report" tone="line" follow={false} className="flex gap-1 items-end"><input type="hidden" name="postId" value={p.id} /><Input name="reason" aria-label="Reason" placeholder="why" className="py-1" required /></ActForm>}
        </div>
      )}
    </Card>
  );
}
