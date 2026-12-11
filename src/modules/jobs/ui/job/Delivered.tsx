// What the holder hands over (status report 2026-12-11, B16): the fields on Declare done, and what came with a delivery on the job's page,
// to its two sides and an operator.
import { Field, Input, Textarea } from "@/ui/prim";
import { FileInput } from "@/ui/FileInput";
import { Icon } from "@/ui/icons";
import { DELIVERY_ACCEPT } from "../../schema";
import type { Delivery } from "../../queries";

export function DeliverFields() {
  return (
    <>
      <Field label="Link to the work (optional)"><Input name="link" type="url" inputMode="url" maxLength={500} placeholder="https://" /></Field>
      <Field label="File (optional)" hint="PDF, picture or text, up to 10 MB. For anything else, share a link."><FileInput name="file" accept={DELIVERY_ACCEPT} /></Field>
      <Field label="Note (optional)"><Textarea name="note" rows={2} maxLength={2000} /></Field>
    </>
  );
}

const door = "inline-flex items-center gap-1.5 h-10 max-md:h-11 px-4 rounded-full border border-line bg-surface text-[13.5px] font-semibold text-ink hover:border-ink/30 max-w-full min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
export function Delivered({ items, who }: { items: Delivery[]; who: string }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="delivered-h" className="grid gap-3 pt-4 border-t border-line min-w-0">
      <h3 id="delivered-h" className="text-[15px] font-semibold text-ink">What {who} delivered</h3>
      {items.map((d) => (
        <div key={d.id} className="grid gap-2.5 min-w-0">
          {d.note && <p className="text-[14px] text-ink-2 whitespace-pre-line break-words">{d.note}</p>}
          {(d.link || d.fileId) && <div className="flex flex-wrap gap-2 min-w-0">
            {d.link && <a href={d.link} target="_blank" rel="noopener noreferrer nofollow ugc" className={door}><span className="truncate">{d.link.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")}</span><Icon name="arrow" size={13} className="shrink-0" /></a>}
            {d.fileId && <a href={`/f/${d.fileId}`} target="_blank" rel="noreferrer" className={door}>Open the file</a>}
          </div>}
        </div>
      ))}
    </section>
  );
}
