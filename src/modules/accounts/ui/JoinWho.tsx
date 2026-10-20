"use client";
// The first three answers on Join, asked in the order a person thinks them: company or individual, then the name that fits
// that answer, then the address. An individual is asked for their own name, never a company's (2026-10-16).
// The handle is suggested from the name while the person has not typed one, and the page address under it follows what is
// typed; both stay uncontrolled so ActForm can put them back after a refusal.
import { useEffect, useRef, useState } from "react";
import { Field, Input } from "@/ui/prim";

const KINDS = [
  { id: "company", label: "A company", says: "Invite colleagues once you are in." },
  { id: "individual", label: "Just me", says: "You work under your own name." },
] as const;

/** The name as a handle the act accepts: lowercase letters, digits and single hyphens, 3 to 30 long. */
export const handleFrom = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30).replace(/-+$/, "");

type Said = { ok: boolean; says: string; try?: string[] } | null;

/** "Is it free?" as the handle is typed, a breath after the last key (/api/handle: the verdict Join itself gives; client call 2026-10-19,
 *  item 23). Nothing is said under three characters, and an answer for a handle no longer in the box is dropped. */
function useHandleCheck(handle: string): [Said, boolean] {
  // the answer is kept with the handle it was for: one for an older handle is simply not this one's, so nothing is reset by hand
  const [answer, setAnswer] = useState<{ for: string; said: Said }>({ for: "", said: null });
  useEffect(() => {
    if (handle.length < 3) return;
    const ask = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/handle?h=${encodeURIComponent(handle)}`, { signal: ask.signal, cache: "no-store" })
        .then((r) => r.json() as Promise<Said>).then((said) => setAnswer({ for: handle, said }))
        .catch(() => { if (!ask.signal.aborted) setAnswer({ for: handle, said: null }); }); // offline: Join still says it on submit
    }, 350);
    return () => { clearTimeout(t); ask.abort(); };
  }, [handle]);
  if (handle.length < 3) return [null, false];
  return answer.for === handle ? [answer.said, false] : [null, true];
}

/** `name`: the person's own name when a provider gave one (joining with Google, Microsoft or LinkedIn), put in "Your name". */
export function JoinWho({ name }: { name?: string } = {}) {
  const [kind, setKind] = useState<"company" | "individual">("company");
  const [handle, setHandle] = useState("");
  const suggested = useRef(""); // the last handle this form filled in; one the person typed is never overwritten
  const person = kind === "individual";
  const [said, busy] = useHandleCheck(handle);
  const box = useRef<HTMLInputElement>(null);
  const take = (h: string) => { if (box.current) { box.current.value = h; box.current.focus(); } setHandle(h); };
  const onName = (name: string, form: HTMLFormElement | null) => {
    const box = form?.elements.namedItem("handle");
    if (!(box instanceof HTMLInputElement) || (box.value && box.value !== suggested.current)) return;
    const h = handleFrom(name);
    box.value = h; suggested.current = h; setHandle(h);
  };
  return (
    <>
      <fieldset className="grid gap-2">
        <legend className="block text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1.5">Company or individual?</legend>
        <div className="grid grid-cols-2 gap-2">
          {KINDS.map((k) => (
            <label key={k.id} className="cursor-pointer rounded-[14px] px-4 py-3 grid gap-0.5 bg-sunk text-ink has-[:checked]:bg-brand-deep has-[:checked]:text-oink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand">
              <span className="flex items-center gap-2 font-semibold text-[14px]"><input type="radio" name="kind" value={k.id} checked={kind === k.id} onChange={() => setKind(k.id)} className="accent-brand" />{k.label}</span>
              <span className={`text-[12px] ${kind === k.id ? "text-oink-2" : "text-ink-2"}`}>{k.says}</span>
            </label>
          ))}
        </div>
        {person && <span className="text-[12.5px] text-ink-3">You can make a company later and act as either.</span>}
      </fieldset>
      <Field label={person ? "Your name" : "Company name"} hint={person ? "As people who pay you know you." : undefined}>
        <Input name="companyName" required maxLength={120} autoComplete={person ? "name" : "organization"} placeholder={person ? "e.g. Ada Okafor" : "e.g. Northwind Audits Ltd"} onInput={(e) => onName(e.currentTarget.value, e.currentTarget.form)} />
      </Field>
      {!person && (
        <Field label="Your name" hint="A licence you confirm or work you sign names you, not only the company.">
          <Input name="personName" required maxLength={120} autoComplete="name" defaultValue={name} placeholder="e.g. Ada Okafor" />
        </Field>
      )}
      <Field label="Handle" hint={`Your page: pantara/record/${handle || "your-handle"}. Lowercase letters, digits, hyphens.`}>
        {/* the hyphen is escaped: browsers compile pattern with the v flag, where a bare "-" at the end of a class is an error */}
        <Input ref={box} name="handle" required pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]" placeholder={person ? "e.g. ada-okafor" : "e.g. northwind-audits"} onInput={(e) => setHandle(e.currentTarget.value.trim().toLowerCase())}
          aria-describedby="handle-said" aria-invalid={said && !said.ok ? true : undefined} />
      </Field>
      <div id="handle-said" aria-live="polite" className="-mt-2 min-h-[1.25rem] text-[12.5px]">
        {busy ? <span className="text-ink-2">Checking…</span> : said?.ok ? <span className="font-semibold" style={{ color: "var(--color-verified-deep)" }}>✓ {said.says}</span> : said ? (
          <span className="grid gap-1.5">
            <span className="font-semibold" style={{ color: "var(--color-disputed-deep)" }}>{said.says}</span>
            {said.try && said.try.length > 0 && (
              <span className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Free handles">
                <span className="text-ink-2">Free:</span>
                {said.try.map((h) => <button key={h} type="button" onClick={() => take(h)} className="rounded-full border border-line bg-surface px-2.5 py-0.5 font-semibold hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">{h}</button>)}
              </span>
            )}
          </span>
        ) : null}
      </div>
    </>
  );
}
