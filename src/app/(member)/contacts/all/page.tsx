// All contacts (design/42 C1, C8): the company's contacts and the viewer's private ones, most recently in touch first; search by name,
// company or handle; filter by the viewer's marks, a channel, or who waits on a reply. Add and Import open in dialogs.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { contactsPage } from "@/modules/crm/queries";
import { CHANNELS, CHANNEL_NAME, MARKS, MARK_NAME, type Channel, type Mark } from "@/modules/crm/schema";
import { Head } from "@/modules/crm/ui/Head";
import { AddImport } from "@/modules/crm/ui/AddImport";
import { ContactRows } from "@/modules/crm/ui/ContactRows";

export const metadata = { title: "All contacts" };
type SP = { q?: string; mark?: string; channel?: string; waiting?: string; before?: string; add?: string; import?: string };

export default async function AllContacts({ searchParams }: { searchParams: Promise<SP> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/contacts/all");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Contacts" />;
  const sp = await searchParams;
  const mark = (MARKS as readonly string[]).includes(sp.mark ?? "") ? (sp.mark as Mark) : undefined;
  const channel = (CHANNELS as readonly string[]).includes(sp.channel ?? "") ? (sp.channel as Channel) : undefined;
  const q = sp.q?.trim().slice(0, 80) || undefined;
  const waiting = sp.waiting === "1" ? "1" : undefined;
  const page = await contactsPage(actor, { q, mark, channel, awaiting: !!waiting, before: sp.before?.slice(0, 80) ?? null });
  const href = (x: Partial<SP>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, mark, channel, waiting, ...x })) if (v) u.set(k, v);
    const s = u.toString(); return s ? `/contacts/all?${s}` : "/contacts/all";
  };
  const filtered = !!(q || mark || channel || waiting);
  return (
    <div className="grid gap-6 pt-2 min-w-0">
      <Head here="all" title="All contacts" sub={`${page.total.toLocaleString("en-GB")} ${filtered ? (page.total === 1 ? "matches" : "match") : page.total === 1 ? "person" : "people"}`}
        right={<AddImport start={sp.add ? "add" : sp.import ? "import" : null} />} />
      <div className="grid gap-3">
        <form action="/contacts/all" role="search" className="flex gap-2 max-w-[560px]">
          {mark && <input type="hidden" name="mark" value={mark} />}
          {channel && <input type="hidden" name="channel" value={channel} />}
          <label htmlFor="crm-q" className="sr-only">Search contacts</label>
          <input id="crm-q" name="q" defaultValue={q} className="crm-input" placeholder="A name, a company, an email or @handle" maxLength={80} />
          <button className="crm-btn crm-btn-line">Search</button>
        </form>
        <nav className="flex gap-2 flex-wrap" aria-label="Filters">
          <Link href="/contacts/all" className="crm-mark" aria-current={!filtered ? "true" : undefined}>Everyone</Link>
          <Link href={href({ waiting: waiting ? undefined : "1", before: undefined })} className="crm-mark" aria-current={waiting ? "true" : undefined}>Waiting on you</Link>
          {MARKS.map((m) => <Link key={m} href={href({ mark: mark === m ? undefined : m, before: undefined })} className="crm-mark" aria-current={mark === m ? "true" : undefined}>{MARK_NAME[m]}</Link>)}
          {CHANNELS.filter((c) => c !== "web" && c !== "granola").map((c) => <Link key={c} href={href({ channel: channel === c ? undefined : c, before: undefined })} className="crm-mark" aria-current={channel === c ? "true" : undefined}>{CHANNEL_NAME[c]}</Link>)}
        </nav>
      </div>
      {page.rows.length === 0 ? (
        <div className="crm-block py-10 text-center justify-items-center">
          <h2 className="!justify-center">{filtered ? "Nobody matches" : "Nobody here yet"}</h2>
          <p className="text-[14px] text-ink-2 max-w-[52ch]">{filtered ? "Try fewer filters, or search by an email or a handle." : "Add the people you work with, or import them from LinkedIn, Google, Outlook or your phone. Your team sees them too, unless you keep one private."}</p>
          {filtered && <Link href="/contacts/all" className="crm-btn crm-btn-line mt-2 mb-3">Show everyone</Link>}
        </div>
      ) : <ContactRows rows={page.rows} />}
      {page.next && <Link href={href({ before: page.next })} className="crm-btn crm-btn-line justify-self-center">Older contacts</Link>}
    </div>
  );
}
