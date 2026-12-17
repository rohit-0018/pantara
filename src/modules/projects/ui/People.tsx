// The project's People panel (Checklist 96-97, design/58): your own part and what it lets you do; everyone on the project with their role;
// adding people, sharing sections with viewers and companies, handing over and closing for the owner; giving bricks out; your own bricks
// with their drafts and checklists; suggested jobs; comments. Each control is drawn only where the act would let it run; otherwise the
// role's reason stands. Pantara AI is not a role: it acts within the owner's rules. Server component.
import { ActForm } from "@/ui/ActForm";
import { WhyNot } from "@/ui/WhyNot";
import { fmtDate, type Fmt } from "@/core/when";
import { addPersonAction, removePersonAction, shareAction, handOverAction, closeProjectAction, reopenProjectAction, handBrickAction, unhandBrickAction, editBrickAction, suggestJobAction, decideSuggestionAction, commentAction } from "@/app/_actions/project-roles";
import type { PeoplePanel } from "../people-queries";
import { ROLE_LABEL, SECTIONS, SECTION_LABEL, type Section } from "../role-queries";

const field = "rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[13px] min-w-0";
const h3 = "text-[13px] font-semibold text-ink";
const Hidden = ({ projectId }: { projectId: string }) => <input type="hidden" name="projectId" value={projectId} />;

function SectionPicks({ on }: { on: Section[] }) {
  return (
    <fieldset className="flex flex-wrap gap-x-3 gap-y-1 text-[12.5px]"><legend className="sr-only">What they can read</legend>
      {SECTIONS.map((s) => <label key={s} className="inline-flex items-center gap-1.5"><input type="checkbox" name="sections" value={s} defaultChecked={on.includes(s)} />{SECTION_LABEL[s]}</label>)}
    </fieldset>
  );
}

export function People({ projectId, read, tz, memory }: { projectId: string; read: PeoplePanel; tz: Fmt; /** the business memory, for a member or a viewer it is shared with */ memory?: { label: string; value: string }[] | null }) {
  const { me } = read;
  const editable = read.handed.filter((b) => b.draft && b.planId).map((b) => ({ key: `${b.planId}:${b.seq}`, title: b.title, scope: b.draft!.scope, criteria: b.draft!.criteria }));
  const shut = me.closed ? "This project is closed: it can be read, not changed." : null;
  const canAdd = !shut && me.runs;
  const working = me.role === "owner" || me.role === "manager" || me.role === "member";
  const others = read.people.filter((p) => p.role !== "owner");
  const handTo = [...read.people.filter((p) => p.role !== "viewer").map((p) => ({ v: `p:${p.personId}`, label: `${p.name} (${ROLE_LABEL[p.role].toLowerCase()})` })), ...read.companies.filter((c) => c.state === "joined").map((c) => ({ v: `c:${c.id}`, label: `${c.name} (company)` }))];
  return (
    <div className="grid gap-4 min-w-0">
      <p className="text-[13px] text-ink-2"><b className="text-ink">You are {me.role === "company" ? "an invited company" : `the ${me.label.toLowerCase()}`}.</b> {me.does} Pantara AI is not a role anyone holds: it acts within the owner&apos;s rules.</p>
      {shut && <WhyNot why={shut} />}

      <ul className="grid gap-2 sm:grid-cols-2">
        {read.people.map((p) => (
          <li key={p.personId} className="grid gap-1 rounded-[12px] bg-paper px-3.5 py-2.5 min-w-0">
            <span className="flex items-baseline justify-between gap-2 min-w-0"><b className="font-semibold text-[14px] text-ink truncate">{p.name}</b><span className="shrink-0 text-[12px] font-semibold text-ink-2">{ROLE_LABEL[p.role]}</span></span>
            {(p.company || p.email) && <span className="text-[12px] text-ink-3 truncate">{[p.company, p.email].filter(Boolean).join(" · ")}</span>}
            {p.bricks > 0 && <span className="text-[12px] text-ink-3">{p.bricks} {p.bricks === 1 ? "brick" : "bricks"} given</span>}
            {p.role === "viewer" && p.named && <span className="text-[12px] text-ink-3">Reads: {p.sections.length ? p.sections.map((s) => SECTION_LABEL[s]).join(", ") : "nothing shared yet"}</span>}
            {canAdd && p.named && p.role !== "owner" && (me.owner || p.role !== "manager") && (
              <ActForm action={removePersonAction} submit="Take off the project" tone="quiet" confirm={`Take ${p.name} off the project? Bricks given to them go back to the managers.`} className="[&>div]:mt-0"><Hidden projectId={projectId} /><input type="hidden" name="personId" value={p.personId} /></ActForm>
            )}
            {me.owner && !shut && p.role === "viewer" && p.named && (
              <ActForm action={shareAction} submit="Share" tone="quiet" follow={false} fleeting className="grid gap-1.5 [&>div]:mt-0"><Hidden projectId={projectId} /><input type="hidden" name="personId" value={p.personId} /><SectionPicks on={p.sections} /></ActForm>
            )}
          </li>
        ))}
        {read.companies.map((c) => (
          <li key={c.id} className="grid gap-1 rounded-[12px] bg-paper px-3.5 py-2.5 min-w-0">
            <span className="flex items-baseline justify-between gap-2 min-w-0"><b className="font-semibold text-[14px] text-ink truncate">{c.name}</b><span className="shrink-0 text-[12px] font-semibold text-ink-2">{c.state === "joined" ? "Invited company" : "Invited, not answered"}</span></span>
            <span className="text-[12px] text-ink-3">Sees its own bricks{c.sections.length ? ` and ${c.sections.map((s) => SECTION_LABEL[s]).join(", ")}` : ""}{c.bricks ? ` · ${c.bricks} ${c.bricks === 1 ? "brick" : "bricks"} given` : ""}</span>
            {me.owner && !shut && c.state === "joined" && (
              <ActForm action={shareAction} submit="Share" tone="quiet" follow={false} fleeting className="grid gap-1.5 [&>div]:mt-0"><Hidden projectId={projectId} /><input type="hidden" name="companyId" value={c.id} /><SectionPicks on={c.sections} /></ActForm>
            )}
          </li>
        ))}
      </ul>

      {canAdd && (
        <div className="grid gap-2">
          <h3 className={h3}>Add someone</h3>
          <ActForm action={addPersonAction} submit="Add to the project" tone="line" follow={false} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] [&>div]:mt-0">
            <Hidden projectId={projectId} />
            <input name="email" type="email" required placeholder="Their email on Pantara" aria-label="Their email on Pantara" className={field} />
            <select name="role" aria-label="Their role" defaultValue="member" className={field}>
              {me.owner && <option value="manager">Manager: runs it day to day</option>}
              <option value="member">Member: works on bricks given to them</option>
              <option value="viewer">Viewer: reads what you share, comments</option>
            </select>
            {me.owner && <div className="sm:col-span-2 grid gap-1"><span className="text-[12px] text-ink-3">A viewer reads:</span><SectionPicks on={[]} /></div>}
          </ActForm>
          <p className="text-[12px] text-ink-3">People you hire from the Market are not added here: they see their job&apos;s page with everything ready.</p>
        </div>
      )}

      {(me.runs || me.role === "company") && !shut && (read.free.length > 0 || read.handed.length > 0) && handTo.length > 0 && (
        <div className="grid gap-2">
          <h3 className={h3}>Give a brick to someone</h3>
          <ActForm action={handBrickAction} submit="Give it" tone="line" follow={false} className="grid gap-2 sm:grid-cols-2 [&>div]:mt-0">
            <Hidden projectId={projectId} />
            <select name="brick" aria-label="The brick" className={field}>{(me.runs ? [...read.free, ...read.handed] : read.handed.filter((b) => b.mine)).map((b) => <option key={b.key} value={b.jobId ? `job:${b.jobId}` : `${b.planId}:${b.seq}`}>{b.title}</option>)}</select>
            <select name="to" aria-label="Who does it" className={field}>{handTo.map((t) => <option key={t.v} value={t.v}>{t.label}</option>)}</select>
          </ActForm>
        </div>
      )}

      {read.handed.length > 0 && (
        <div className="grid gap-2">
          <h3 className={h3}>{me.runs ? "Bricks given out" : "Your bricks"}</h3>
          <ul className="grid gap-1.5">
            {read.handed.map((b) => (
              <li key={b.key} className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line px-3 py-2 text-[13px]">
                <span className="min-w-0"><b className="font-semibold text-ink">{b.title}</b>{b.to && <span className="text-ink-3"> · {b.to}</span>}</span>
                <span className="flex items-center gap-2"><span className="text-ink-2">{b.price ?? "Price not shared"}</span>
                  {me.runs && !shut && b.handId && <ActForm action={unhandBrickAction} submit="Take back" tone="quiet" follow={false} className="[&>div]:mt-0"><Hidden projectId={projectId} /><input type="hidden" name="handId" value={b.handId} /></ActForm>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!shut && editable.length > 0 && (
        <div className="grid gap-2">
          <h3 className={h3}>Drafts and checklists of your bricks</h3>
          {editable.map((b) => (
            <details key={b.key} className="rounded-[10px] border border-line px-3 py-2"><summary className="cursor-pointer text-[13px] font-semibold text-ink">{b.title}</summary>
              <ActForm action={editBrickAction} submit="Save" tone="line" follow={false} keep className="grid gap-2 pt-2 [&>div]:mt-0">
                <Hidden projectId={projectId} /><input type="hidden" name="planId" value={b.key.split(":")[0]} /><input type="hidden" name="seq" value={b.key.split(":")[1]} />
                <input name="title" defaultValue={b.title} aria-label="Title" className={field} />
                <textarea name="scope" defaultValue={b.scope ?? ""} rows={3} aria-label="Draft: what is in and out" placeholder="What is in and what is out" className={field} />
                <textarea name="criteria" defaultValue={b.criteria.join("\n")} rows={3} aria-label="Checklist, one check per line" placeholder="One check per line" className={field} />
              </ActForm>
            </details>
          ))}
        </div>
      )}

      {read.plans && read.plans.length > 0 && (
        <div className="grid gap-2">
          <h3 className={h3}>Plans</h3>
          {read.plans.map((p) => (
            <div key={p.id} className="grid gap-1 rounded-[12px] bg-paper px-3.5 py-2.5">
              <b className="text-[13.5px] font-semibold text-ink">{p.title}</b>
              <ul className="grid gap-0.5">{p.bricks.map((b) => <li key={b.seq} className="flex justify-between gap-2 text-[12.5px]"><span className={b.mine ? "font-semibold text-ink" : "text-ink-2"}>{b.title}{b.mine ? " · yours" : ""}{b.posted ? " · posted" : ""}</span><span className="text-ink-3">{b.price ?? "Price not shared"}</span></li>)}</ul>
            </div>
          ))}
        </div>
      )}

      {memory && memory.length > 0 && (
        <div className="grid gap-1">
          <h3 className={h3}>Business memory</h3>
          <ul className="grid gap-0.5">{memory.map((m) => <li key={m.label} className="text-[12.5px] text-ink-2"><span className="font-semibold text-ink">{m.label}:</span> {m.value}</li>)}</ul>
        </div>
      )}

      {working && !shut && (
        <div className="grid gap-2">
          <h3 className={h3}>Suggest a job</h3>
          <ActForm action={suggestJobAction} submit="Suggest it" tone="line" follow={false} className="grid gap-2 [&>div]:mt-0">
            <Hidden projectId={projectId} />
            <input name="title" required minLength={3} maxLength={160} placeholder="What needs doing" aria-label="What needs doing" className={field} />
            <input name="why" maxLength={400} placeholder="Why (optional)" aria-label="Why" className={field} />
          </ActForm>
          {!me.runs && <p className="text-[12px] text-ink-3">It goes on the to-do list for the owner or a manager to decide.</p>}
        </div>
      )}

      {me.runs && read.suggestions.length > 0 && (
        <div className="grid gap-2">
          <h3 className={h3}>Suggested jobs</h3>
          <ul className="grid gap-1.5">
            {read.suggestions.map((s) => (
              <li key={s.id} className="grid gap-1.5 rounded-[10px] border border-line px-3 py-2 text-[13px]">
                <span><b className="font-semibold text-ink">{s.title}</b> <span className="text-ink-3">· from {s.by}{s.why ? `: ${s.why}` : ""}</span></span>
                {!shut && <div className="flex flex-wrap gap-2">
                  <ActForm action={decideSuggestionAction} submit="Add it as a brick" tone="line" className="[&>div]:mt-0"><input type="hidden" name="suggestionId" value={s.id} /><input type="hidden" name="decision" value="take" /></ActForm>
                  <ActForm action={decideSuggestionAction} submit="Not now" tone="quiet" follow={false} className="[&>div]:mt-0"><input type="hidden" name="suggestionId" value={s.id} /><input type="hidden" name="decision" value="dismiss" /></ActForm>
                </div>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-2">
        <h3 className={h3}>Comments</h3>
        {!shut && <ActForm action={commentAction} submit="Comment" tone="line" follow={false} className="grid gap-2 [&>div]:mt-0"><Hidden projectId={projectId} /><textarea name="body" required maxLength={1000} rows={2} placeholder="Say something to the people on the project" aria-label="Your comment" className={field} /></ActForm>}
        {read.comments.length ? <ul className="grid gap-1.5">{read.comments.map((c) => <li key={c.id} className="text-[13px]"><b className="font-semibold text-ink">{c.by}</b> <span className="text-ink-3">· {fmtDate(c.at, tz)}</span><p className="text-ink-2 [overflow-wrap:anywhere] whitespace-pre-line">{c.body}</p></li>)}</ul> : <p className="text-[12.5px] text-ink-3">No comments yet.</p>}
      </div>

      {me.owner && (
        <div className="grid gap-2 border-t border-line pt-3">
          <h3 className={h3}>Only the owner</h3>
          {!shut && others.some((p) => p.role === "manager") && (
            <ActForm action={handOverAction} submit="Hand the project over" tone="line" confirm="Hand the project over? They become its owner and you stay on as a manager." className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] [&>div]:mt-0">
              <Hidden projectId={projectId} />
              <select name="personId" aria-label="The new owner" className={field}>{others.filter((p) => p.role === "manager").map((p) => <option key={p.personId} value={p.personId}>{p.name}</option>)}</select>
            </ActForm>
          )}
          {me.closed
            ? <ActForm action={reopenProjectAction} submit="Open the project again" tone="line" className="[&>div]:mt-0"><Hidden projectId={projectId} /></ActForm>
            : <ActForm action={closeProjectAction} submit="Close the project" tone="danger" confirm="Close the project? Everyone on it can still read it; nothing more is done in it until you open it again." className="[&>div]:mt-0"><Hidden projectId={projectId} /></ActForm>}
          <p className="text-[12px] text-ink-3">How the project pays and how far managers may go are set by the owner too, in Money and on the project&apos;s pots.</p>
        </div>
      )}
    </div>
  );
}
