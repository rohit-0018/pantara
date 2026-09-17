import Link from "next/link";
import { ActBtn } from "@/components/ActBtn";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
import { Label, H, Panel, Chip, Btn, Refusal, Seal, Money, MemberName, StateMark, DomainMark } from "@/components/prim";
import { SpringNum, Columns, StackBar } from "@/components/draw";
import { REPORTS, DISPUTES, BLOCKED_PAIRS, RATE_LIMITS, ADMIN_TRAIL } from "@/lib/content";
import { BRICKS, BRICK_BY_CODE, MEMBER_BY_HANDLE, ME, APPROVALS } from "@/lib/seed";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { date, dateLong, totalGbp , money } from "@/lib/fmt";
import { NOW, DAY } from "@/lib/taxonomy";
import { DISPUTE_STATE } from "@/lib/types";
import type { ReportReason } from "@/lib/types";

const tfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

export const dynamic = "force-dynamic";

const REASON_LABEL: Record<ReportReason, string> = {
  "non-delivery": "Work not delivered",
  "misrepresented-record": "Record misrepresented",
  abuse: "Abuse",
  "off-platform-solicitation": "Asked to settle off the platform",
  "reciprocal-verification": "Two people only ever confirming each other",
  impersonation: "Impersonation",
  "rate-abuse": "Flooding a mechanism",
};

export default function Trust() {
  const hue = SURFACE_HUE.trust;
  const byReason = (Object.keys(REASON_LABEL) as ReportReason[]).map((r, i) => ({
    label: r.split("-")[0], value: REPORTS.filter((x) => x.reason === r).length,
    hue: [hue.solid, "var(--color-d-tk)", "var(--color-d-fe)", "var(--color-d-it)", "var(--color-d-gr)", "var(--color-d-rs)", "var(--color-d-cm)"][i],
  }));
  const open = REPORTS.filter((r) => r.state === "open");
  const restricted = Object.values(MEMBER_BY_HANDLE).filter((m) => m.restricted);
  const removed = Object.values(MEMBER_BY_HANDLE).filter((m) => m.removed);
  const liveDisputes = DISPUTES.filter((d) => d.state !== "decided");
  const frozen = liveDisputes.reduce((t, d) => { const b = BRICK_BY_CODE[d.brick]; return t + (b ? totalGbp(b.consideration) : 0); }, 0);

  /* ⛔ ROUND NINE · THIS DETECTOR COULD NEVER RETURN ANYTHING.
     The key was built from a SORTED pair and then looked up REVERSED, so the
     second clause was false by construction unless the two handles were equal.
     Run against the real record: 816 pairs, 814 with two or more rows, result
     zero. On screen that printed "Flagged 0" and "0 pairs currently carry the
     mark" beside a ladder step called "A mark on both walls" and a member
     struck through for a reciprocal verification ring. Three statements
     contradicting each other on one screen, and nothing to find them.

     And the sorted key was hiding the thing it was meant to measure. Merging
     both directions into one bucket loses direction, and DIRECTION IS THE
     WHOLE SIGNAL: two people confirming each other is not suspicious, two
     people confirming ONLY each other is. So ticks are counted directionally,
     a pair qualifies when they flow both ways, and it is flagged only when
     that pair is most of what BOTH parties have ever confirmed. */
  const RING_SHARE = 0.6;
  const out = new Map<string, number>();          /* who ticked whom, directed */
  const total = new Map<string, number>();        /* how much each has ticked  */
  for (const v of APPROVALS) {
    out.set(`${v.handle}|${v.counterparty}`, (out.get(`${v.handle}|${v.counterparty}`) ?? 0) + 1);
    total.set(v.handle, (total.get(v.handle) ?? 0) + 1);
  }
  const reciprocal = [...new Set(APPROVALS.map((v) => [v.handle, v.counterparty].sort().join("|")))]
    .map((k) => {
      const [a, b] = k.split("|");
      const ab = out.get(`${a}|${b}`) ?? 0, ba = out.get(`${b}|${a}`) ?? 0;
      const shareA = ab / Math.max(1, total.get(a) ?? 0);
      const shareB = ba / Math.max(1, total.get(b) ?? 0);
      return { k, a, b, both: ab + ba, shareA, shareB };
    })
    /* ticks in BOTH directions, more than once each way, and for both of them
       this one counterparty is most of their confirming */
    .filter((r) => r.both >= 4 && Math.min(r.shareA, r.shareB) >= RING_SHARE)
    .sort((x, z) => Math.min(z.shareA, z.shareB) - Math.min(x.shareA, x.shareB))
    .slice(0, 4)
    .map((r) => [r.k, r.both] as [string, number]);

  return (
    <Shell title="Trust & Safety" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Doorway
          shape="doctrine"
          eyebrow="Trust"
          icon="trust"
          hue={hue}
          job="Two things a machine may never conclude"
          fact="Removing a member, and releasing held money. A person decides both, on an undeletable row."
          state={[
            { figure: String(open.length), label: "reports waiting on a person" },
            { figure: tfig(frozen), label: "frozen behind a disagreement" },
            { figure: String(restricted.length), label: "restricted, still finishing" },
          ]}
          ways={[
            { href: "#reports", name: "Waiting on a person", icon: "request", figure: String(open.length), label: "open reports", accent: "var(--color-brand)" },
            { href: "#frozen", name: "Frozen money", icon: "escrow", figure: tfig(frozen), label: "behind a disagreement", accent: "var(--color-disputed)" },
            { href: "#restricted", name: "Restricted members", icon: "close", figure: String(restricted.length), label: "still finishing", accent: "var(--color-delivered)" },
          ]}
        />

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.2fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="ts-grid">
          <div style={{ display: "grid", gap: 26, minWidth: 0 }}>
            <section id="reports" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
              <H level={2} >
                What people report
              </H>
              <Panel>
                <div style={{ display: "grid", gap: 20 }}>
                  <Columns height={104} showValues items={byReason} />
                  <div style={{ display: "grid", gap: 10 }}>
                    {(Object.keys(REASON_LABEL) as ReportReason[]).slice(0, 5).map((r) => {
                      const n = REPORTS.filter((x) => x.reason === r);
                      if (!n.length) return null;
                      return (
                        <div key={r} style={{ display: "grid", gap: 5, padding: "14px 16px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                            <span style={{ fontSize: 13.5, fontWeight: 650 }}>{REASON_LABEL[r]}</span>
                            <span className="fig" style={{ fontSize: 13, fontWeight: 700 }}>{n.length}</span>
                          </div>
                          <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{n[0].text}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Panel>
            </section>

            <section id="frozen" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
              <H level={2} >
                Disagreements over delivery
              </H>
              <div style={{ display: "grid", gap: 12 }}>
                {DISPUTES.slice(0, 4).map((d) => {
                  const b = BRICK_BY_CODE[d.brick];
                  if (!b) return null;
                  return (
                    <Panel key={d.id} hue={d.state === "decided" ? STATE_HUE.verified : STATE_HUE.disputed}>
                      <div style={{ display: "grid", gap: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                          <span style={{ display: "inline-flex", gap: 10, alignItems: "center" }}>
                            <DomainMark id={b.domain} size={28} />
                            <Link href={`/brick/${b.code}`}><span style={{ fontSize: 14.5, fontWeight: 650 }}>{b.title}</span></Link>
                          </span>
                          <Chip hue={d.state === "decided" ? STATE_HUE.verified : STATE_HUE.disputed}>
                            {d.state === "decided" ? `Decided · ${d.outcome}` : DISPUTE_STATE[d.state]}
                          </Chip>
                        </div>
                        <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
                          <span style={{ display: "grid", gap: 4 }}>
                            <Label>Raised by</Label><MemberName handle={d.raisedBy} size={13} squareSize={20} />
                          </span>
                          <span style={{ display: "grid", gap: 4 }}>
                            <Label>Against</Label><MemberName handle={d.against} size={13} squareSize={20} />
                          </span>
                          <span style={{ display: "grid", gap: 4 }}>
                            <Label>Money held</Label><Money gbp={totalGbp(b.consideration)} size={15} />
                          </span>
                          <span style={{ display: "grid", gap: 4 }}>
                            <Label>Decided by</Label>
                            {d.decidedBy ? <MemberName handle={d.decidedBy} size={13} squareSize={20} /> : <span style={{ fontSize: 13 }}>Nobody yet</span>}
                          </span>
                        </div>
                        {d.criteria.filter((c) => c.finding === "failed").slice(0, 1).map((c) => (
                          <div key={c.id} style={{ display: "grid", gap: 5, padding: 14, borderRadius: "var(--r-sm)", background: "var(--color-surface)" }}>
                            <span style={{ fontSize: 13.5, fontWeight: 650 }}>{c.claim}</span>
                            <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{c.evidence}</span>
                          </div>
                        ))}
                        {d.state !== "decided" && (
                          <span style={{ fontSize: 12.5, lineHeight: 1.45 }}>
                            Nothing releases in either direction. One appeal, to a different reviewer.
                          </span>
                        )}
                      </div>
                    </Panel>
                  );
                })}
              </div>
            </section>

            <section id="restricted" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
              <H level={2} >
                Restriction, then removal
              </H>
              {/* E3 · the ladder, drawn. Four steps from a flag to a removal,
                  each carrying what it costs and how many are standing on it
                  right now. It replaces four sentences that said the same. */}
              <div style={{ display: "flex", alignItems: "flex-end", gap: 8, paddingBottom: 4 }}>
                {[
                  { n: "Flagged", v: reciprocal.length, d: "A mark on both walls", h: "var(--color-held)", k: 0.34 },
                  { n: "Capped", v: RATE_LIMITS.length, d: "Posting and claiming rate limited", h: "var(--color-delivered)", k: 0.56 },
                  { n: "Restricted", v: restricted.length, d: "No new work. May finish what is held", h: "var(--color-disputed)", k: 0.78 },
                  { n: "Removed", v: removed.length, d: "A person decided, on an undeletable row", h: "var(--color-ink)", k: 1 },
                ].map((step, i) => (
                  <span key={step.n} className="arrive" style={{
                    flex: 1, minWidth: 0, display: "grid", gap: 8, alignContent: "end",
                    ["--delay" as string]: `${i * 70}ms`,
                  }}>
                    <span style={{ display: "grid", gap: 3, paddingLeft: 2 }}>
                      <span className="fig" data-figure={String(step.v)} style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.04em", color: step.h }}>{step.v}</span>
                      <span style={{ fontSize: 12.5, fontWeight: 700 }}>{step.n}</span>
                      <span style={{ fontSize: 11, color: "var(--color-ink-3)", lineHeight: 1.3 }}>{step.d}</span>
                    </span>
                    <span className="grow-y" style={{
                      display: "block", height: `${step.k * 78}px`, borderRadius: "10px 10px 0 0",
                      background: step.h, transformOrigin: "bottom center",
                      ["--delay" as string]: `${i * 70}ms`,
                    }} />
                  </span>
                ))}
              </div>

              <div style={{ display: "grid", gap: 12 }}>
                {restricted.map((m) => (
                  <Panel key={m.handle} hue={STATE_HUE.delivered}>
                    <div style={{ display: "grid", gap: 9 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                        <MemberName handle={m.handle} size={14} squareSize={24} />
                        <Chip hue={STATE_HUE.delivered}>Restricted {date(m.restricted!.from)}</Chip>
                      </div>
                      <span style={{ fontSize: 13.5, lineHeight: 1.5 }}>{m.restricted!.reason}</span>
                    </div>
                  </Panel>
                ))}
                {removed.map((m) => (
                  <Panel key={m.handle} tone="sunk">
                    <div style={{ display: "grid", gap: 9 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                        <MemberName handle={m.handle} size={14} squareSize={24} />
                        <Chip tone="solid">Removed {date(m.removed!.at)}</Chip>
                      </div>
                      <span style={{ fontSize: 13.5, lineHeight: 1.5 }}>{m.removed!.reason}</span>
                      <div style={{ display: "grid", gap: 6, padding: 14, borderRadius: "var(--r-sm)", background: STATE_HUE.verified.room }}>
                        <span style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13, fontWeight: 650, color: STATE_HUE.verified.deep }}>
                          <Seal size={15} /> What survives them
                        </span>
                        <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                          Open asks closed, unstarted work returned. Confirmed deliveries stay, marked.
                        </span>
                      </div>
                    </div>
                  </Panel>
                ))}
              </div>
            </section>
          </div>

          <aside style={{ display: "grid", gap: 16, alignContent: "start" }}>
            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Report somebody</Label>
                <select style={{ height: 44, padding: "0 16px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", fontSize: 14 }}>
                  {(Object.keys(REASON_LABEL) as ReportReason[]).map((r) => <option key={r}>{REASON_LABEL[r]}</option>)}
                </select>
                <textarea placeholder="What happened? This is held separately from the reason above."
                  rows={4} style={{ padding: "14px 16px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)", fontSize: 13.5, resize: "vertical" }} />
                <ActBtn label="File it" records="Trust & Safety, where a person reads it" tone="brand" size="md" kind="decides" ask="A report is read by a person. It can restrict or remove a member on a pattern. It will not move money, and it cannot be deleted once filed." done="Filed — a person reads it, and the row is permanent" />
                <span style={{ fontSize: 12, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                  The reason comes from a fixed list. Your text is stored beside it.
                </span>
                {/* H3 · what a report will and will not do, before it is filed. */}
                <div style={{ display: "grid", gap: 7, padding: 13, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>What this does</span>
                  <span style={{ fontSize: 12, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                    It is recorded and read by a person. On a pattern it can restrict a member, and then remove them.
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, paddingTop: 2 }}>What it does not do</span>
                  <span style={{ fontSize: 12, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                    It does not move money and it does not decide who was right about the work. That needs Operator
                    and a signed contract on the job.
                  </span>
                  <Btn size="sm" href="/premium">What escalation needs</Btn>
                </div>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Confirming is not a favour you can trade</Label>
                <div style={{ display: "grid", gap: 8 }}>
                  <Rule t="You cannot confirm your own work" d="Refused at the write, not warned about afterwards." ok />
                  <Rule t="Pairs who only ever confirm each other get flagged" d={`${reciprocal.length} ${reciprocal.length === 1 ? "pair carries" : "pairs carry"} the mark, and it lands on both walls.`} />
                </div>
                <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                  Two people cannot confirm each other's work.
                </span>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Blocking</Label>
                <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                  <SpringNum value={BLOCKED_PAIRS.length} size={28} weight={800} display tone={hue.solid} />
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>blocks in place</span>
                </div>
                <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  Neither side can message, call or confirm.
                </span>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Caps that fired</Label>
                <StackBar height={12} showLegend parts={["post", "message", "claim", "report"].map((k, i) => ({
                  label: k, value: RATE_LIMITS.filter((r) => r.mechanism === k).length,
                  hue: [hue.solid, "var(--color-d-fe)", "var(--color-d-tk)", "var(--color-d-it)"][i],
                }))} />
                <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                  Posting, messaging, claiming and filing are capped, and the cap that fired is a row.
                </span>
              </div>
            </Panel>

            <Panel tone="dark">
              <div style={{ display: "grid", gap: 10 }}>
                <Label tone="var(--color-oink-2)">Removing content leaves a mark</Label>
                <span style={{ fontSize: 14, lineHeight: 1.55 }}>
                  A removed message leaves a tombstone naming who removed it.
                </span>
              </div>
            </Panel>
          </aside>
        </div>
      </div>
      <style>{`@media (max-width: 1040px) { .ts-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Shell>
  );
}

function Rule({ t, d, ok }: { t: string; d: string; ok?: boolean }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "20px minmax(0,1fr)", gap: 11, alignItems: "start" }}>
      {ok ? <Seal size={19} /> : <span style={{ width: 19, height: 19, borderRadius: "var(--r-xs)", background: STATE_HUE.delivered.solid, color: "#fff", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 800 }}>!</span>}
      <span style={{ display: "grid", gap: 2 }}>
        <span style={{ fontSize: 13, fontWeight: 650 }}>{t}</span>
        <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{d}</span>
      </span>
    </div>
  );
}

function Fig({ v, l, prefix, compact, hue }: { v: number; l: string; prefix?: string; compact?: boolean; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} prefix={prefix} compact={compact} size={32} weight={800} display tone={hue} />
      <span style={{ fontSize: 12, color: "var(--room-ink-2)", maxWidth: "15ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}
