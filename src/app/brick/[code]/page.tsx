import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, StateMark, DomainMark, Money as M, Fig } from "@/components/prim";
import { Consideration, BrickCard } from "@/components/brick";
import { SpringNum, Deplete, StackBar, Reveal, Stagger, StaggerItem } from "@/components/draw";
import { Committed, VerifyStrike } from "@/components/Authored";
import { Dial } from "@/components/draw";
import { BRICKS, BRICK_BY_CODE, VERIFICATIONS, SETTLEMENTS, VENTURES, SOCIETIES, ME, MEMBER_BY_HANDLE } from "@/lib/seed";
import { DISPUTES, CONTRACTS, CALLS, THREADS } from "@/lib/content";
import { DOMAIN_BY_ID, TYPE_BY_CODE, JURISDICTION_NAME, NOW, DAY } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE, STATE_MEANS, SURFACE_HUE } from "@/lib/palette";
import { comparables } from "@/lib/consensus";
import { standingOf } from "@/lib/standing";
import { totalGbp, gbp, date, dateLong, until } from "@/lib/fmt";
import { ASSET_LABEL } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BrickPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const b = BRICK_BY_CODE[decodeURIComponent(code)];
  if (!b) notFound();

  const hue = DOMAIN_HUE[b.domain];
  const st = STATE_HUE[b.state];
  const type = TYPE_BY_CODE[b.typeCode];
  const venture = b.venture ? VENTURES.find((v) => v.id === b.venture) : null;
  const society = b.society ? SOCIETIES.find((x) => x.id === b.society) : null;
  const verification = VERIFICATIONS.find((v) => v.brick === b.code);
  const settles = SETTLEMENTS.filter((x) => x.brick === b.code).sort((a, z) => a.at - z.at);
  const dispute = DISPUTES.find((d) => d.brick === b.code);
  const contract = CONTRACTS.find((c) => c.brick === b.code);
  const calls = CALLS.filter((c) => c.subjectKind === "brick" && c.subject === b.code);
  const thread = THREADS.find((t) => t.messages.some((msg) => msg.brick === b.code));
  const deps = b.dependsOn.map((c) => BRICK_BY_CODE[c]).filter(Boolean);
  const blocks = BRICKS.filter((x) => x.dependsOn.includes(b.code));
  const comps = comparables(b.domain, b.typeCode);
  const mine = b.holder === ME, issuedByMe = b.issuer === ME;
  const u = until(b.deadline);
  const totalDays = Math.max(1, Math.round((b.deadline - b.postedAt) / DAY));
  const live = b.state === "open" || b.state === "held";
  const metCount = b.criteria.filter((c) => c.status === "met").length;

  const steps = [
    { at: b.postedAt, label: "Posted", who: b.issuer, note: `Visible to ${b.visibility === "public" ? "everybody" : b.visibility === "society" ? society?.name ?? "a room" : "named parties only"}`, done: true },
    { at: b.claimedAt, label: "Taken", who: b.holder, note: "Money was held and the clock started, in one transaction.", done: !!b.claimedAt },
    { at: b.deliveredAt, label: "Delivered", who: b.holder, note: "The holder says it is done. This releases nothing.", done: !!b.deliveredAt },
    { at: b.verifiedAt, label: "Confirmed", who: b.verifier, note: "Somebody who is not the holder checked it. This is the row that writes standing.", done: !!b.verifiedAt },
    { at: b.settledAt, label: "Paid", who: b.issuer, note: "Held money released against the criteria.", done: !!b.settledAt },
  ];

  return (
    <Shell title={b.code} sub={b.title} hue={hue} wide>
      <div style={{ display: "grid", gap: 26, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 24 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <StateMark state={b.state} showMeaning />
              <Chip href={`/market?d=${b.domain}`} hue={{ solid: hue.solid, room: "rgba(255,255,255,.6)", deep: hue.deep }}>{DOMAIN_BY_ID[b.domain].name}</Chip>
              <Chip title={type?.requires.join(" · ")}><span className="fig" style={{ fontSize: 11.5 }}>{b.typeCode}</span></Chip>
              <Chip>{JURISDICTION_NAME[b.jurisdiction] ?? b.jurisdiction}</Chip>
              {society && <Chip href={`/society/${society.id}`} hue={SURFACE_HUE.societies}>{society.name}</Chip>}
              {b.transferable && <Chip title="Can be handed on — to somebody who accepts">Transferable</Chip>}
              {b.splitWith && <Chip>Split between two</Chip>}
              {type?.gap && <Chip hue={STATE_HUE.delivered}>No registry type fits this</Chip>}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 34, alignItems: "end" }} className="bk-hero">
              <div style={{ display: "grid", gap: 14, minWidth: 0 }}>
                <span className="fig" style={{ fontSize: 14, fontWeight: 600, color: "var(--room-ink-3)" }}>{b.code}</span>
                <h1 className="display" style={{ fontSize: "clamp(28px, 4.2vw, 52px)" }}>{b.title}</h1>
                <p style={{ fontSize: 15.5, color: "var(--room-ink-2)", lineHeight: 1.5, maxWidth: "58ch" }}>{b.brief}</p>
              </div>
              <div style={{ display: "grid", gap: 12, justifyItems: "end" }}>
                <SpringNum value={totalGbp(b.consideration)} prefix="£" compact size={52} weight={800} display tone={hue.solid} />
                <span style={{ fontSize: 13, color: "var(--room-ink-2)" }}>{b.consideration.length === 1 ? ASSET_LABEL[b.consideration[0].kind] : `${b.consideration.length} instruments`}</span>
                {live && (
                  <div style={{ display: "grid", gap: 7, width: 200 }}>
                    <Deplete elapsed={totalDays - u.days} total={totalDays} overdue={u.overdue} height={8} />
                    <span style={{ fontSize: 12.5, color: "var(--room-ink-2)", textAlign: "right" }}>
                      {u.overdue ? `${Math.abs(u.days)} days past the deadline` : `${u.days} days left · due ${dateLong(b.deadline)}`}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Room>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.55fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="bk-grid">
          <div style={{ display: "grid", gap: 26, minWidth: 0 }}>

            {/* Criteria — drawn as progress, then listed */}
            <section style={{ display: "grid", gap: 14 }}>
              <H level={2} sub="What finished means, fixed before anybody claimed it. Acceptance is tested against these lines and nothing else — and they are the subject of any dispute.">
                What counts as done
              </H>
              <Panel>
                <div style={{ display: "grid", gap: 18 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                    <span style={{ display: "inline-flex", alignItems: "baseline", gap: 8 }}>
                      <SpringNum value={metCount} size={30} weight={800} display tone="var(--color-verified)" />
                      <span style={{ fontSize: 15, color: "var(--color-ink-3)" }}>of {b.criteria.length} met</span>
                    </span>
                    <div style={{ flex: 1, minWidth: 140 }}>
                      <StackBar height={10} total={b.criteria.length} parts={[
                        { label: "met", value: metCount, hue: "var(--color-verified)" },
                        { label: "failed", value: b.criteria.filter((c) => c.status === "failed").length, hue: "var(--color-disputed)" },
                        { label: "open", value: b.criteria.filter((c) => !["met", "failed"].includes(c.status)).length, hue: "var(--color-sunk)" },
                      ]} />
                    </div>
                  </div>
                  <div style={{ display: "grid", gap: 10 }}>
                    {b.criteria.map((c, i) => {
                      const tone = c.status === "met" ? "var(--color-verified)" : c.status === "failed" ? "var(--color-disputed)" : "var(--color-ink-4)";
                      return (
                        <div key={c.id} style={{ display: "grid", gridTemplateColumns: "22px minmax(0,1fr) auto", gap: 14, alignItems: "start", padding: "14px 16px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                          {c.status === "met"
                            ? <Seal size={20} />
                            : <span style={{ width: 20, height: 20, borderRadius: 99, border: `2px solid ${tone}`, display: "grid", placeItems: "center" }} className="fig">
                                <span style={{ fontSize: 10, fontWeight: 700, color: tone }}>{i + 1}</span>
                              </span>}
                          <span style={{ display: "grid", gap: 6, minWidth: 0 }}>
                            <span style={{ fontSize: 14, lineHeight: 1.5 }}>{c.text}</span>
                            {c.counteredText && (
                              <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", padding: "9px 12px", borderRadius: 10, background: "var(--color-surface)" }}>
                                <strong style={{ fontWeight: 700 }}>Countered · </strong>{c.counteredText}
                              </span>
                            )}
                          </span>
                          <span style={{ fontSize: 11.5, fontWeight: 650, color: tone, textTransform: "capitalize" }}>{c.status}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Panel>
            </section>

            <section style={{ display: "grid", gap: 14 }}>
              <H level={2} sub="Each component settles on its own terms. The total is an aggregation for reading, not the instrument.">The price</H>
              <Panel><Consideration parts={b.consideration} compactMode={false} /></Panel>
              {b.escrow && (
                <Panel tone="sunk">
                  <div style={{ display: "grid", gap: 8 }}>
                    <Label>Escrow</Label>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
                      <span className="fig" style={{ fontSize: 12, color: "var(--color-ink-2)", wordBreak: "break-all" }}>{b.escrow.contract}</span>
                      <Chip hue={b.escrow.locked ? STATE_HUE.open : STATE_HUE.verified}>
                        {b.escrow.locked ? "Locked to the state of this job" : b.escrow.releasedAt ? `Released ${date(b.escrow.releasedAt)}` : "Returned"}
                      </Chip>
                    </div>
                    <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                      Pantara cannot reach this contract and holds no client money at any point.
                    </span>
                  </div>
                </Panel>
              )}
            </section>

            {dispute && (
              <section style={{ display: "grid", gap: 14 }}>
                <H level={2} sub="Held money does not release while this is open. The criteria above are the subject; the outcome is written as a row on this job, not as a message.">The disagreement</H>
                <Panel hue={STATE_HUE.disputed}>
                  <div style={{ display: "grid", gap: 16 }}>
                    <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
                      <Party label="Raised by" handle={dispute.raisedBy} />
                      <Party label="Against" handle={dispute.against} />
                      <div style={{ display: "grid", gap: 5 }}>
                        <Label tone="var(--color-disputed)">Arbitrator</Label>
                        {dispute.arbitrator ? <MemberName handle={dispute.arbitrator} size={13.5} /> : <span style={{ fontSize: 13 }}>Not yet routed</span>}
                      </div>
                    </div>
                    {dispute.criteria.slice(0, 3).map((c) => (
                      <div key={c.id} style={{ display: "grid", gap: 5, padding: "13px 15px", borderRadius: "var(--r-sm)", background: "var(--color-surface)" }}>
                        <span style={{ fontSize: 13.5, fontWeight: 650 }}>{c.claim}</span>
                        <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{c.evidence}</span>
                        {c.finding && <Chip hue={c.finding === "failed" ? STATE_HUE.disputed : STATE_HUE.verified}>Found: {c.finding}</Chip>}
                      </div>
                    ))}
                    <Refusal label="Never decided automatically">
                      Release of held money is decided by a person. Automatic checks may restrict, flag and queue; they may not conclude this.
                    </Refusal>
                  </div>
                </Panel>
              </section>
            )}

            <section style={{ display: "grid", gap: 14 }}>
              <H level={2}>What happened, and when</H>
              <div style={{ display: "grid", gap: 0 }}>
                {steps.map((t, i) => (
                  <div key={t.label} style={{ display: "grid", gridTemplateColumns: "34px minmax(0,1fr)", gap: 16 }}>
                    <div style={{ display: "grid", justifyItems: "center", gap: 0 }}>
                      <span style={{
                        width: 22, height: 22, borderRadius: 99, marginTop: 4,
                        background: t.done ? (t.label === "Confirmed" ? "var(--color-verified)" : hue.solid) : "var(--color-sunk)",
                        border: t.done ? "none" : "2px dashed var(--color-ink-4)",
                        display: "grid", placeItems: "center",
                      }}>
                        {t.done && t.label === "Confirmed" && <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M2.6 6.2l2.3 2.3 4.5-5" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                      </span>
                      {i < steps.length - 1 && <span style={{ width: 2, flex: 1, minHeight: 26, background: t.done ? hue.solid : "var(--color-line)", opacity: t.done ? 0.35 : 1 }} />}
                    </div>
                    <div style={{ display: "grid", gap: 5, paddingBottom: 22, opacity: t.done ? 1 : 0.5 }}>
                      <div style={{ display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
                        <span style={{ fontSize: 15.5, fontWeight: 700, letterSpacing: "-0.02em" }}>{t.label}</span>
                        {t.at && <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>{dateLong(t.at)}</span>}
                        {!t.done && <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>not yet</span>}
                      </div>
                      {t.who && t.done && <MemberName handle={t.who} size={13} squareSize={20} />}
                      <span style={{ fontSize: 12.5, color: "var(--color-ink-3)", lineHeight: 1.45, maxWidth: "62ch" }}>{t.note}</span>
                    </div>
                  </div>
                ))}
              </div>

              {verification && (
                <Panel hue={STATE_HUE.verified}>
                  <div style={{ display: "grid", gap: 10 }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                      <Seal size={20} />
                      <Label tone="var(--color-verified)">What the checker said</Label>
                      {verification.paid && <Chip>Paid verifier</Chip>}
                    </div>
                    <span style={{ fontSize: 15, lineHeight: 1.55 }}>{verification.note}</span>
                    <span style={{ fontSize: 12.5, color: "var(--color-ink-2)" }}>
                      {MEMBER_BY_HANDLE[verification.verifier]?.name} put their own standing behind this. It stood at{" "}
                      <strong style={{ fontWeight: 700 }}>{verification.verifierStandingAtTime}</strong> on {date(verification.at)}.
                    </span>
                  </div>
                </Panel>
              )}
            </section>

            {(deps.length > 0 || blocks.length > 0) && (
              <section style={{ display: "grid", gap: 14 }}>
                <H level={2} sub="Dependency order inside the venture. The wall reads these rows.">What it is joined to</H>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(268px, 1fr))", gap: 12 }}>
                  {[...deps, ...blocks].slice(0, 6).map((d) => <BrickCard key={d.code} b={d} />)}
                </div>
              </section>
            )}
          </div>

          <aside style={{ display: "grid", gap: 16, alignContent: "start", position: "sticky", top: "calc(var(--topbar) + 10px)" }} className="bk-flank">
            <Panel>
              <div style={{ display: "grid", gap: 18 }}>
                <Label>Who is on it</Label>
                <Party label="Issued by" handle={b.issuer} standing />
                {b.holder ? <Party label="Held by" handle={b.holder} standing /> : (
                  <div style={{ display: "grid", gap: 5 }}><Label>Held by</Label><span style={{ fontSize: 13.5, color: "var(--color-ink-3)" }}>Nobody has taken it</span></div>
                )}
                {b.splitWith && <Party label="Split with" handle={b.splitWith} standing />}
                {b.verifier ? <Party label="Checked by" handle={b.verifier} standing /> : (
                  <div style={{ display: "grid", gap: 5 }}>
                    <Label>Checked by</Label>
                    <span style={{ fontSize: 13.5, color: "var(--color-ink-3)" }}>Nobody yet. It may not be the holder.</span>
                  </div>
                )}
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 10 }}>
                <Label>If nothing happens</Label>
                <Committed brick={b} viewer={ME} alwaysOpen />
              </div>
            </Panel>

            {(mine || issuedByMe) && (
              <Panel hue={SURFACE_HUE.work}>
                <div style={{ display: "grid", gap: 10 }}>
                  <Label tone={SURFACE_HUE.work.deep}>{mine ? "Your options" : "Your side"}</Label>
                  {mine ? (
                    <>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <Btn size="sm">Hand it back</Btn>
                        <Btn size="sm" disabled={!b.transferable} title={b.transferable ? "An offer the recipient has to accept" : "Not marked transferable at issuance"}>Hand it on</Btn>
                      </div>
                      <Btn tone="brand" full>Declare it done</Btn>
                      <span style={{ fontSize: 12, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                        That writes a delivery row. It releases nothing — somebody who is not you confirms it.
                      </span>
                    </>
                  ) : (
                    <div style={{ display: "grid", gap: 8 }}>
                      <Btn size="sm" full>Name a verifier</Btn>
                      <Btn size="sm" full>Re-scope it outward</Btn>
                    </div>
                  )}
                </div>
              </Panel>
            )}

            {b.state === "delivered" && !mine && !issuedByMe && (
              <Panel hue={STATE_HUE.verified}>
                <div style={{ display: "grid", gap: 10 }}>
                  <Label tone="var(--color-verified)">You can confirm this</Label>
                  <span style={{ fontSize: 13, lineHeight: 1.5 }}>You have never held it and you did not issue it, so you are eligible.</span>
                  <VerifyStrike code={b.code} holder={b.holder ?? ""} />
                </div>
              </Panel>
            )}

            <Panel>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div style={{ display: "grid", gap: 3 }}>
                  <SpringNum value={b.opens} size={26} weight={800} display />
                  <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>opens</span>
                </div>
                <div style={{ display: "grid", gap: 3 }}>
                  <SpringNum value={b.watchers} size={26} weight={800} display />
                  <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>watching</span>
                </div>
              </div>
            </Panel>

            <Panel pad={false}>
              <div style={{ padding: "16px 20px 8px" }}><Label>Read next</Label></div>
              <div style={{ display: "grid", paddingBottom: 8 }}>
                {venture && <Flank href={`/venture/${venture.id}`} l="Venture" v={venture.name} />}
                {society && <Flank href={`/society/${society.id}`} l="Society" v={society.name} />}
                {thread && <Flank href={`/inbox?t=${thread.id}`} l="Thread" v={thread.title} />}
                {contract && <Flank href={`/clerk?c=${contract.id}`} l="Contract" v={`Version ${contract.version}`} />}
                {calls.length > 0 && <Flank href="/workroom" l="Calls" v={`${calls.length} about this`} />}
                <Flank href={`/consensus?d=${b.domain}`} l="What this costs" v={DOMAIN_BY_ID[b.domain].name} />
              </div>
            </Panel>

            {comps.length > 0 && (
              <Panel pad={false}>
                <div style={{ padding: "16px 20px 8px" }}><Label>What this type settles for</Label></div>
                <div style={{ paddingBottom: 10 }}>
                  {comps.slice(0, 5).map((c) => (
                    <Link key={c.brick} href={`/brick/${c.brick}`}>
                      <div className="hoverable" style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "9px 20px" }}>
                        <span className="fig" style={{ fontSize: 12, color: "var(--color-ink-3)" }}>{c.brick}</span>
                        <M gbp={c.gbp} size={13.5} />
                      </div>
                    </Link>
                  ))}
                </div>
              </Panel>
            )}
          </aside>
        </div>
      </div>
      <style>{`
        @media (max-width: 1080px) { .bk-grid { grid-template-columns: minmax(0,1fr) !important; } .bk-flank { position: static !important; } .bk-hero { grid-template-columns: minmax(0,1fr) !important; } }
      `}</style>
    </Shell>
  );
}

function Party({ label, handle, standing }: { label: string; handle: string; standing?: boolean }) {
  const s = standingOf(handle);
  return (
    <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
      <Label>{label}</Label>
      <MemberName handle={handle} size={14.5} squareSize={26} />
      {standing && s.delivered > 0 && (
        <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--color-ink-3)" }}>
          <span style={{ display: "inline-flex", width: 44, height: 5, borderRadius: 99, background: "var(--color-sunk)", overflow: "hidden" }}>
            <span style={{ width: `${s.score}%`, background: "var(--color-verified)", borderRadius: 99 }} />
          </span>
          {s.score} · {s.delivered} confirmed
        </span>
      )}
    </div>
  );
}

function Flank({ href, l, v }: { href: string; l: string; v: string }) {
  return (
    <Link href={href} className="hoverable">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 20px", alignItems: "center" }}>
        <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>{l}</span>
        <span style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{v}</span>
      </div>
    </Link>
  );
}
