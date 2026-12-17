// What the founder's answers changed (Checklist 32: "each template shows what the founder's answers changed"): on the plan and the project, the
// template the plan was cut from, each answer given, and the jobs that answer left out or added. Read from the plan and its template
// (template-queries templateChanges); the same words the project's conversation opened on, kept where the plan is.
export type Fitted = { label: string; title: string; answers: { ask: string; said: string; dropped: string[]; added: string[] }[] };

/** The fold's one line: the template and how many jobs the answers moved. */
export function fittedLine(items: Fitted[]): string {
  return items.map((f) => {
    const moved = f.answers.reduce((n, a) => n + a.dropped.length + a.added.length, 0);
    return `"${f.title}" · ${f.answers.length ? `${f.answers.length} answer${f.answers.length === 1 ? "" : "s"}, ${moved ? `${moved} job${moved === 1 ? "" : "s"} changed` : "nothing changed"}` : "as written"}`;
  }).join(" · ");
}

export function TemplateChanges({ items }: { items: Fitted[] }) {
  return (
    <div className="grid gap-3">
      {items.map((f) => (
        <div key={f.label} className="grid gap-2">
          <p className="text-[13px] text-ink-2">From the template <b className="text-ink">&ldquo;{f.title}&rdquo;</b>{f.answers.length ? ", fitted to your answers:" : ", as written: no questions were answered."}</p>
          {f.answers.length > 0 && (
            <ul className="grid gap-1.5">{f.answers.map((a) => (
              <li key={a.ask} className="grid gap-0.5 rounded-[12px] bg-paper px-3.5 py-2.5 text-[13px]">
                <span className="text-ink-3">{a.ask}</span>
                <b className="text-[14px] font-semibold text-ink">{a.said}</b>
                <span className="text-ink-2">
                  {!a.dropped.length && !a.added.length ? "Changed nothing: the template as written." : [a.dropped.length ? `Left out: ${a.dropped.join(" · ")}` : "", a.added.length ? `Added: ${a.added.join(" · ")}` : ""].filter(Boolean).join(". ")}
                </span>
              </li>))}</ul>
          )}
        </div>
      ))}
    </div>
  );
}
