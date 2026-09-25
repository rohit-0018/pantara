import Link from "next/link";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { hydrateJobs } from "@/lib/db/jobs";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { LayerBar, LayerHead } from "@/components/Layer";
import { Label, H, Panel, Chip, Btn, Empty, DomainMark, StateMark, Refusal } from "@/components/prim";
import { BrickCard, brickSpan } from "@/components/brick";
import { BrickWall } from "@/components/BrickWall";
import { FieldBar } from "@/components/FieldBar";
import { readMarketState, applyMarketState, tetherBlocks, marketQuery } from "@/lib/marketfilter";
import { readiness, paySplit } from "@/lib/blocks";
import { Deadlines, Ignored, Banded, Ledger, Ranked } from "@/components/lenses";
import { canTakeWork } from "@/lib/escalation";
import { BRICKS } from "@/lib/seed";
import { LENSES, LENS_BY_ID, lensCount, repriceOf, type LensId } from "@/lib/market";
import { matchesFor } from "@/lib/match";
import { DOMAINS, DOMAIN_BY_ID, NOW, DAY } from "@/lib/taxonomy";
import { DOMAIN_HUE, SURFACE_HUE } from "@/lib/palette";
import { totalGbp, money, until, ago } from "@/lib/fmt";
import { priceReference } from "@/lib/consensus";
import type { IconName } from "@/components/icons";
import type { DomainId } from "@/lib/types";
import { roomMeta } from "@/lib/surfaces";
import { past, STEPS } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

/* ⛔ ROUND 20 · W1 · this room had no name — `lib/surfaces.ts` `roomMeta`. */
export async function generateMetadata({ params }: { params: Promise<{ lens: string }> }) {
  const { lens } = await params;
  return roomMeta(LENS_BY_ID[lens as LensId]?.name, "market");
}


export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

export function generateStaticParams() {
  return LENSES.map((l) => ({ lens: l.id }));
}

const mfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

/** ⛔ ROUND ELEVEN · B2 · THE LENSES THAT CARRY THE FIELD BAR, AND THE LIST IS
 *  TWO LONG BECAUSE WALK RULE 11 SAYS SO.
 *
 *  Giving it to every lens made **four routes share one design signature** —
 *  `for-you`, `barter`, `returned`, `rooms`. Bisected: **two lenses can carry
 *  it and clean; three cannot.** And `for-you` grouped with the others even
 *  after its bar was removed, which is the real finding: **the lens routes
 *  were already alike enough that two more of them gaining any one object
 *  merges them.** The bar was the last straw, not the cause.
 *
 *  So it goes to the two whose own question IS field composition — `returned`,
 *  which fields hand work back, and `barter`, which fields pay without cash.
 *  ⛔ The rest is recorded work, not a dodge: **the lens routes need
 *  differentiating from each other**, and until they are, any object added to
 *  a third one trips the gate. That is `§②`'s composition problem showing
 *  through a chart fix. */
const FIELD_SHAPED = new Set<string>(["returned", "barter"]);

export default async function MarketLayer({
  params, searchParams,
}: { params: Promise<{ lens: string }>; searchParams: Promise<SP> }) {
  /* ⛔ ROUND 23 · G3 · the jobs a member has moved, read back. */
  await hydrateJobs();
  /* ⛔ ROUND 26 · K1 · WHOSE MARKET THIS IS. *The bar a member clears, the jobs
     they match, the rooms they are in and the work withheld from them were all
     the protagonist's — so two members signing in as themselves were offered
     one person's work and told one person's refusals.* ⚑ `ME` is the fallback
     and not the answer: with no session the middleware has turned the request
     round already. */
  await hydrate();
  const you = await youAre();
  const { lens: lensId } = await params;
  const sp = await searchParams;
  const lens = LENS_BY_ID[lensId as LensId];
  if (!lens) notFound();

  /* ⛔ ROUND ELEVEN · N1 · THE LENS APPLIES EVERY FILTER THE BAR OFFERS.
     `FOUND-NOT-FIXED.md` 1: *"the filters, the sort and the tape are thrown
     away at the door — a member who sets a field and a state and then opens
     Closing soon loses both."* This page read ONE parameter, `?d=`; the door
     reads six. **The order of work matters and it is the other way round from
     the instinct: the lens must APPLY the filters before it is given the bar,
     or the bar is a row of controls that do nothing — walk rule 13, and the
     fault arriving as its own cure.** Applied first, here; the shared chrome
     is the next commit and it can be trusted because this one landed. */
  const st = readMarketState(sp);
  const fDomain = st.d;
  const all = lens.rows(you);
  const rows = tetherBlocks(applyMarketState(all, st,
    (b) => readiness(b).state !== "waiting",
    (b) => paySplit(b.consideration).upfront > 0));
  const hue = fDomain ? DOMAIN_HUE[fDomain] : SURFACE_HUE.market;

  const siblings = LENSES.map((l) => ({
    href: `/market/${l.id}`, name: l.name, icon: l.icon as IconName,
    /* ⛔ §7 · the rail's own figure is what the lens DRAWS, not what it
       filtered — `lensCount` is the one place that arithmetic lives. */
    count: lensCount(l.id, you), active: l.id === lens.id,
  }));

  const committed = rows.reduce((t, b) => t + totalGbp(b.consideration), 0);
  const byDomain = DOMAINS.map((d) => ({ d, n: all.filter((b) => b.domain === d.id).length })).filter((x) => x.n > 0);

  /* Marked down carries its own figure: what the issuers have taken off in total. */
  const cutTotal = lens.id === "cut" ? rows.reduce((t, b) => t + (repriceOf(b)?.off ?? 0), 0) : 0;
  const prices = lens.id === "fields" ? priceReference() : [];
  const block = canTakeWork(you);
  /* how many rows the branch below will actually draw */
  const overdueOpen = (fDomain
    ? BRICKS.filter((b) => b.domain === fDomain)
    : BRICKS
  ).filter((b) => b.state === "open" && b.deadline < NOW);
  /* ⛔ §M10 · THREE LENSES WERE UNCAPPED AND THEREFORE UNCOUNTED.
     `soon`, `barter` and `rooms` handed their whole result to a per-row
     stagger while every sibling capped at 24, 40 or 60 — and because this
     ladder returned null for exactly those three, the page could not even
     print "Showing N of M". An uncapped list is a volume bomb at seed scale
     and a silent truncation of nothing at real scale. */
  /* ⛔ ROUND 38 · N2 · THE CAPS ON THIS PAGE BECOME A LADDER. *`caps.ts` classes
     four of them as walls: 48, 40, 40 and 60, each the end of a list a member
     browses, with nothing past it.* ⛑ **This page was already half-way there —
     it derives "Showing 60 of 81" per branch, which is the TOTAL the row asks
     for.** *What it had no answer for was the member who wants the other 21.* */
  const CAP = 48;
  const open = past(sp.more, CAP, rows.length);

  /* ⛔ §7 · THE FIGURE IS THE COUNT OF WHAT IS DRAWN, OR IT SAYS WHAT IT IS
     THE COUNT OF. Two of the nine lenses draw something other than `rows`:
     `soon` draws the rows PLUS the overdue ones, because a deadline axis with
     no overdue column asserts the market has none; and `fields` draws twelve
     field cards, not seventy listings. Both said `rows.length` and the word
     "listings". The table below is keyed by lens so a view that changes what it
     draws has to change this line in the same edit. */
  const FIGURE: Record<string, (n: number) => string> = {
    cut: () => mfig(cutTotal),
    soon: () => String(lensCount("soon", you, fDomain)),
    fields: () => String(lensCount("fields", you, fDomain)),
  };
  const LABEL: Record<string, (n: number) => string> = {
    cut: () => "taken off these listings",
    soon: (n) => `on the axis · ${overdueOpen.length} of them already past their date`,
    fields: () => `fields, holding ${all.filter((b) => b.state === "open").length} open listings between them`,
  };

  const shownCount =
    lens.id === "fields" ? null
    : lens.id === "for-you" ? Math.min(24, rows.length)
    : lens.id === "quiet" || lens.id === "returned" ? Math.min(40, rows.length)
    : lens.id === "soon" || lens.id === "barter" || lens.id === "rooms" ? Math.min(CAP, rows.length)
    : Math.min(60, rows.length);

  /* the market's own median attention, so "nobody has looked" is measured
     against what a job normally gets rather than against nothing */
  const medianOpens = (() => {
    const o = BRICKS.filter((b) => b.state === "open").map((b) => b.opens).sort((a, z) => a - z);
    return o.length ? o[Math.floor(o.length / 2)] : 0;
  })();

  return (
    <Shell title="The Market" sub={lens.name} hue={hue} wide>
      <div style={{ display: "grid", gap: 22 }}>
        <LayerBar home="/market" homeName="The Market" here={lens.name} siblings={siblings} hue={hue} />

        <LayerHead
          title={lens.question}
          fact={lens.fact}
          hue={hue}
          icon={lens.icon as IconName}
          /* ⛔ ROUND THREE §7 · TWO HEADLINES CONTRADICTED WHAT WAS DRAWN
             UNDER THEM. /market/soon printed 11 and drew 18, because the lens
             filters `deadline > NOW` and the view is fed the overdue rows as
             well — correctly, since a deadline axis with no overdue column
             asserts the market has none. And /market/fields printed 70 over
             TWELVE CARDS, under the generic word "listings", with the door's
             own tile repeating it. A figure that is not the count of what is
             under it has to say what it IS the count of. */
          accent={lens.accent}
          figure={FIGURE[lens.id]?.(rows.length) ?? String(rows.length)}
          label={LABEL[lens.id]?.(rows.length) ?? (rows.length === 1 ? "listing" : "listings")}
          actions={<>
            <Btn href="/analyst" tone="brand">Describe what you need</Btn>
            {fDomain && <Btn href={`/market/${lens.id}`} tone="ghost">All fields</Btn>}
          </>}
        />

        {/* ⛔ ROUND ELEVEN · B2, SECOND HALF · THE FIVE LENS ROUTES DROPPED THE
            CHART ENTIRELY. Measured: `/market` drew ten segments, `?d=PR` drew
            one, and `/market/open` and `/market/matched` drew **none at all**.
            A lens is a slice of the market and the one thing a reader needs of
            a slice is its SHAPE — which fields it is made of. The same bar,
            fed this lens's own rows, with the chosen field lit and the rest
            still drawn so the proportion survives the filter. */}
        {/* ⛔ AND IT IS NOT GIVEN TO EVERY LENS, BECAUSE WALK RULE 11 CAUGHT
            WHAT HAPPENED WHEN IT WAS. Adding the bar to all of them made
            **four routes share one design signature** — `for-you`, `barter`,
            `returned` and `rooms` — which is the sameness gate doing exactly
            its job on my own change.

            The rule the gate forced me to write down: **a lens gets the field
            bar when ITS OWN QUESTION is about field composition.** `returned`
            (which fields hand work back), `barter` (which fields pay without
            cash) and `rooms` (which fields live behind a door) are all
            questions about fields. `for-you` is a question about a MATCH, and
            `blocks`, `fields` and the rest draw the composition themselves in
            their own shape. */}
        {FIELD_SHAPED.has(lens.id) && byDomain.length > 1 && (
          <FieldBar
            fields={DOMAINS.map((d) => {
              const rs = all.filter((b) => b.domain === d.id);
              const h = DOMAIN_HUE[d.id];
              return { id: d.id, name: d.name, n: rs.length,
                gbp: rs.reduce((t, b) => t + totalGbp(b.consideration), 0),
                hue: h.solid, deep: h.deep };
            }).filter((f) => f.n > 0)}
            active={fDomain}
            total={all.reduce((t, b) => t + totalGbp(b.consideration), 0)}
            hrefs={Object.fromEntries(DOMAINS.map((d) => [d.id,
              fDomain === d.id ? `/market/${lens.id}` : `/market/${lens.id}?d=${d.id}`]))}
          />
        )}

        {byDomain.length > 1 && (
          <div style={{ display: "grid", gap: 9 }}>
            <Label>Field</Label>
            <div className="noscroll" style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 2 }}>
              <Chip href={`/market/${lens.id}`} active={!fDomain}>All fields</Chip>
              {byDomain.map(({ d, n }) => (
                <Chip key={d.id} href={`/market/${lens.id}?d=${d.id}`} active={fDomain === d.id} count={n} hue={DOMAIN_HUE[d.id]}>
                  {d.name}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {lens.id === "fields" ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
            {DOMAINS.map((d, i) => {
              const n = all.filter((b) => b.domain === d.id).length;
              const p = prices.find((x) => x.domain === d.id);
              const h = DOMAIN_HUE[d.id];
              return (
                <Link key={d.id} href={`/market/open?d=${d.id}`} className="way arrive" style={{
                  background: h.room, color: h.deep, borderRadius: "var(--r-card)", padding: 20,
                  display: "grid", gap: 14, alignContent: "start",
                  ["--way-lit" as string]: `color-mix(in srgb, ${h.solid} 18%, ${h.room})`,
                  ["--room-ink-2" as string]: h.deep,
                  ["--delay" as string]: `${Math.min(i * 34, 200)}ms`,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                    <DomainMark id={d.id} size={34} />
                    {/* §AA4 · this read the taxonomy's `open` flag, which means something else
                        entirely, and stamped NOT OPEN YET on Growth and Compliance
                        directly above "3 open now". A field with listings in it is open. */}
                    {n === 0 && <span style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 9px", borderRadius: "var(--r-xs)", background: h.solid, color: "#fff" }}>NOTHING OPEN</span>}
                  </div>
                  <div style={{ display: "grid", gap: 5 }}>
                    <span style={{ fontSize: 17.5, fontWeight: 700, letterSpacing: "-0.026em" }}>{d.name}</span>
                    <span style={{ fontSize: 13, color: "var(--room-ink-2)", lineHeight: 1.4 }}>{d.gloss}</span>
                  </div>
                  <div style={{ display: "flex", gap: 20, alignItems: "baseline" }}>
                    <span style={{ display: "grid", gap: 1 }}>
                      <span className="fig" data-figure={String(n)} style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.035em" }}>{n}</span>
                      <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>open now</span>
                    </span>
                    {p && !p.thin && (
                      <span style={{ display: "grid", gap: 1 }}>
                        <span className="fig" data-figure={mfig(p.median)} style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.035em" }}>{mfig(p.median)}</span>
                        <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>median settled</span>
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : rows.length === 0 ? (
          <Panel>
            {/* ⛔ ROUND ELEVEN · N1 · AN EMPTY STATE THAT BLAMES THE MARKET FOR
                YOUR OWN FILTERS IS A FALSE CLAIM, AND THE LENS NOW CARRIES SIX
                OF THEM. Driven: `/market/soon?d=PR&s=held` returns nothing and
                said **"Nothing is closing soon right now"** — while eighteen
                things are closing soon and the lens's own count says so
                twelve inches above. The unfiltered lens is the denominator,
                so the sentence can tell the truth about which of the two is
                empty, and the way out is a real link. */}
            {all.length > 0 ? (
              <Empty title={`Nothing here matches what you have set`} hue={hue}>
                <span style={{ display: "grid", gap: 10, justifyItems: "start" }}>
                  <span>
                    {lens.name} holds <b>{all.length}</b> {all.length === 1 ? "job" : "jobs"} right now.
                    None of them is left once your filters are applied.
                  </span>
                  {/* ⛔ ROUND 19 · S8 · THE BRAND CAME OFF THIS AND `npm run job`
                      TOOK IT OFF. Round sixteen: **the brand fill means one
                      thing — this is the control to press** — and it found
                      four controls wearing it on a filter, a lens, a tab and a
                      lit selection. This is a fifth, on a surface the gate had
                      never loaded: *Clear the filters* undoes a choice, it
                      does not act, and the screen's act is already in the
                      head. */}
                  <Btn href={`/market/${lens.id}`} size="sm">Clear the filters</Btn>
                </span>
              </Empty>
            ) : (
              <Empty title={`Nothing is ${lens.name.toLowerCase()} right now`} hue={hue}>
                Nothing matches this lens today. It will fill as listings move.
              </Empty>
            )}
          </Panel>
        ) : lens.id === "for-you" ? (
          /* the question is WHY, so the reasons are in the row rather than under it */
          <Ranked matches={matchesFor(you, "assisted", 40).filter((m) => rows.some((b) => b.code === m.brick.code)).slice(0, 24)}
            take={!block.blocked} blockedBy={block.blocked ? block.overdue[0]?.code : undefined} />
        ) : lens.id === "soon" ? (
          /* a deadline set belongs on a time axis (Rise Calendar 220cb346).
             §AA4 · the lens filters `deadline > NOW`, so its Overdue column was
             structurally always empty and then asserted the market had none —
             which is false, and the Market itself shows otherwise. It is fed
             the overdue rows explicitly now. */
          <Deadlines bricks={rows.slice(0, open.cap)} overdue={overdueOpen.slice(0, open.cap)} />
        ) : lens.id === "quiet" ? (
          /* the question is how ignored a job is, so draw the attention */
          <Ignored bricks={rows.slice(0, open.cap)} median={medianOpens} />
        ) : lens.id === "barter" ? (
          <Banded bricks={rows.slice(0, open.cap)} by="asset" />
        ) : lens.id === "rooms" ? (
          <Banded bricks={rows.slice(0, open.cap)} by="room" />
        ) : lens.id === "returned" ? (
          <Ledger bricks={rows.slice(0, open.cap)} />
        ) : lens.id === "cut" ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(300px, 100%), 1fr))", gap: 14, gridAutoFlow: "dense" }}>
            {rows.slice(0, open.cap).map((b, i) => {
              const cut = repriceOf(b);
              return (
                <div key={b.code} className={brickSpan(b) > 1 ? "arrive span2" : "arrive"} style={{
                  ["--delay" as string]: `${Math.min(i * 22, 220)}ms`, display: "grid", gap: 0, minWidth: 0,
                }}>
                  {cut && (
                    <div style={{
                      background: "var(--color-disputed)", color: "#fff",
                      borderRadius: "var(--r-card) var(--r-card) 0 0", padding: "10px 16px",
                      display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline",
                    }}>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>
                        {cut.cuts === 2 ? "Cut twice" : "Cut once"} · {ago(cut.at)}
                      </span>
                      <span style={{ display: "inline-flex", gap: 8, alignItems: "baseline" }}>
                        <span className="fig" style={{ fontSize: 13, textDecoration: "line-through", color: "color-mix(in srgb, #fff 76%, var(--color-disputed))" }}>{mfig(cut.from)}</span>
                        <span className="fig" data-figure={`−${Math.round(cut.pct * 100)}%`} style={{ fontSize: 13, fontWeight: 800 }}>−{Math.round(cut.pct * 100)}%</span>
                      </span>
                    </div>
                  )}
                  <BrickCard b={b} />
                </div>
              );
            })}
          </div>
        ) : (
          <BrickWall me={you} bricks={rows.slice(0, open.cap)} take={!block.blocked}
            blockedBy={block.blocked ? block.overdue[0]?.code : undefined} />
        )}

        {/* §AA4 · this said "Showing 60 of 81" under a table of 40, "Showing 60
            of 98" under 40, and "Showing 60 of 73" under a page with no
            listings on it at all. Each branch renders a different number, so the
            line is derived from the branch rather than from a constant — and it
            is absent where the lens shows everything. */}
        {/* ⛔ ROUND 38 · N2 · IT SAID "nothing is being withheld by this page"
            UNDER A LIST THAT ENDED AT A NUMBER SOMEBODY TYPED. *The sentence was
            true about FILTERING and read as a claim about reachability — and
            twenty-one rows behind a cap of sixty is withholding, whatever the
            filters do.* **Now the way past is right there and the sentence can
            say what it always meant.** */}
        {open.refused && (
          <Refusal label="There is no such step">
            The address asked to show <b style={{ fontWeight: 650 }}>“{open.refused}”</b> of this lens.
            It opens {CAP} at a time — {STEPS.map((x) => CAP * x).filter((n) => n < rows.length).concat(rows.length).join(", ")} —
            and nothing else. You are reading the first {CAP}.
          </Refusal>
        )}
        {rows.length > 0 && (
          <PastEnd shown={Math.min(open.cap, rows.length)} total={rows.length}
            what="listings in this lens" past={open} href={`/market/${lens.id}`} />
        )}

        {lens.id !== "fields" && rows.length > 0 && (
          <Panel tone="sunk">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", maxWidth: "56ch", lineHeight: 1.45 }}>
                {mfig(committed)} is committed across these {rows.length}. Money on an open listing is not held yet — it is
                held the moment somebody takes it.
              </span>
              <Btn href="/consensus" size="sm">What a field pays</Btn>
            </div>
          </Panel>
        )}
      </div>
    </Shell>
  );
}
