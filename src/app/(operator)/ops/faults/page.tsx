import { viewer } from "@/core/session";
import { fmtDateTime } from "@/core/when";
import { faults } from "@/modules/admin/queries";
import { Room, Display, Lead, Card, Mono, Field, Input, Pill } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { faultSeenAction, faultClearAction } from "@/app/_actions/ops";

export const metadata = { title: "Faults" };

export default async function Faults({ searchParams }: { searchParams: Promise<{ code?: string; all?: string }> }) {
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const sp = await searchParams;
  const rows = await faults({ code: sp.code, includeCleared: sp.all === "1" });
  return (
    <Room>
      <Display>Faults</Display>
      <Lead className="mt-2">Every error the platform threw, newest first. A member quotes the code; it matches one row here.</Lead>
      <form method="get" className="mt-4 flex gap-2 items-end max-w-[420px]">
        <Field label="Find a code"><Input name="code" defaultValue={sp.code ?? ""} placeholder="PT-XXXXXX" pattern="PT-[A-Z2-9]{6}" /></Field>
        <button className="rounded-full bg-sunk px-4 py-2.5 text-[13px] font-semibold" type="submit">Find</button>
        <span className="text-[12.5px] text-ink-3 pb-3">Mark seen keeps a fault in the list; Clear hides it until you show cleared ones.</span> <a className="text-[12.5px] underline pb-3" href={sp.all === "1" ? "/ops/faults" : "/ops/faults?all=1"}>{sp.all === "1" ? "Hide cleared" : "Show cleared"}</a>
      </form>
      {rows.length === 0 ? (
        <div className="mt-5"><EmptyState title={sp.code ? `No fault ${sp.code}` : "Nothing has broken"} what={sp.code ? "The code does not match a recorded fault. Codes are PT- and six characters." : "Faults appear here the moment a page or act throws. This list is read from the database, so an empty list means none, not a lost connection."} /></div>
      ) : (
        <div className="grid gap-2 mt-5">
          {rows.map((f) => (
            <Card key={f.id} tone="sunk" className="py-3">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="text-[13px] min-w-0">
                  <div><Mono className="font-semibold">{f.code}</Mono> <span className="text-ink-3">{fmtDateTime(f.at, when)}</span> {f.route && <Pill className="ml-1">{f.route.startsWith("act:") ? `during ${f.route.slice(4)}` : f.route.startsWith("page:") ? `on ${f.route.slice(5)}` : f.route}</Pill>} {f.seen_at && !f.cleared_at && <Pill className="ml-1">seen</Pill>} {f.cleared_at && <Pill className="ml-1">cleared by {f.cleared_by_email}</Pill>}</div>
                  <div className="mt-1 break-words">{f.message}</div>
                  {(f.person_email || f.request_id) && <div className="text-ink-3 text-[12px] mt-1">{f.person_email}{f.request_id && <> · request {f.request_id}</>}</div>}
                </div>
                {!f.cleared_at && (
                  <div className="flex gap-2">
                    {!f.seen_at && <ActForm action={faultSeenAction} submit="Mark seen" tone="line" follow={false}><input type="hidden" name="code" value={f.code} /></ActForm>}
                    <ActForm action={faultClearAction} submit="Clear" tone="line" follow={false}><input type="hidden" name="code" value={f.code} /></ActForm>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </Room>
  );
}
