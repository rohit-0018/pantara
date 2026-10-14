import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Label, Panel, Btn, MemberName, StateMark, Empty, Refusal } from "@/components/prim";
import { Avatar } from "@/components/Picture";
import { pairWith, openPairs } from "@/lib/pair";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { totalGbp, money, ago, date } from "@/lib/fmt";
import { roomMeta } from "@/lib/surfaces";
import { Reach } from "@/components/Reach";
import { past } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

/* ⛔ ROUND 20 · W1 · THIS ROOM HAD NO NAME. Driven before: every dynamic route
   in the tree served `<title>Pantara</title>`, so four open projects were four
   identical browser tabs and the member with the most work in the record is in
   seventeen. `lib/surfaces.ts`'s `roomMeta` puts what it IS first and where it
   lives second — a tab strip of seventeen "Pantara · …" truncates to seventeen
   copies of one word. */
export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return roomMeta(MEMBER_BY_HANDLE[decodeURIComponent(handle)]?.name, "inbox", "What is open between you");
}


export const dynamic = "force-dynamic";

const gbp = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

/* ⛔ ROUND THREE N7 / INV-2 · THE PAIR — one person, every open loop.
   Lucía Fernández-Ortiz was the counterparty on two of the Inbox's seven
   request cards, rendering 200px apart in different pastel grounds with no
   relation drawn, and nothing anywhere in the product answered "what is open
   between me and this person?" — the only question a both-parties-tick market
   is actually about.

   Composition: the balance first, then the loops, then the record. Source —
   Peerlist's profile-plus-thread column, refero screen
   0b6fc990-4465-4ca1-901c-49e63af1ed92 for the stacked reading order, and
   19–86's tabular rows (style 7a8c99db-5ce7-4fa4-b491-8f1fcac18991) for the
   ledger: 5px above, 8px below, a 1px rule, one face, one weight.

   ⛔ NO NEW DATA. REQUESTS, THREADS and BRICKS filtered to two handles, and
   `approvals` — which has always stored the two ticks separately — is what
   makes "who is waiting on whom" readable exactly rather than guessed. */
/* ⛔ ROUND 38 · N2 · a list on this page ended at a number somebody typed; the
   rung and its total sit with the list. */
export default async function Pair(
  { params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> },
) {
  const sp = await searchParams;
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  const you = await youAre();

  const { handle } = await params;
  const m = MEMBER_BY_HANDLE[handle];
  if (!m) notFound();
  /* ⛔ A PAIR NEEDS TWO PEOPLE. `/pair/<you>` is a real address somebody can
     type, and rather than render a relationship with itself it refuses and
     then does the useful thing: every counterparty you actually have an open
     loop with, biggest first, each one a real pair. A refusal that leaves you
     on a dead page is only half a refusal. */
  if (handle === you) {
    const mine = openPairs(you);
    return (
      <Shell title="You and you" sub="A pair needs two people" hue={SURFACE_HUE.inbox} wide>
        <div style={{ display: "grid", gap: 20, paddingTop: 6 }}>
          <Refusal label="There is no pair here">
            This page holds what is open between you and one other person. You cannot owe yourself a
            tick, nothing in this product closes on one signature, and a balance with yourself is
            always nil. Here is everybody you do have something open with.
          </Refusal>
          {mine.length === 0 ? (
            <Empty title="Nothing open with anybody">
              No held job, no delivery waiting on a tick, no request in either direction. That is a
              clean sheet, not an empty page.
            </Empty>
          ) : (
            <div style={{ display: "grid", gap: 0, background: "var(--color-surface)", borderRadius: "var(--r-card)", overflow: "hidden" }}>
              {mine.map((o) => (
                <Link key={o.handle} href={`/pair/${o.handle}`}>
                  <div className="row-hover pr-row" style={{ gridTemplateColumns: "34px minmax(0,1fr) auto auto" }}>
                    <Avatar handle={o.handle} size={34} />
                    <MemberName handle={o.handle} size={13} bold square={false} noLink />
                    <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)", whiteSpace: "nowrap" }}>
                      {o.n} {o.n === 1 ? "loop" : "loops"}
                    </span>
                    <span className="fig" style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap" }}>{gbp(o.gbp)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </Shell>
    );
  }

  const p = pairWith(handle, you);
  const allOthers = openPairs(you).filter((x) => x.handle !== handle);
  const openOthers = past(sp.others, 6, allOthers.length);
  const others = allOthers.slice(0, openOthers.cap);
  const hue = SURFACE_HUE.inbox;

  return (
    <Shell title={p.name} sub="What is open between you" hue={hue} wide>
      <div style={{ display: "grid", gap: 22, paddingTop: 6 }}>

        {/* ── the balance, scoped to two people ─────────────────────── */}
        <section style={{ background: "var(--color-surface)", borderRadius: "var(--r-room)", padding: "22px 24px", display: "grid", gap: 18 }}>
          <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            <Avatar handle={handle} size={44} />
            <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
              <MemberName handle={handle} size={17.5} bold square={false} />
              <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>@{handle}</span>
            </span>
            <span style={{ flex: 1 }} />
            {/* ⛔ ROUND 19 · S8 · THE ACT THIS PAGE EXISTS FOR, AND IT HAD
                NONE. `npm run job`'s typed list did not hold `/pair/[handle]`,
                so nothing had ever asked. Driven at both widths: *"nothing
                carries the brand fill. Loudest above the fold: nothing."*

                The page's whole subject is what is open between two people and
                which of them it is waiting on — **so the act is the job
                waiting on YOU**, which is the same rule `S1` settled on the
                Studio: an act that CLOSES something outranks a door that only
                shows you more. Their record is still here; it stopped being
                the only thing here. */}
            {p.owedByYou.n > 0
              ? <Btn href={`/brick/${(p.owedByYou.what[0].match(/[A-Z]{2}-\d{4}/) ?? [""])[0]}`} tone="brand" size="sm">
                  {p.owedByYou.n === 1 ? "Open the one waiting on you" : `Open the first of ${p.owedByYou.n} waiting on you`}
                </Btn>
              : <Btn href={`/make?t=make&to=${handle}`} tone="brand" size="sm">Ask them for something</Btn>}
            <Btn href={`/record/${handle}`} size="sm">Their record</Btn>
            {/* ⛔ ROUND 33 · R-TALK · AND A WAY TO SAY SOMETHING. *This page's
                whole subject is two members and it had two controls — ask them
                for work, or read their record — and no way to speak. Driven:
                `reachAMember` had no caller anywhere in the tree, and nothing
                in `src/` had ever inserted a `room_members` row.* */}
            <Reach to={handle} name={m?.name?.split(" ")[0] ?? `@${handle}`} />
          </div>

          {/* ⛔ WHO IS WAITING ON WHOM, as one sentence with numbers. This is
              the whole point of the page and it is the first thing on it. */}
          {p.owedByThem.n + p.owedByYou.n === 0 ? (
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: "var(--color-ink-2)", maxWidth: "62ch" }}>
              Nothing is open between you.{" "}
              {p.closed.length > 0
                ? <>You have closed <b style={{ fontWeight: 700, color: "var(--color-ink)" }} className="fig">{p.closed.length}</b>{" "}
                   {p.closed.length === 1 ? "job" : "jobs"} together, worth <b className="fig" style={{ fontWeight: 700, color: "var(--color-ink)" }}>{gbp(p.settled)}</b>.</>
                : <>You have never worked together.</>}
            </p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 18 }}>
              {[
                { side: p.owedByYou, who: "You are holding", sub: `waiting on you`, tone: "var(--color-brand-ink)" },
                { side: p.owedByThem, who: `${p.name.split(" ")[0]} is holding`, sub: `waiting on them`, tone: "var(--color-ink)" },
              ].map((x) => (
                <div key={x.sub} style={{ display: "grid", gap: 7 }}>
                  <Label>{x.who}</Label>
                  <span style={{ display: "inline-flex", alignItems: "baseline", gap: 10 }}>
                    <span className="fig" data-figure={String(x.side.n)} style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-0.04em", color: x.tone }}>{x.side.n}</span>
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>
                      {x.side.n === 1 ? "open loop" : "open loops"}
                      {x.side.gbp > 0 && <> · <span className="fig" style={{ fontWeight: 650 }}>{gbp(x.side.gbp)}</span></>}
                    </span>
                  </span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                    {x.side.what.length ? x.side.what.slice(0, 4).join(" · ") : "nothing"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── the loops themselves ──────────────────────────────────── */}
        {p.reqs.length > 0 && (
          <section style={{ display: "grid", gap: 10 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.026em", margin: 0 }}>Waiting on an answer</h2>
            <div style={{ display: "grid", gap: 0, background: "var(--color-surface)", borderRadius: "var(--r-card)", overflow: "hidden" }}>
              {p.reqs.map((r) => (
                <Link key={r.id} href={r.brick ? `/brick/${r.brick}` : "/inbox"}>
                  <div className="row-hover pr-row">
                    <span className="fig" style={{ fontSize: 11.5, fontWeight: 700, color: "var(--color-ink-3)", whiteSpace: "nowrap" }}>
                      {r.from === you ? "you asked" : "they asked"}
                    </span>
                    <span style={{ fontSize: 13, lineHeight: 1.45 }}>{r.body}</span>
                    <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)", whiteSpace: "nowrap" }}>{ago(r.at)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {p.jobs.length > 0 && (
          <section style={{ display: "grid", gap: 10 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.026em", margin: 0 }}>
              Every job between you
            </h2>
            <div style={{ display: "grid", gap: 0, background: "var(--color-surface)", borderRadius: "var(--r-card)", overflow: "hidden" }}>
              {p.jobs.map((b) => (
                <Link key={b.code} href={`/brick/${b.code}`}>
                  <div className="row-hover pr-job">
                    <span className="fig" style={{ fontSize: 11.5, fontWeight: 650, color: DOMAIN_HUE[b.domain].deep, whiteSpace: "nowrap" }}>{b.code}</span>
                    <span style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
                    <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)", whiteSpace: "nowrap" }}>
                      {b.issuer === you ? "you issued" : "you hold"}
                    </span>
                    {/* ⛔ THE TWO TICKS, SEPARATELY. `approvals` has always stored
                        them apart and no surface in the product had ever drawn
                        the asymmetry — which is the entire mechanism. */}
                    <span style={{ display: "inline-flex", gap: 5, alignItems: "center" }}>
                      {(["issuer", "holder"] as const).map((r) => (
                        <span key={r} title={`${r === "issuer" ? "The issuer" : "The holder"} ${b.approvals[r] ? `ticked ${date(b.approvals[r]!)}` : "has not ticked"}`}
                          style={{
                            width: 9, height: 9, borderRadius: 2,
                            background: b.approvals[r] ? "var(--color-verified)" : "transparent",
                            outline: b.approvals[r] ? "none" : "1.5px solid var(--color-line)", outlineOffset: -1,
                          }} />
                      ))}
                    </span>
                    <StateMark state={b.state} size="sm" />
                    <span className="fig" style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap" }}>{gbp(totalGbp(b.consideration))}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {p.threads.length > 0 && (
          <section style={{ display: "grid", gap: 10 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.026em", margin: 0 }}>What you have said to each other</h2>
            <div style={{ display: "grid", gap: 0, background: "var(--color-surface)", borderRadius: "var(--r-card)", overflow: "hidden" }}>
              {p.threads.map((t) => {
                const last = t.messages.at(-1);
                return (
                  <Link key={t.id} href="/inbox">
                    <div className="row-hover pr-row">
                      <span className="fig" style={{ fontSize: 11.5, fontWeight: 700, color: "var(--color-ink-3)", whiteSpace: "nowrap" }}>
                        {t.messages.length} {t.messages.length === 1 ? "line" : "lines"}
                      </span>
                      <span style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {last?.body ?? t.title}
                      </span>
                      <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)", whiteSpace: "nowrap" }}>{last ? ago(last.at) : "—"}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {p.jobs.length === 0 && p.reqs.length === 0 && p.threads.length === 0 && (
          <Empty title="Nothing between you yet">
            No job, no request and no thread. This page fills itself from the record — there is nothing
            to set up and nothing to follow.
          </Empty>
        )}

        {others.length > 0 && (
          <section style={{ display: "grid", gap: 10, paddingTop: 6, borderTop: "1px solid var(--color-line)" }}>
            <Label>Everybody else you have an open loop with</Label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {others.map((o) => (
                <Link key={o.handle} href={`/pair/${o.handle}`}>
                  <span className="hoverable" style={{
                    display: "inline-flex", alignItems: "center", gap: 9, minHeight: 40, padding: "0 14px 0 6px",
                    borderRadius: "var(--r-pill)", background: "var(--color-surface)", fontSize: 13, fontWeight: 600,
                  }}>
                    <Avatar handle={o.handle} size={26} />
                    {MEMBER_BY_HANDLE[o.handle]?.name.split(" ")[0] ?? o.handle}
                    <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{o.n} · {gbp(o.gbp)}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </Shell>
  );
}
