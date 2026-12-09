// Today (design/42 C3; client chat 2026-12-03: "a daily dashboard view of the central nerve portal"): who to write to and why, who waits on you,
// news from the people you track, close friends' life news, reading on your topics, and the ways in your watches found.
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { today } from "@/modules/crm/today";
import { Head } from "@/modules/crm/ui/Head";
import { Deck } from "@/modules/crm/ui/Deck";
import { Waiting, Updates, Life, Reading, Finds } from "@/modules/crm/ui/TodayParts";

export const metadata = { title: "Contacts" };

export default async function Today() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/contacts");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Contacts" />;
  const t = (await today(actor))!;
  const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: actor.settings.timezone }).format(new Date());
  const figs = [
    { n: t.counts.all, label: t.counts.all === 1 ? "contact" : "contacts" },
    { n: t.counts.week, label: "in touch this week" },
    { n: t.counts.waiting, label: "waiting on you" },
    { n: t.counts.watches, label: t.counts.watches === 1 ? "watch running" : "watches running" },
  ];
  const add = <Link href="/contacts/all?add=1" className="crm-btn crm-btn-brand">Add a contact</Link>;
  return (
    <div className="grid gap-7 pt-2 min-w-0">
      <Head here="today" title="Today" sub={day} right={<>{add}<Link href="/contacts/all?import=1" className="crm-btn crm-btn-line">Import</Link></>} />
      <ul className="crm-strip" aria-label="Your contacts in figures">
        {figs.map((f) => <li key={f.label}><b className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums">{f.n.toLocaleString("en-GB")}</b><span className="text-[13px] text-ink-2">{f.label}</span></li>)}
      </ul>
      <section className="crm-deck grid gap-2" aria-labelledby="crm-engage">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <h2 id="crm-engage" className="font-display font-[800] text-[24px] md:text-[28px] tracking-[-0.035em] leading-none">Engage next</h2>
          <p className="text-[13.5px] text-ink-2">Who to write to now, and why</p>
        </div>
        {t.engage.length === 0 ? (
          <p className="text-[14.5px] text-ink-2 max-w-[60ch] pt-3">{t.counts.all ? "Nobody needs a message today. As people write to you, go quiet, or have news, they come up here with the reason." : "Add or import the people you work with. Pantara weighs who is waiting on you, who went quiet, whose company fits yours and who had news, and puts the ones worth a message here."}{" "}
            {!t.counts.all && <Link href="/contacts/all?import=1" className="font-semibold text-ink underline underline-offset-4">Import from LinkedIn or your phone</Link>}</p>
        ) : <Deck cards={t.engage.map((c) => ({ id: c.id, name: c.name, sub: [c.headline, c.linked_name ?? c.org].filter(Boolean).join(" at ") || null, reasons: c.engage.reasons, channels: c.channels.length ? c.channels : ["email", "linkedin", "x"], channel: c.channel }))} />}
      </section>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start">
        <div className="grid gap-5 min-w-0">
          <Waiting rows={t.awaiting} />
          <Updates rows={t.updates} priority={t.marked.priority} />
        </div>
        <div className="grid gap-5 min-w-0">
          <Life rows={t.life} close={t.marked.close} />
          <Reading rows={t.reading} topics={t.topics} favourites={t.marked.favourite} />
          <Finds rows={t.finds} watches={t.counts.watches} />
        </div>
      </div>
    </div>
  );
}
