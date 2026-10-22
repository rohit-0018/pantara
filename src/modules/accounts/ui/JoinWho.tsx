"use client";
// The two answers on Join: your own name and your username (@tag). The company is set up or joined
// in Stage 3 of onboarding (2026-10-22).
// The handle is suggested from the name while the person has not typed one, and the tag under it follows what is
// typed; both stay uncontrolled so ActForm can put them back after a refusal.
import { useEffect, useRef, useState } from "react";
import { Field, Input } from "@/ui/prim";

/** The name as a handle the act accepts: lowercase letters, digits and single hyphens, 3 to 30 long. */
export const handleFrom = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30)
    .replace(/-+$/, "");

type Said = { ok: boolean; says: string; try?: string[] } | null;

/** "Is it free?" as the handle is typed, a breath after the last key (/api/handle: the verdict Join itself gives).
 *  Nothing is said under three characters, and an answer for a handle no longer in the box is dropped. */
function useHandleCheck(handle: string): [Said, boolean] {
  const [answer, setAnswer] = useState<{ for: string; said: Said }>({ for: "", said: null });
  useEffect(() => {
    if (handle.length < 3) return;
    const ask = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/handle?h=${encodeURIComponent(handle)}`, { signal: ask.signal, cache: "no-store" })
        .then((r) => r.json() as Promise<Said>)
        .then((said) => setAnswer({ for: handle, said }))
        .catch(() => {
          if (!ask.signal.aborted) setAnswer({ for: handle, said: null });
        });
    }, 350);
    return () => {
      clearTimeout(t);
      ask.abort();
    };
  }, [handle]);
  if (handle.length < 3) return [null, false];
  return answer.for === handle ? [answer.said, false] : [null, true];
}

/** `name`: the person's own name when a provider gave one (joining with Google, Microsoft or LinkedIn), put in "Your name". */
export function JoinWho({ name }: { name?: string } = {}) {
  const [handle, setHandle] = useState("");
  const suggested = useRef(""); // the last handle this form filled in; one the person typed is never overwritten
  const [said, busy] = useHandleCheck(handle);
  const box = useRef<HTMLInputElement>(null);
  const take = (h: string) => {
    if (box.current) {
      box.current.value = h;
      box.current.focus();
    }
    setHandle(h);
  };
  const onName = (name: string, form: HTMLFormElement | null) => {
    const box = form?.elements.namedItem("handle");
    if (!(box instanceof HTMLInputElement) || (box.value && box.value !== suggested.current)) return;
    const h = handleFrom(name);
    box.value = h;
    suggested.current = h;
    setHandle(h);
  };
  return (
    <>
      <Field label="Your name" hint="A licence you confirm or work you sign names you.">
        <Input
          name="personName"
          required
          maxLength={120}
          autoComplete="name"
          defaultValue={name}
          placeholder="e.g. Ada Okafor"
          onInput={(e) => onName(e.currentTarget.value, e.currentTarget.form)}
        />
      </Field>
      <Field label="Username (@tag)" hint={`Your tag: @${handle || "username"}. Lowercase letters, digits, hyphens.`}>
        <Input
          ref={box}
          name="handle"
          required
          pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]"
          placeholder="e.g. ada-okafor"
          onInput={(e) => setHandle(e.currentTarget.value.trim().toLowerCase())}
          aria-describedby="handle-said"
          aria-invalid={said && !said.ok ? true : undefined}
        />
      </Field>
      <div id="handle-said" aria-live="polite" className="-mt-2 min-h-[1.25rem] text-[12.5px]">
        {busy ? (
          <span className="text-ink-2">Checking…</span>
        ) : said?.ok ? (
          <span className="font-semibold" style={{ color: "var(--color-verified-deep)" }}>
            ✓ {said.says}
          </span>
        ) : said ? (
          <span className="grid gap-1.5">
            <span className="font-semibold" style={{ color: "var(--color-disputed-deep)" }}>
              {said.says}
            </span>
            {said.try && said.try.length > 0 && (
              <span className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Free handles">
                <span className="text-ink-2">Free:</span>
                {said.try.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => take(h)}
                    className="rounded-full border border-line bg-surface px-2.5 py-0.5 font-semibold hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    {h}
                  </button>
                ))}
              </span>
            )}
          </span>
        ) : null}
      </div>
    </>
  );
}
