// AI answers → First-party (GEO spec §9.6, §26): what Google itself reports for the company's site in AI Overviews and AI Mode, and the
// visits AI assistants sent, from the company's own Search Console and GA4. Two panels, each labelled for what it is, apart from the
// simulated answers on the Report tab (§26.1: "not merged invisibly into simulated prompt visibility").
import { ActForm } from "@/ui/ActForm";
import { ButtonLink, Figure } from "@/ui/prim";
import { WhyNot } from "@/ui/WhyNot";
import { LoginNote } from "@/modules/accounts/ui/LoginNote";
import { chooseGoogleDataAction, syncGoogleDataAction, disconnectGoogleDataAction } from "@/app/_actions/seo";
import { AI_SOURCES } from "../first-party";
import type { FirstPartyLink, Choices, GoogleFirstParty, ReferralFirstParty, Count, Ranked } from "../first-party-queries";

type Gate = { ok: true } | { ok: false; why: string };

const NOTES: Record<string, { tone: "ok" | "no"; says: string }> = {
  connected: { tone: "ok", says: "Google connected. Choose the Search Console site and the Analytics property below." },
  cancelled: { tone: "no", says: "Google was not connected: you stopped on Google's screen." },
  scopes: { tone: "no", says: "Google did not give Pantara Search Console or Analytics. Connect again and leave at least one of the boxes ticked." },
  plan: { tone: "no", says: "First-party data is part of House, with the rest of SEO & GEO." },
  denied: { tone: "no", says: "Only someone who may edit the company can connect its Google data." },
  expired: { tone: "no", says: "That took too long. Press Connect Google again." },
  failed: { tone: "no", says: "Google did not connect. Try again in a moment." },
};
export const firstPartyNote = (w: string | undefined) => (w ? NOTES[w] ?? null : null);

const n = (v: number) => Math.round(v).toLocaleString("en-GB");
const pct = (v: number | null) => (v === null ? "n/a" : `${(v * 100).toFixed(v < 0.01 ? 2 : 1)}%`);
const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const money = (minor: number, currency: string, digits: number) => (minor / 10 ** digits).toLocaleString("en-GB", { style: "currency", currency });
const COUNTRY = new Intl.DisplayNames(["en"], { type: "region" });
/** Search Console gives ISO 3166-1 alpha-3; Intl names alpha-2, so the common ones are mapped and the rest shown as Google gave them. */
const A3: Record<string, string> = { gbr: "GB", usa: "US", irl: "IE", can: "CA", aus: "AU", nzl: "NZ", ind: "IN", deu: "DE", fra: "FR", esp: "ES", ita: "IT", nld: "NL", bel: "BE", che: "CH", aut: "AT", swe: "SE", nor: "NO", dnk: "DK", fin: "FI", pol: "PL", prt: "PT", bra: "BR", mex: "MX", jpn: "JP", sgp: "SG", are: "AE", zaf: "ZA" };
const country = (c: string) => { const a2 = A3[c]; try { return a2 ? COUNTRY.of(a2) ?? c.toUpperCase() : c.toUpperCase(); } catch { return c.toUpperCase(); } };
const device = (d: string) => d.charAt(0).toUpperCase() + d.slice(1);
const path = (u: string) => { try { const x = new URL(u); return x.pathname + x.search || "/"; } catch { return u || "/"; } };

function Panel({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[18px] bg-surface px-5 py-4 grid gap-4 shadow-[inset_0_0_0_1px_var(--color-line)] min-w-0">
      <header className="grid gap-0.5">
        <h2 className="text-[16px] font-semibold text-ink">{title}</h2>
        <p className="text-[12.5px] text-ink-2">{sub}</p>
      </header>
      {children}
    </section>
  );
}
function Change({ c }: { c: Count }) { return c.change ? <span className="text-[12px] text-ink-3">{c.change}</span> : null; }
function List({ label, rows, show, unit }: { label: string; rows: Ranked[]; show: (k: string) => string; unit: string }) {
  if (!rows.length) return null;
  return (
    <div className="grid gap-1.5 min-w-0">
      <h3 className="text-[12.5px] font-semibold text-ink-2">{label}</h3>
      <ol className="grid gap-1">
        {rows.map((r) => (
          <li key={r.key} className="flex items-baseline justify-between gap-3 text-[13px] min-w-0">
            <span className="truncate" title={r.key}>{show(r.key)}</span>
            <span className="tabular-nums text-ink-2 shrink-0">{n(r.now)} {unit} · {pct(r.share)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function GooglePanel({ g }: { g: GoogleFirstParty | null }) {
  return (
    <Panel title="Google first-party visibility" sub="Google's own count for your site in AI Overviews and AI Mode, from your Search Console. Real searches, not Pantara's sample questions.">
      {!g ? <p className="text-[13.5px] text-ink-2">Nothing read yet. Google&rsquo;s figures arrive two or three days late; the first read can show an empty month for a new site.</p> : (
        <>
          <p className="text-[12px] text-ink-3">{day(g.from)} to {day(g.to)}, the last 28 days Google has figures for.</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div><Figure value={n(g.impressions.now)} label="Impressions in AI features" n={g.days} source="days" thin={g.thin} /><Change c={g.impressions} /></div>
            <div><Figure value={n(g.clicks.now)} label="Clicks from AI features" n={g.days} source="days" thin={g.thin} /><Change c={g.clicks} /></div>
            <Figure value={pct(g.ctr)} label="Click rate in AI features" n={g.impressions.now} source="impressions" thin={g.thin || !g.impressions.now} />
            <Figure value={pct(g.share)} label="Of all your Search impressions" n={g.allImpressions} source="impressions" thin={g.thin || !g.allImpressions} />
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <List label="Pages" rows={g.pages} show={path} unit="impr." />
            <List label="Countries" rows={g.countries} show={country} unit="impr." />
            <List label="Devices" rows={g.devices} show={device} unit="impr." />
          </div>
        </>
      )}
    </Panel>
  );
}

export function ReferralPanel({ r }: { r: ReferralFirstParty | null }) {
  return (
    <Panel title="Visits from AI assistants" sub={`From your Google Analytics: sessions whose source was ${AI_SOURCES.map((a) => a.name).join(", ")}. Analytics has no AI channel of its own, so Pantara picks them out by source; a visit an assistant does not mark is not counted.`}>
      {!r ? <p className="text-[13.5px] text-ink-2">No visits from AI assistants read yet.</p> : (
        <>
          <p className="text-[12px] text-ink-3">{day(r.from)} to {day(r.to)}.</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div><Figure value={n(r.sessions.now)} label="Sessions from AI assistants" n={r.days} source="days" thin={r.thin} /><Change c={r.sessions} /></div>
            <div><Figure value={n(r.keyEvents.now)} label="Key events from them" n={r.sessions.now} source="sessions" thin={r.thin || !r.sessions.now} /><Change c={r.keyEvents} /></div>
            {r.revenue.length ? r.revenue.slice(0, 2).map((m) => <Figure key={m.currency} value={money(m.minor, m.currency, m.digits)} label={`Revenue from them (${m.currency})`} n={r.sessions.now} source="sessions" thin={r.thin} />)
              : <Figure value="none" label="Revenue from them" source="no revenue recorded in Analytics" thin={r.thin} />}
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <List label="By assistant" rows={r.assistants} show={(k) => k} unit="sessions" />
            <List label="Landing pages" rows={r.pages} show={(k) => k || "/"} unit="sessions" />
          </div>
        </>
      )}
    </Panel>
  );
}

function Choose({ link, choices, gate }: { link: FirstPartyLink; choices: Choices; gate: Gate }) {
  if (!choices.ok) return <p className="text-[13px] text-ink-2">{choices.says}</p>;
  const field = "w-full rounded-[12px] bg-sunk px-3 py-2 text-[13.5px]";
  return (
    <ActForm action={chooseGoogleDataAction} submit="Save" tone="line" gate={gate} keep className="grid md:grid-cols-2 gap-3 items-end">
      <label className="grid gap-1 text-[12.5px] font-semibold text-ink-2">Search Console site
        <select name="site" defaultValue={link.site ?? ""} className={field}>
          <option value="">Do not read Search Console</option>
          {choices.sites.map((s) => <option key={s.url} value={s.url}>{s.url.replace(/^sc-domain:/, "")}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-[12.5px] font-semibold text-ink-2">Analytics property
        <select name="property" defaultValue={link.property ?? ""} className={field}>
          <option value="">Do not read Analytics</option>
          {choices.properties.map((p) => <option key={p.id} value={p.id}>{p.name}{p.account ? ` (${p.account})` : ""}</option>)}
        </select>
      </label>
    </ActForm>
  );
}

/** The tab: connect, choose, and the two panels. `choices` is asked of Google only when the link is live. */
export function FirstParty({ link, choices, google, referral, gate, word, canConnect }: {
  link: FirstPartyLink | null; choices: Choices | null; google: GoogleFirstParty | null; referral: ReferralFirstParty | null; gate: Gate; word?: string; canConnect: boolean;
}) {
  return (
    <div className="grid gap-4 min-w-0">
      <LoginNote note={firstPartyNote(word)} />
      <section className="rounded-[18px] bg-surface px-5 py-4 grid gap-3 shadow-[inset_0_0_0_1px_var(--color-line)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid gap-0.5 min-w-0 flex-[1_1_260px]">
            <b className="text-[14px] font-semibold">Your own Google data</b>
            <span className="text-[12.5px] text-ink-2">
              {!link ? "Connect the company's Google account to read Search Console and Analytics. Read-only: Pantara never changes anything there."
                : link.state === "reconnect" ? `Google stopped Pantara's access for ${link.email}. Connect again to go on.`
                : `Connected as ${link.email}${link.by ? ` by ${link.by}` : ""}. ${link.syncedAt ? `Read ${link.syncedAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC; again every day.` : "Not read yet."}`}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {gate.ok && canConnect && (!link || link.state === "reconnect") && <ButtonLink href="/api/connectors/google-data" plain size="sm">{link ? "Connect again" : "Connect Google"}</ButtonLink>}
            {link?.state === "live" && (link.site || link.property) && <ActForm action={syncGoogleDataAction} submit="Read now" tone="quiet" gate={gate}>{null}</ActForm>}
            {link && <ActForm action={disconnectGoogleDataAction} submit="Disconnect" tone="line" gate={gate} confirm="Press again: Pantara deletes everything it read from Search Console and Analytics and gives the access back to Google.">{null}</ActForm>}
          </div>
        </div>
        {!gate.ok && !link && <WhyNot why={gate.why} />}
        {link?.syncSays && <p className="text-[12.5px] text-ink-2">{link.syncSays}</p>}
        {link?.state === "live" && choices && <Choose link={link} choices={choices} gate={gate} />}
      </section>
      {link && (link.site || google) && <GooglePanel g={google} />}
      {link && (link.property || referral) && <ReferralPanel r={referral} />}
      <p className="text-[12px] text-ink-3">These are your site&rsquo;s own figures, kept apart from the AI answers Pantara asks for on the Report tab: one measures what assistants say, the other what really happened. A rise in both is a sign the work helped; it does not prove one caused the other.</p>
    </div>
  );
}
