// What members do (design/41): Studio turns, the tools behind them and how they went, the screens people open, and one person's trail.
import Link from "next/link";
import { viewer } from "@/core/session";
import { fmtDateTime } from "@/core/when";
import { readParams } from "@/core/params";
import { activitySummary, toolUse, turnMix, topPages, recentTurns, personTrail, activePeople, type ActivityWindow, type TurnRow } from "@/modules/admin/activity-queries";
import { Room, Display, Lead, Card, Mono, Figure } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Activity" };

const WINDOWS: ActivityWindow[] = [1, 7, 30];
const secs = (ms: number) => (ms >= 10_000 ? `${Math.round(ms / 1000)} s` : `${(ms / 1000).toFixed(1)} s`);
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");
const H2 = ({ children, sub }: { children: React.ReactNode; sub?: string }) => <div className="mt-8 mb-3"><h2 className="text-[17px] font-semibold text-ink">{children}</h2>{sub && <p className="text-[13px] text-ink-3 mt-0.5">{sub}</p>}</div>;
const TH = "text-left font-semibold text-ink-3 text-[12px] px-3 py-2";
const TD = "px-3 py-2 text-[13px] border-t border-line align-top";

export default async function Activity({ searchParams }: { searchParams: Promise<{ days?: string; person?: string; turns?: string }> }) {
  await operatorOnly();
  const when = (await viewer())?.settings;
  const sp = await readParams(searchParams);
  const days = (WINDOWS.find((d) => String(d) === sp.days) ?? 7) as ActivityWindow;
  const which = sp.turns === "failed" || sp.turns === "slow" ? sp.turns : "all";
  const link = (o: { days?: number; person?: string | null; turns?: string }) => {
    const q = new URLSearchParams({ days: String(o.days ?? days) });
    const person = o.person === undefined ? sp.person : o.person;
    if (person) q.set("person", person);
    const t = o.turns ?? which; if (t !== "all") q.set("turns", t);
    return `/ops/activity?${q}`;
  };

  if (sp.person && /^[0-9a-f-]{36}$/i.test(sp.person)) {
    const t = await personTrail(sp.person, days);
    return (
      <Room>
        <Link href={link({ person: null })} className="text-[13px] underline">All activity</Link>
        <Display className="mt-2">{t?.who.name ?? "Nobody"}</Display>
        <Lead className="mt-2">Their Studio turns, the acts they made, and the pages and clicks they allowed Pantara to keep, over the last {days === 1 ? "day" : `${days} days`}.</Lead>
        <Windows days={days} link={link} />
        {!t || !t.trail.length ? <div className="mt-5"><EmptyState title="Nothing in this window" what="Try a longer window." /></div> : (
          <Card tone="sunk" className="mt-5 p-0 overflow-x-auto [&_th]:!static">
            <table className="w-full"><thead><tr><th className={TH}>When</th><th className={TH}>Kind</th><th className={TH}>What</th></tr></thead>
              <tbody>{t.trail.map((x, i) => <tr key={i}><td className={`${TD} whitespace-nowrap text-ink-3`}>{fmtDateTime(x.at, when)}</td><td className={TD}>{x.kind}</td><td className={TD}><Mono>{x.what}</Mono></td></tr>)}</tbody></table>
          </Card>
        )}
      </Room>
    );
  }

  const [s, tools, mix, pages, turns, people] = await Promise.all([activitySummary(days), toolUse(days), turnMix(days), topPages(days), recentTurns(days, which), activePeople(days)]);
  return (
    <Room>
      <Display>Activity</Display>
      <Lead className="mt-2">What members do: every Studio turn (the tools it used, what failed, how long it took), the screens people open and a few tracked clicks. A page or click names the person only when they allowed analytics; nothing anyone typed is kept here.</Lead>
      <Windows days={days} link={link} />

      <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card tone="sunk"><Figure value={s.turns} label="Studio turns" n={s.turns} /></Card>
        <Card tone="sunk"><Figure value={s.people} label={`people in ${s.companies} compan${s.companies === 1 ? "y" : "ies"}`} n={s.turns} /></Card>
        <Card tone="sunk"><Figure value={secs(s.medianMs)} label={`median turn · slowest tenth ${secs(s.p90Ms)}`} n={s.turns} thin={s.turns < 5} /></Card>
        <Card tone="sunk"><Figure value={pct(s.withFailure, s.turns)} label="turns where a tool failed" n={s.turns} thin={s.turns < 5} /></Card>
        <Card tone="sunk"><Figure value={pct(s.refused, s.turns)} label="turns refused or with no answer" n={s.turns} thin={s.turns < 5} /></Card>
        <Card tone="sunk"><Figure value={s.stopped} label="turns the member stopped" n={s.turns} /></Card>
        <Card tone="sunk"><Figure value={s.workspace} label="turns that ran code in a workspace" n={s.turns} /></Card>
        <Card tone="sunk"><Figure value={s.credits.toLocaleString("en-GB")} label="credits the turns cost" n={s.turns} /></Card>
      </div>

      <H2 sub="How often each tool ran in a turn and how often it failed or was refused. A tool that fails often is the first thing to look at.">Studio tools</H2>
      {tools.length === 0 ? <EmptyState title="No turns yet" what="Tools appear once members use the Studio." /> : (
        <Card tone="sunk" className="p-0 overflow-x-auto [&_th]:!static">
          <table className="w-full"><thead><tr><th className={TH}>Tool</th><th className={TH}>Ran</th><th className={TH}>Failed</th><th className={TH}>Failure rate</th></tr></thead>
            <tbody>{tools.map((t) => <tr key={t.tool}><td className={TD}><Mono>{t.tool}</Mono></td><td className={TD}>{t.used}</td><td className={TD}>{t.failed}</td><td className={`${TD} ${t.failed / t.used > 0.2 ? "text-[#c0392b] font-semibold" : ""}`}>{pct(t.failed, t.used)}</td></tr>)}</tbody></table>
        </Card>
      )}

      <div className="grid md:grid-cols-3 gap-3 mt-3">
        {([["Where turns start", mix.surfaces], ["Models", mix.models], ["Plans", mix.plans]] as const).map(([title, rows]) => (
          <Card key={title} tone="sunk"><p className="text-[13px] font-semibold text-ink">{title}</p>
            <ul className="mt-2 grid gap-1 text-[13px]">{rows.length ? rows.map((r) => <li key={r.name} className="flex justify-between gap-3"><Mono>{r.name}</Mono><span>{r.n}</span></li>) : <li className="text-ink-3">None yet</li>}</ul>
          </Card>
        ))}
      </div>

      <H2 sub="Newest first. Open a person to follow their trail.">Turns</H2>
      <div className="flex gap-3 text-[13px] mb-2">{(["all", "failed", "slow"] as const).map((w) => <Link key={w} href={link({ turns: w })} className={w === which ? "font-semibold text-ink" : "underline text-ink-3"}>{w === "all" ? "All" : w === "failed" ? "Something failed" : "Slowest"}</Link>)}</div>
      <Turns rows={turns} when={when} link={link} />

      <div className="grid md:grid-cols-2 gap-3 mt-8">
        <div><H2 sub="Visits by screen; ids and handles are replaced, so screens group together.">Screens</H2>
          <Card tone="sunk" className="p-0 overflow-x-auto [&_th]:!static"><table className="w-full"><thead><tr><th className={TH}>Screen</th><th className={TH}>Visits</th><th className={TH}>People (consented)</th></tr></thead>
            <tbody>{pages.pages.length ? pages.pages.map((p) => <tr key={p.name}><td className={`${TD} w-full`}><Mono className="[overflow-wrap:anywhere]">{p.name}</Mono></td><td className={TD}>{p.visits}</td><td className={TD}>{p.people}</td></tr>) : <tr><td className={TD} colSpan={3}>No visits yet</td></tr>}</tbody></table></Card>
          {pages.clicks.length > 0 && <Card tone="sunk" className="mt-3"><p className="text-[13px] font-semibold">Tracked clicks</p><ul className="mt-2 grid gap-1 text-[13px]">{pages.clicks.map((c) => <li key={c.name} className="flex justify-between"><Mono>{c.name}</Mono><span>{c.n}</span></li>)}</ul></Card>}
        </div>
        <div><H2 sub="Most recently active first.">People</H2>
          <Card tone="sunk" className="p-0 overflow-x-auto [&_th]:!static"><table className="w-full"><thead><tr><th className={TH}>Person</th><th className={TH}>Turns</th><th className={TH}>Pages</th><th className={TH}>Last</th></tr></thead>
            <tbody>{people.length ? people.map((p) => <tr key={p.person_id}><td className={TD}><Link className="underline" href={link({ person: p.person_id })}>{p.person}</Link>{p.company && <span className="block text-[12px] text-ink-3">{p.company}</span>}</td><td className={TD}>{p.turns}</td><td className={TD}>{p.pages}</td><td className={`${TD} sm:whitespace-nowrap text-ink-3`}>{fmtDateTime(new Date(p.last), when)}</td></tr>) : <tr><td className={TD} colSpan={4}>Nobody yet</td></tr>}</tbody></table></Card>
        </div>
      </div>
    </Room>
  );
}

function Windows({ days, link }: { days: number; link: (o: { days: number }) => string }) {
  return <div className="mt-4 flex gap-2">{WINDOWS.map((d) => <Link key={d} href={link({ days: d })} className={`rounded-full px-3 py-1 text-[13px] ${d === days ? "bg-ink text-paper font-semibold" : "bg-sunk text-ink-2"}`}>{d === 1 ? "Today" : `${d} days`}</Link>)}</div>;
}

function Turns({ rows, when, link }: { rows: TurnRow[]; when: Parameters<typeof fmtDateTime>[1]; link: (o: { person?: string | null }) => string }) {
  if (!rows.length) return <EmptyState title="No turns in this window" what="Try a longer window, or another filter." />;
  return (
    <Card tone="sunk" className="p-0 overflow-x-auto [&_th]:!static">
      <table className="w-full"><thead><tr><th className={TH}>When</th><th className={TH}>Who</th><th className={TH}>Where</th><th className={TH}>Took</th><th className={TH}>Tools</th><th className={TH}>Went</th></tr></thead>
        <tbody>{rows.map((t) => (
          <tr key={t.id}>
            <td className={`${TD} whitespace-nowrap text-ink-3`}>{fmtDateTime(new Date(t.at), when)}</td>
            <td className={TD}>{t.person_id ? <Link className="underline" href={link({ person: t.person_id })}>{t.person}</Link> : "–"}{t.company && <span className="block text-[12px] text-ink-3">{t.company} · {t.plan}</span>}</td>
            <td className={TD}>{t.name}<span className="block text-[12px] text-ink-3">{t.data.model ?? "default"}</span></td>
            <td className={`${TD} whitespace-nowrap`}>{secs(t.data.ms ?? 0)}{t.data.credits ? <span className="block text-[12px] text-ink-3">{t.data.credits} cr</span> : null}</td>
            <td className={TD}><Mono>{(t.data.tools ?? []).join(", ") || "none"}</Mono>{t.data.workspace ? <span className="block text-[12px] text-ink-3">{t.data.workspace} workspace step{t.data.workspace === 1 ? "" : "s"}{t.data.preview ? " · preview" : ""}</span> : null}</td>
            <td className={TD}>{t.data.outcome !== "answered" ? <b className="text-[#c0392b]">{t.data.outcome}</b> : t.data.stopped ? <b>stopped</b> : "answered"}{t.data.failed?.length ? <span className="block text-[12px] text-[#c0392b]">failed: {t.data.failed.join(", ")}</span> : null}</td>
          </tr>
        ))}</tbody></table>
    </Card>
  );
}
