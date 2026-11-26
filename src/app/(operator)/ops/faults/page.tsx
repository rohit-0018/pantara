import Link from "next/link";
import Form from "next/form";
import { viewer } from "@/core/session";
import { fmtDateTime } from "@/core/when";
import { faults } from "@/modules/admin/queries";
import { Room, Display, Lead, Card, Mono, Input, Pill } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { faultSeenAction, faultClearAction } from "@/app/_actions/ops";
import { readParams } from "@/core/params";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Faults" };

/** Where a fault came from, in words an operator says. */
function where(route: string | null) {
  if (!route) return null;
  if (route.startsWith("act:")) return `during ${route.slice(4)}`;
  if (route.startsWith("page:")) return `on ${route.slice(5)}`;
  if (route === "job:rails.reconcile") return "hourly payment check";
  if (route.startsWith("job:")) return `background task ${route.slice(4)}`;
  if (route.startsWith("webhook:")) return `notice from ${route.slice(8)}`;
  return route;
}

const RAIL: Record<string, string> = { manual: "bank transfer", usdc: "USDC", stripe: "card" };
/** A fault about a hold reads as the job's money, not a uuid; the job is linked under it. */
function words(f: { message: string; job: { code: string } | null }) {
  if (!f.job) return f.message;
  const t = f.message.replace(/hold [0-9a-f-]{36}(?: \((\w+)\))?/, (_, r?: string) => `the money held for job ${f.job!.code}${r ? ` (${RAIL[r] ?? r})` : ""}`);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export default async function Faults({ searchParams }: { searchParams: Promise<{ code?: string; all?: string }> }) {
  await operatorOnly();
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const sp = await readParams(searchParams);
  const rows = await faults({ code: sp.code, includeCleared: sp.all === "1" });
  const fresh = rows.filter((f) => !f.seen_at && !f.cleared_at).length;
  return (
    <Room>
      <Display>Faults</Display>
      <Lead className="mt-2">
        {rows.length === 0 ? "Every error the platform throws lands here, newest first." : <>{fresh ? <><b className="text-ink">{fresh} new</b> · </> : null}{rows.length} {rows.length === 1 ? "fault" : "different faults"}, newest first. The same fault repeated shows once, with how many times.</>}
      </Lead>
      <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
        <Form action="/ops/faults" scroll={false} className="flex items-center gap-2" role="search">
          <label htmlFor="fault-code" className="sr-only">Find a fault by the code a member quotes</label>
          <Input id="fault-code" name="code" defaultValue={sp.code ?? ""} placeholder="Code a member quotes: PT-XXXXXX" pattern="PT-[A-Z2-9]{6}" className="w-[min(300px,60vw)]" />
          <button className="h-11 shrink-0 rounded-full bg-ink text-paper px-5 text-[13px] font-semibold" type="submit">Find</button>
          {sp.code && <Link href="/ops/faults" scroll={false} className="text-[13px] underline">All faults</Link>}
        </Form>
        <Link className="text-[13px] underline" scroll={false} href={sp.all === "1" ? "/ops/faults" : "/ops/faults?all=1"}>{sp.all === "1" ? "Hide cleared ones" : "Show cleared ones too"}</Link>
      </div>
      {rows.length === 0 ? (
        <div className="mt-5"><EmptyState title={sp.code ? `No fault ${sp.code}` : "Nothing has broken"} what={sp.code ? "The code does not match a recorded fault. Codes are PT- and six characters." : "Faults appear here the moment a page or act throws. This list is read from the database, so an empty list means none, not a lost connection."} /></div>
      ) : (
        <div className="grid gap-2 mt-5">
          {rows.map((f) => (
            <Card key={f.id} tone="sunk" className={`ops-st ops-st-${f.cleared_at ? "off" : f.seen_at ? "warn" : "bad"} py-3`}>
              <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
                <div className="min-w-0 text-[13px]">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!f.seen_at && !f.cleared_at && <span aria-hidden className="inline-block w-[3px] h-[11px] rounded-[2px] shrink-0 bg-brand" />}
                    <span className="font-semibold text-ink">{where(f.route) ?? "fault"}</span>
                    {f.count > 1 && <Pill>{f.count} times</Pill>}
                    {f.seen_at && !f.cleared_at && <Pill>seen</Pill>}
                    {f.cleared_at && <Pill>cleared by {f.cleared_by_email}</Pill>}
                  </div>
                  <p className="mt-1 text-[14px] text-ink break-words max-w-[90ch]">{words(f)}</p>
                  {f.job && <p className="mt-1"><Link href={`/jobs/${f.job.code}`} className="underline font-semibold">Open job {f.job.code}</Link> <span className="text-ink-3">· {f.job.title}</span></p>}
                  <div className="mt-1 text-[12px] text-ink-3 flex gap-x-2 flex-wrap">
                    <Mono className="whitespace-nowrap">{f.code}</Mono>
                    <span>{f.count > 1 ? `${fmtDateTime(f.first, when)} → ${fmtDateTime(f.at, when)}` : fmtDateTime(f.at, when)}</span>
                    {f.person_email && <span>· {f.person_email}</span>}
                    {f.request_id && <span>· request {f.request_id}</span>}
                  </div>
                </div>
                {!f.cleared_at && (
                  <div className="flex gap-2 md:justify-end">
                    {!f.seen_at && <ActForm action={faultSeenAction} submit={f.count > 1 ? "Mark all seen" : "Mark seen"} tone="line" follow={false}><input type="hidden" name="code" value={f.code} /></ActForm>}
                    <ActForm action={faultClearAction} submit={f.count > 1 ? `Clear all ${f.count}` : "Clear"} tone="line" follow={false}><input type="hidden" name="code" value={f.code} /></ActForm>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
      <p className="mt-4 text-[12.5px] text-ink-3">Mark seen keeps a fault in the list; Clear hides it until you show cleared ones.</p>
    </Room>
  );
}
