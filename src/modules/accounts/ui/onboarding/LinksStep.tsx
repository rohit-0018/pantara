// Question 5 · your links (client checklist, items 80.5 and 81): sign in with LinkedIn for name and photo (when it is switched on), plus
// website, X, GitHub and Instagram. Pantara AI reads the public pages and drafts the work card; LinkedIn's pages are never read. Every drafted
// line arrives marked "Said by them", with who could confirm it, and reaches the card only when the person keeps it.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { Field, Input } from "@/ui/prim";
import { LINK_KINDS, LINK_LABEL, LINK_HINT, type LinkKind } from "../../links";
import { onboardLinksAction, decideLineAction } from "@/app/_actions/onboarding-links";

type Had = { links: { kind: string; url: string; read_at: Date | null; read_problem: string | null }[]; lines: { id: string; part: string; body: string; source_kind: string; source_url: string; confirm_hint: string | null; state: string }[] };

export function LinksStep({ next, submit, had, linkedIn, said }: { next: string; submit: string; had: Had; /** LinkedIn's sign-in is switched on here */ linkedIn: boolean; /** what came back from LinkedIn, if the person just used it */ said?: string }) {
  const url = (k: LinkKind) => had.links.find((l) => l.kind === k)?.url ?? "";
  const problems = had.links.filter((l) => l.read_problem);
  const waiting = had.lines.filter((l) => l.state === "suggested");
  const kept = had.lines.filter((l) => l.state === "kept");
  return (
    <div className="grid gap-6">
      <section className="grid gap-2 rounded-[20px] bg-sunk p-4">
        <p className="text-[15px] font-semibold">Your name and photo from LinkedIn</p>
        {linkedIn
          ? <><p className="text-[13px] text-ink-2">Sign in with LinkedIn and Pantara takes your name and photo, nothing else. It also lets you sign in with LinkedIn from now on.</p>
            <Link href={`/api/auth/linkedin?intent=link&to=${encodeURIComponent("/start?step=links")}`} className="tap-44 w-fit inline-flex items-center h-10 px-4 rounded-full bg-brand-deep text-oink text-[14px] font-semibold">Sign in with LinkedIn</Link></>
          : <p className="text-[13px] text-ink-2">Signing in with LinkedIn is not switched on yet. Put your LinkedIn address below; only the address is kept.</p>}
        {said === "profile" && <p className="text-[13px] font-semibold text-ink">Your name and photo came from LinkedIn.</p>}
        {said && said !== "profile" && <p className="text-[13px] text-ink-2">LinkedIn did not give your name and photo this time. You can carry on without them.</p>}
      </section>
      <ActForm action={onboardLinksAction} submit="Save and read my pages" tone="dark" className="grid gap-4">
        <input type="hidden" name="next" value={next} />
        <div className="grid sm:grid-cols-2 gap-4">
          {LINK_KINDS.map((k) => <Field key={k} label={LINK_LABEL[k]} hint={LINK_HINT[k]}><Input name={k} defaultValue={url(k)} maxLength={300} autoComplete="url" /></Field>)}
        </div>
      </ActForm>
      {problems.length > 0 && <ul className="grid gap-1 text-[12.5px] text-ink-3">{problems.map((p) => <li key={p.kind}>{LINK_LABEL[p.kind as LinkKind] ?? p.kind}: {p.read_problem}</li>)}</ul>}
      {(waiting.length > 0 || kept.length > 0) && (
        <section className="grid gap-3" aria-label="Your work card, drafted">
          <h2 className="text-[17px] font-bold">Drafted for your work card</h2>
          {[...waiting, ...kept].map((l) => (
            <div key={l.id} className="grid gap-2 rounded-[18px] border border-line p-4">
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className="rounded-full bg-sunk px-2.5 py-0.5 font-semibold">Said by them</span>
                <span className="text-ink-3">{l.part === "headline" ? "Headline" : "About you"} · from your {LINK_LABEL[l.source_kind as LinkKind] ?? l.source_kind}</span>
              </div>
              <p className="text-[14.5px]">{l.body}</p>
              {l.confirm_hint && <p className="text-[12.5px] text-ink-3">Who could confirm it: {l.confirm_hint.toLowerCase()}.</p>}
              {l.state === "suggested"
                ? <div className="flex gap-2">
                    <ActForm action={decideLineAction} submit="Keep it" tone="dark" className="[&>div]:mt-0"><input type="hidden" name="id" value={l.id} /><input type="hidden" name="keep" value="1" /></ActForm>
                    <ActForm action={decideLineAction} submit="Drop it" tone="line" className="[&>div]:mt-0"><input type="hidden" name="id" value={l.id} /><input type="hidden" name="keep" value="0" /></ActForm>
                  </div>
                : <p className="text-[12.5px] font-semibold">On your card.</p>}
            </div>
          ))}
        </section>
      )}
      {next && <Link href={`/start?step=${next}`} className="w-fit inline-flex items-center h-11 px-5 rounded-full bg-brand text-[#1b1420] font-semibold">{submit}</Link>}
    </div>
  );
}
