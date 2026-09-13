import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Seal, Money, MemberName, StateMark, DomainMark } from "@/components/prim";
import { SpringNum, Columns, StackBar } from "@/components/draw";
import { IdentitySquare } from "@/components/IdentitySquare";
import { REPORTS, DISPUTES, BLOCKS, RATE_LIMITS, ADMIN_TRAIL } from "@/lib/content";
import { BRICKS, BRICK_BY_CODE, MEMBER_BY_HANDLE, ME, VERIFICATIONS } from "@/lib/seed";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { date, dateLong, totalGbp } from "@/lib/fmt";
import { NOW, DAY } from "@/lib/taxonomy";
import type { ReportReason } from "@/lib/types";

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

  /* Reciprocal pairs: two members who verify only each other, repeatedly. */
  const pairCount = new Map<string, number>();
  for (const v of VERIFICATIONS) {
    const k = [v.verifier, v.subject].sort().join("|");
    pairCount.set(k, (pairCount.get(k) ?? 0) + 1);
  }
  const reciprocal = [...pairCount.entries()]
    .filter(([k, n]) => n >= 2 && pairCount.get(k.split("|").reverse().join("|")) !== undefined)
    .slice(0, 4);

  return (
    <Shell title="Trust & Safety" sub="What is never decided automatically" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ display: "grid", gap: 12, maxWidth: 600 }}>
              <h1 className="display" style={{ fontSize: "clamp(30px, 4.6vw, 56px)" }}>Two things a machine may never conclude</h1>
              <p style={{ fontSize: 15.5, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                Removing a member, and releasing held money. Automatic checks may restrict, flag and queue — they may
                not decide either of those. A person does, and the decision is written where nobody can delete it.
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: 26 }}>
              <Fig v={open.length} l="reports waiting on a person" hue={hue.solid} />
              <Fig v={frozen} l="frozen behind a disagreement" prefix="£" compact hue="var(--color-disputed)" />
              <Fig v={restricted.length} l="restricted, still finishing" hue="var(--color-delivered)" />
            </div>
          </div>
        </Room>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.2fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="ts-grid">
          <div style={{ display: "grid", gap: 26, minWidth: 0 }}>
            <section style={{ display: "grid", gap: 14 }}>
              <H level={2} sub="A report carries the reporter, the subject, a reason from a fixed list, and free text held separately from the reason — so reports are countable by kind.">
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

            <section style={{ display: "grid", gap: 14 }}>
              <H level={2} sub="When an issuer says work was not delivered, the held money stops. The criteria on the job are the subject, and the outcome is written as a row on the job rather than as a message.">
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
                            {d.state === "decided" ? `decided · ${d.outcome}` : d.state}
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
                            Nothing releases while this is open, in either direction. There is one appeal, inside a stated
                            window, decided by a different reviewer.
                          </span>
                        )}
                      </div>
                    </Panel>
                  );
                })}
              </div>
            </section>

            <section style={{ display: "grid", gap: 14 }}>
              <H level={2} sub="Restriction comes before removal, because taking somebody out mid-obligation moves their loss onto their counterparty.">
                Restriction, then removal
              </H>
              <div style={{ display: "grid", gap: 12 }}>
                {restricted.map((m) => (
                  <Panel key={m.handle} hue={STATE_HUE.delivered}>
                    <div style={{ display: "grid", gap: 9 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                        <MemberName handle={m.handle} size={14} squareSize={24} />
                        <Chip hue={STATE_HUE.delivered}>Restricted {date(m.restricted!.from)}</Chip>
                      </div>
                      <span style={{ fontSize: 13.5, lineHeight: 1.5 }}>{m.restricted!.reason}</span>
                      <span style={{ fontSize: 12.5, color: "var(--color-ink-2)" }}>
                        Barred from taking anything new. Still able to finish what they already hold — which is the
                        whole point of having this step.
                      </span>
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
                          Their open asks closed and their unstarted work went back to the market. Their confirmed
                          deliveries stay in place and stay marked — deleting them would rewrite the record of
                          everybody who dealt with them.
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
                <select style={{ height: 44, padding: "0 16px", borderRadius: 99, background: "var(--color-sunk)", fontSize: 14 }}>
                  {(Object.keys(REASON_LABEL) as ReportReason[]).map((r) => <option key={r}>{REASON_LABEL[r]}</option>)}
                </select>
                <textarea placeholder="What happened? This is held separately from the reason above."
                  rows={4} style={{ padding: "14px 16px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)", fontSize: 13.5, resize: "vertical" }} />
                <Btn tone="brand" full>File it</Btn>
                <span style={{ fontSize: 12, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                  The reason comes from a fixed list so reports stay countable by kind. Your text is stored beside it,
                  never inside it.
                </span>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Confirming is not a favour you can trade</Label>
                <div style={{ display: "grid", gap: 8 }}>
                  <Rule t="You cannot confirm your own work" d="Refused at the write, not warned about afterwards." ok />
                  <Rule t="Pairs who only ever confirm each other get flagged" d={`${reciprocal.length} pairs currently carry the mark, and it lands on both walls.`} />
                </div>
                <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
                  A confirmation is worth nothing if two people can issue it to one another.
                </span>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Blocking</Label>
                <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                  <SpringNum value={BLOCKS.length} size={28} weight={800} display tone={hue.solid} />
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>blocks in place</span>
                </div>
                <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  Once either side blocks, neither can message, call or confirm the other. A block does not dissolve
                  an obligation that already exists — that moves to the dispute path instead.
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
                  Posting, messaging, claiming and filing are all capped per member per period, and the cap that fired
                  is recorded as a row — so abusing a mechanism is visible rather than merely prevented.
                </span>
              </div>
            </Panel>

            <Panel tone="dark">
              <div style={{ display: "grid", gap: 10 }}>
                <Label tone="var(--color-oink-2)">Removing content leaves a mark</Label>
                <span style={{ fontSize: 14, lineHeight: 1.55 }}>
                  A removed message becomes a tombstone showing that removal happened and by whom. Silent deletion
                  inside a two-party room cannot be told apart from tampering, so it is not available.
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
      {ok ? <Seal size={19} /> : <span style={{ width: 19, height: 19, borderRadius: 99, background: STATE_HUE.delivered.solid, color: "#fff", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 800 }}>!</span>}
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
