import Link from "next/link";
import { ButtonLink } from "@/ui/prim";
import { PRoom, Label, Money, stateHue, JOURNEY } from "@/ui/proto";
import { fieldCatalogue } from "@/modules/public/queries";
import { pulse, FIGURES_SOURCE } from "@/modules/jobs/queries";
import { viewer } from "@/core/session";

export const metadata = { title: "Welcome", description: "Meet Pantara: ask anyone for anything, do anything for anyone. Everyone sees how it went, because both sides have to say so.", openGraph: { title: "Welcome · Pantara", description: "Meet Pantara: ask anyone for anything, do anything for anyone. Everyone sees how it went, because both sides have to say so.", siteName: "Pantara", type: "website" } }; // P5-7: a shared link previews; the image is app/opengraph-image.tsx

export default async function Welcome() {
  const actor = await viewer();
  const [fields, p] = await Promise.all([fieldCatalogue(), pulse(actor)]);
  const paid = p.settled[0];
  // figures only where the record has one; an empty platform says so once instead of printing noughts
  const facts = [
    p.open > 0 && { value: p.open, label: actor ? "open jobs you can read" : "jobs open to anyone" },
    paid && { value: <Money minor={paid.total} currency={paid.currency} size={34} weight={800} />, label: `settled, from ${paid.n} job${paid.n === 1 ? "" : "s"}` },
    p.withRecord > 0 && { value: p.withRecord, label: "members with confirmed work" },
  ].filter(Boolean) as { value: React.ReactNode; label: string }[];
  return (
    <div className="grid gap-6 pt-2">
      <PRoom className="grid gap-8 lg:grid-cols-[1.1fr_1fr] items-end">
        <div className="grid gap-5">
          <h1 className="font-display font-[800] tracking-[-0.045em] leading-[0.86] text-[56px] md:text-[88px]">Meet<br />Pantara</h1>
          <p className="text-[17px] leading-[1.45] text-ink-2 max-w-[44ch]">Ask anyone for anything. Do anything for anyone. Everyone sees how it went, because both sides have to say so.</p>
          <div className="flex gap-3 flex-wrap">
            <ButtonLink href={actor ? "/jobs/new" : "/join"}>{actor ? "Post a job →" : "Get started →"}</ButtonLink>
            <ButtonLink href="/market" tone="quiet">Look around first</ButtonLink>
          </div>
          {!actor && <p className="text-[13px] text-ink-2 max-w-[52ch]">Joining takes a minute. The emailed code lets you post and message; taking work also needs an identity check, which a person reviews.</p>}
        </div>
        {facts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 lg:justify-self-end">
            {facts.map((f) => <div key={f.label} className="grid gap-1 min-w-0"><span className="font-display font-[800] text-[34px] tracking-[-0.03em] leading-none">{f.value}</span><span className="text-[12.5px] text-ink-2">{f.label}</span></div>)}
            <p className="col-span-full text-[11.5px] text-ink-3 max-w-[52ch]">{FIGURES_SOURCE}{actor ? "" : " Members also see members-only jobs."}</p>
          </div>
        ) : <p className="text-[13.5px] text-ink-2 lg:justify-self-end max-w-[36ch]">Nothing has settled here yet, so there are no figures to show. The first jobs set them.</p>}
      </PRoom>

      <section className="grid gap-4" aria-labelledby="fields">
        <div className="flex items-end justify-between gap-4 flex-wrap px-1">
          <h2 id="fields" className="font-display font-[800] text-[28px] md:text-[36px] tracking-[-0.035em] leading-[0.95]">Twelve fields.<br />Open one.</h2>
          <p className="text-[13px] text-ink-2 max-w-[40ch]">Every colour in Pantara is a field. Each tile opens its part of the market.</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5" role="group" aria-label="Fields">
          {fields.map((f) => { const n = p.byField[f.id] ?? 0; return (
            <Link key={f.id} href={`/market?field=${f.id}`} className="rounded-[20px] p-4 grid gap-1 content-start min-h-[112px] hover:opacity-95" style={{ background: f.hue_room, color: f.hue_deep, boxShadow: `inset 4px 0 0 ${f.hue_solid}` }}>
              <span className="font-mono text-[11px] font-bold">{f.id}</span>
              <span className="font-display font-[800] text-[17px] tracking-[-0.02em] leading-[1.1]">{f.name}</span>
              {f.gloss && <span className="text-[12px] leading-[1.35]">{f.gloss}</span>}
              <span className="text-[12px] font-semibold mt-auto pt-1">{n > 0 ? `${n} open now` : "nothing open yet"}</span>
            </Link>
          ); })}
        </div>
      </section>

      <PRoom tone="dark" className="grid gap-5">
        <Label>One job, end to end</Label>
        <ol className="grid md:grid-cols-5 gap-3">
          {JOURNEY.map((j, i) => { const h = stateHue(j.state); return (
            <li key={j.state} className="rounded-[20px] p-4 grid gap-1 content-start" style={{ background: "var(--color-brand-deep2)" }}>
              <span className="flex items-center gap-2"><span aria-hidden className="w-[3px] h-[12px] rounded-[2px]" style={{ background: h.solid }} /><span className="font-mono text-[11px] text-oink-2">{i + 1}</span></span>
              <span className="font-display font-[800] text-[17px] tracking-[-0.02em]">{h.label}</span>
              <span className="text-[12.5px] text-oink-2 leading-[1.35]">{j.who}</span>
            </li>
          ); })}
        </ol>
        <p className="text-[13px] text-oink-2 max-w-[70ch]">Where the poster chooses a hold, the money waits in it while the work is done and moves when both sides tick it. A dispute freezes it until a person decides.</p>
      </PRoom>

      <div className="flex items-center justify-between gap-4 flex-wrap px-1 pb-4">
        <div className="text-[12.5px] text-ink-3 flex gap-4"><Link href="/promises" className="underline">Terms</Link><Link href="/help" className="underline">Reach a person</Link></div>
        {!actor && <p className="text-[13.5px] text-ink-2">Already a member? <Link href="/enter" className="font-semibold text-ink underline">Sign in</Link></p>}
      </div>
    </div>
  );
}
