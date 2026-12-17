// Adding someone (Checklist 93.1): on Pantara by their @handle (or a scan of their code, or one tap on their profile); not on Pantara by
// name with an email (they get an invitation) or a link. A "met at" note is yours alone. Your own code beside it, for the other person to
// scan. The contacts list stays hidden (design/59): this is a small list of people, not an address book.
import { H, Label } from "@/ui/proto";
import { Field, Input } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { addSomeoneAction } from "@/app/_actions/synergy";

type Gate = { ok: true } | { ok: false; why: string };

export function AddSomeone({ gate, code }: { gate: Gate; code: { url: string; svg: string } | null }) {
  return (
    <section id="add" className="grid gap-3 scroll-mt-20">
      <H level={2} sub="Right after, you see what you could do together, both ways.">Add someone you met</H>
      <div className="grid gap-4 md:grid-cols-[1fr_auto] items-start">
        <div className="grid gap-4">
          <ActForm gate={gate} action={addSomeoneAction} submit="Add them" tone="brand" className="grid gap-2 md:grid-cols-2 items-end">
            <Field label="On Pantara: their @handle or record address"><Input name="handle" maxLength={80} placeholder="@sol-okafor" required /></Field>
            <Field label="Where you met (optional, only you see it)"><Input name="metAt" maxLength={200} /></Field>
          </ActForm>
          <details className="text-[13px] [&[open]>summary]:mb-2">
            <summary className="cursor-pointer font-semibold w-fit">Not on Pantara yet?</summary>
            <ActForm gate={gate} action={addSomeoneAction} submit="Add them" tone="line" className="grid gap-2 md:grid-cols-2 items-end">
              <Field label="Their name"><Input name="name" maxLength={120} required /></Field>
              <Field label="Email (we send one invitation)"><Input name="email" type="email" maxLength={254} /></Field>
              <Field label="Or a link to them, such as their website"><Input name="link" type="url" maxLength={300} placeholder="https://" /></Field>
              <Field label="Where you met (optional, only you see it)"><Input name="metAt" maxLength={200} /></Field>
            </ActForm>
          </details>
        </div>
        {code && (
          <figure className="grid gap-1.5 justify-items-center rounded-[20px] bg-surface p-4 w-[200px]">
            <Label>Your code</Label>
            <div className="w-[160px] h-[160px] bg-white rounded-[8px] p-1.5 [&>svg]:w-full [&>svg]:h-full" role="img" aria-label="A code that adds you, for the other person to scan" dangerouslySetInnerHTML={{ __html: code.svg }} />
            <figcaption className="text-[12px] text-ink-2 text-center">They scan it with their phone and add you in one tap.</figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}
