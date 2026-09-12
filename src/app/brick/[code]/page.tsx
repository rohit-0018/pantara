import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Micro, Fig, Money, H, Panel, PanelHead, Chip, Btn, Refusal, Empty, MemberName, Seal, StateMark, STATE_META } from "@/components/prim";
import { Consideration, Deadline, DomainTag, BrickRow, BrickHead } from "@/components/brick";
import { StandingInline } from "@/components/Standing";
import { SealStrike, Committed } from "@/components/Authored";
import { BRICKS, BRICK_BY_CODE, VERIFICATIONS, SETTLEMENTS, VENTURES, SOCIETIES, ME, MEMBER_BY_HANDLE } from "@/lib/seed";
import { DISPUTES, CONTRACTS, CALLS, THREADS } from "@/lib/content";
import { DOMAIN_BY_ID, TYPE_BY_CODE, JURISDICTION_NAME, NOW, DAY } from "@/lib/taxonomy";
import { comparables, demandSignal } from "@/lib/consensus";
import { standingOf } from "@/lib/standing";
import { totalGbp, gbp, date, stamp, ago, until } from "@/lib/fmt";
import { ASSET_LABEL } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BrickPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const b = BRICK_BY_CODE[decodeURIComponent(code)];
  if (!b) notFound();

  const type = TYPE_BY_CODE[b.typeCode];
  const venture = b.venture ? VENTURES.find((v) => v.id === b.venture) : null;
  const society = b.society ? SOCIETIES.find((s) => s.id === b.society) : null;
  const verification = VERIFICATIONS.find((v) => v.brick === b.code);
  const settles = SETTLEMENTS.filter((s) => s.brick === b.code).sort((a, z) => a.at - z.at);
  const dispute = DISPUTES.find((d) => d.brick === b.code);
  const contract = CONTRACTS.find((c) => c.brick === b.code);
  const calls = CALLS.filter((c) => c.subjectKind === "brick" && c.subject === b.code);
  const deps = b.dependsOn.map((c) => BRICK_BY_CODE[c]).filter(Boolean);
  const blocks = BRICKS.filter((x) => x.dependsOn.includes(b.code));
  const comps = comparables(b.domain, b.typeCode);
  const mine = b.holder === ME;
  const issuedByMe = b.issuer === ME;
  const thread = THREADS.find((t) => t.messages.some((m) => m.brick === b.code));

  const timeline = [
    { at: b.postedAt, label: "Posted", who: b.issuer, note: `Visibility set to ${b.visibility === "public" ? "everybody" : b.visibility === "society" ? `the ${society?.name ?? "society"} room` : "a closed room of named parties"}` },
    b.claimedAt && { at: b.claimedAt, label: "Claimed", who: b.holder!, note: "Acceptance moved the brick into a hand, wrote the hold and started the delivery clock in one transaction." },
    b.deliveredAt && { at: b.deliveredAt, label: "Delivered", who: b.holder!, note: "Holder states the criteria are met. Nothing releases on this row alone." },
    b.verifiedAt && { at: b.verifiedAt, label: "Verified", who: b.verifier!, note: "Confirmed by a party who is not the holder. This is the row that writes standing." },
    b.settledAt && { at: b.settledAt, label: "Settled", who: b.issuer, note: "Held consideration released against the criteria." },
  ].filter(Boolean) as { at: number; label: string; who: string; note: string }[];

  return (
    <Shell title={b.code} sub={b.title}>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 300px", gap: 20, alignItems: "start" }} className="brick-detail">
        <div style={{ display: "grid", gap: 18, minWidth: 0 }}>

          {/* metadata chip rail — Linear Inbox anatomy */}
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap", alignItems: "center", paddingBottom: 12, borderBottom: "1px solid var(--color-rule)" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 24, padding: "0 8px", background: "var(--color-ink)", color: "var(--color-panel)" }}>
              <Fig value={b.code} size={11.5} weight={560} />
            </span>
            {b.state === "verified" || b.state === "settled" ? <SealStrike /> : null}
            <span style={{ height: 24, display: "inline-flex", alignItems: "center", padding: "0 8px", border: "1px solid var(--color-rule)" }}>
              <StateMark state={b.state} />
            </span>
            <Chip href={`/market?d=${b.domain}`}>{DOMAIN_BY_ID[b.domain].name}</Chip>
            <Chip title={type?.requires.join(" · ")}><span className="fig" style={{ fontSize: 10.5 }}>{b.typeCode}</span></Chip>
            <Chip>{JURISDICTION_NAME[b.jurisdiction] ?? b.jurisdiction}</Chip>
            {society && <Chip href={`/society/${society.id}`} tone="house">{society.name}</Chip>}
            {b.transferable && <Chip title="The issuer marked this transferable at issuance, so it can be handed on — to somebody who accepts.">Transferable</Chip>}
            {b.splitWith && <Chip title="Two names on one record, one acceptance path.">Split</Chip>}
            {type?.gap && <Chip tone="seal">Gap row — no type fits</Chip>}
          </div>

          <H level={1} sub={b.brief}>{b.title}</H>

          {/* Acceptance criteria — ordered lines, each a separate row */}
          <section style={{ display: "grid", gap: 8 }}>
            <H level={3} sub="What completion means, fixed before the brick was claimed. Acceptance is tested against these lines and nothing else — and they are the subject of any dispute.">
              Acceptance criteria
            </H>
            <Panel pad={false}>
              {b.criteria.map((c, i) => (
                <div key={c.id} style={{
                  display: "grid", gridTemplateColumns: "26px minmax(0,1fr) 92px", gap: 12,
                  padding: "10px 12px", alignItems: "start",
                  borderBottom: i < b.criteria.length - 1 ? "1px solid var(--color-rule-2)" : undefined,
                  borderLeft: `2px solid ${c.status === "met" ? "var(--color-seal)" : c.status === "failed" ? "var(--color-ink)" : "transparent"}`,
                }}>
                  <Fig value={i + 1} size={11.5} dim />
                  <span style={{ display: "grid", gap: 4, minWidth: 0 }}>
                    <span style={{ fontSize: 13, lineHeight: 1.5 }}>{c.text}</span>
                    {c.counteredText && (
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", borderLeft: "2px solid var(--color-rule)", paddingLeft: 8 }}>
                        <Micro as="span">Countered</Micro> {c.counteredText}
                      </span>
                    )}
                  </span>
                  <Micro style={{ textAlign: "right", color: c.status === "met" ? "var(--color-seal)" : c.status === "failed" ? "var(--color-ink)" : "var(--color-ink-3)" }}>
                    {c.status}
                  </Micro>
                </div>
              ))}
            </Panel>
          </section>

          {/* Consideration */}
          <section style={{ display: "grid", gap: 8 }}>
            <H level={3} sub="Each component is typed separately and settles independently. The total is an aggregation for reading, not the instrument.">
              Consideration
            </H>
            <Consideration parts={b.consideration} compactMode={false} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingTop: 4 }}>
              <Micro>Aggregate, GBP-equivalent</Micro>
              <Money gbp={totalGbp(b.consideration)} size={17} />
            </div>
            {b.escrow && (
              <div style={{ display: "flex", gap: 10, alignItems: "center", padding: "9px 10px", border: "1px solid var(--color-rule)", background: "var(--color-recess)" }}>
                <Micro>Non-custodial escrow</Micro>
                <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-2)", overflow: "hidden", textOverflow: "ellipsis" }}>{b.escrow.contract}</span>
                <Micro style={{ marginLeft: "auto", color: b.escrow.locked ? "var(--color-ink)" : "var(--color-ink-3)" }}>
                  {b.escrow.locked ? "Locked to brick state" : b.escrow.releasedAt ? `Released ${date(b.escrow.releasedAt)}` : "Returned"}
                </Micro>
              </div>
            )}
            <Micro style={{ color: "var(--color-ink-4)" }}>
              Pantara cannot reach this contract and holds no client money at any point. Cash moves through licensed third-party processors.
            </Micro>
          </section>

          {/* Dispute */}
          {dispute && (
            <section style={{ display: "grid", gap: 8 }}>
              <H level={3} sub="Held settlement does not release while this is open. The criteria above are the subject; the outcome is written as a row on this brick, not as a message.">
                Delivery dispute
              </H>
              <Panel pad={false}>
                <PanelHead title={`Raised ${date(dispute.at)}`} right={<Micro>{dispute.state}{dispute.outcome ? ` · ${dispute.outcome}` : ""}</Micro>} />
                <div style={{ padding: 12, display: "grid", gap: 10 }}>
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                    <Party label="Raised by" handle={dispute.raisedBy} />
                    <Party label="Against" handle={dispute.against} />
                    <div style={{ display: "grid", gap: 3 }}>
                      <Micro>Arbitrator</Micro>
                      {dispute.arbitrator ? <MemberName handle={dispute.arbitrator} size={12.5} squareSize={15} /> : <Micro style={{ color: "var(--color-ink-3)" }}>Not yet routed</Micro>}
                    </div>
                  </div>
                  {dispute.criteria.filter((c) => c.finding !== "met" || true).map((c) => (
                    <div key={c.id} style={{ borderLeft: "2px solid var(--color-rule)", paddingLeft: 10, display: "grid", gap: 3 }}>
                      <span style={{ fontSize: 12, fontWeight: 500 }}>{c.claim}</span>
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>{c.evidence}</span>
                      {c.finding && <Micro style={{ color: c.finding === "failed" ? "var(--color-ink)" : "var(--color-seal)" }}>Found: {c.finding}</Micro>}
                    </div>
                  ))}
                  <Refusal label="Never decided automatically">
                    Release of held money is decided by a person. Automated checks may restrict, flag and queue; they may not conclude this.
                  </Refusal>
                </div>
              </Panel>
            </section>
          )}

          {/* Timeline */}
          <section style={{ display: "grid", gap: 8 }}>
            <H level={3}>What the record holds</H>
            <Panel pad={false}>
              {timeline.map((t, i) => (
                <div key={i} style={{
                  display: "grid", gridTemplateColumns: "100px 96px minmax(0,1fr)", gap: 12, padding: "10px 12px",
                  borderBottom: i < timeline.length - 1 ? "1px solid var(--color-rule-2)" : undefined, alignItems: "start",
                }} className="tl-row">
                  <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{date(t.at)}</span>
                  <Micro style={{ color: t.label === "Verified" ? "var(--color-seal)" : "var(--color-ink)" }}>{t.label}</Micro>
                  <span style={{ display: "grid", gap: 4, minWidth: 0 }}>
                    <MemberName handle={t.who} size={12.5} squareSize={15} />
                    <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{t.note}</span>
                  </span>
                </div>
              ))}
              {verification && (
                <div style={{ padding: "12px", borderTop: "1px solid var(--color-rule)", background: "var(--color-recess)", display: "grid", gap: 6 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <Seal size={13} />
                    <Micro style={{ color: "var(--color-seal)" }}>Verifier's note</Micro>
                    {verification.paid && <Chip>Paid verifier</Chip>}
                  </div>
                  <span style={{ fontSize: 12.5, lineHeight: 1.5 }}>{verification.note}</span>
                  <Micro style={{ color: "var(--color-ink-3)" }}>
                    {MEMBER_BY_HANDLE[verification.verifier]?.name} committed their own standing to this attestation, which stood at{" "}
                    <span className="fig">{verification.verifierStandingAtTime}</span> on {date(verification.at)}.
                  </Micro>
                </div>
              )}
            </Panel>
            {settles.length > 0 && (
              <Panel pad={false}>
                <PanelHead title="Settlement rows" sub="one hold and one release per brick, enforced at the database" />
                {settles.map((s, i) => (
                  <div key={s.id} style={{ display: "grid", gridTemplateColumns: "80px 84px minmax(0,1fr) auto", gap: 12, padding: "8px 12px", alignItems: "center", borderBottom: i < settles.length - 1 ? "1px solid var(--color-rule-2)" : undefined }}>
                    <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{date(s.at)}</span>
                    <Micro style={{ color: s.kind === "release" ? "var(--color-seal)" : "var(--color-ink-2)" }}>{s.kind}</Micro>
                    <span style={{ fontSize: 11.5, color: "var(--color-ink-2)" }}>{ASSET_LABEL[s.asset]} · frozen at {gbp(s.frozenPrice)}</span>
                    <Money gbp={s.gbp} size={12} />
                  </div>
                ))}
              </Panel>
            )}
          </section>

          {(deps.length > 0 || blocks.length > 0) && (
            <section style={{ display: "grid", gap: 8 }}>
              <H level={3} sub="Dependency order inside the venture. The wall reads these rows.">Sequence</H>
              <Panel pad={false}>
                <BrickHead />
                {deps.map((d) => <BrickRow key={d.code} b={d} dense />)}
                {blocks.map((d) => <BrickRow key={d.code} b={d} dense />)}
              </Panel>
              <Micro style={{ color: "var(--color-ink-4)" }}>
                {deps.length > 0 && `${b.code} depends on ${deps.map((d) => d.code).join(", ")}. `}
                {blocks.length > 0 && `${blocks.map((d) => d.code).join(", ")} ${blocks.length === 1 ? "depends" : "depend"} on ${b.code}.`}
              </Micro>
            </section>
          )}
        </div>

        {/* flank */}
        <aside style={{ display: "grid", gap: 12, alignContent: "start", position: "sticky", top: "calc(var(--topbar) + 20px)" }} className="brick-flank">
          <Panel pad={false}>
            <PanelHead title="Parties" />
            <div style={{ padding: 12, display: "grid", gap: 12 }}>
              <Party label="Issuer" handle={b.issuer} standing />
              {b.holder ? <Party label="Holder" handle={b.holder} standing /> : (
                <div style={{ display: "grid", gap: 3 }}><Micro>Holder</Micro><Micro style={{ color: "var(--color-ink-3)" }}>Nobody has taken this</Micro></div>
              )}
              {b.splitWith && <Party label="Split with" handle={b.splitWith} standing />}
              {b.verifier ? <Party label="Verifier" handle={b.verifier} standing /> : (
                <div style={{ display: "grid", gap: 3 }}>
                  <Micro>Verifier</Micro>
                  <Micro style={{ color: "var(--color-ink-3)" }}>Not yet named. It may not be the holder.</Micro>
                </div>
              )}
            </div>
          </Panel>

          <Panel pad={false}>
            <PanelHead title="The committed future" />
            <div style={{ padding: 12 }}>
              <Committed brick={{ code: b.code, deadline: b.deadline, state: b.state, holder: b.holder, issuer: b.issuer, transferable: b.transferable }} viewer={ME} />
            </div>
          </Panel>

          {(mine || issuedByMe) && (
            <Panel pad={false}>
              <PanelHead title={mine ? "Your exits" : "Your side"} />
              <div style={{ padding: 12, display: "grid", gap: 7 }}>
                {mine ? (
                  <>
                    <Btn full>Hand it back</Btn>
                    <Btn full disabled={!b.transferable} title={b.transferable ? "An offer the named recipient must accept" : "The issuer did not mark this transferable at issuance"}>Hand it on</Btn>
                    <Btn full tone="solid">Declare it done</Btn>
                    <Micro style={{ color: "var(--color-ink-4)" }}>
                      Declaring it done writes a delivery row. It releases nothing — a third party who is not you confirms it.
                    </Micro>
                  </>
                ) : (
                  <>
                    <Micro style={{ color: "var(--color-ink-3)" }}>
                      {b.holder ? `${MEMBER_BY_HANDLE[b.holder]?.name} holds this.` : "Nobody has taken this."}
                    </Micro>
                    <Btn full>Name a verifier</Btn>
                    <Btn full>Re-scope outward</Btn>
                  </>
                )}
              </div>
            </Panel>
          )}

          <Panel pad={false}>
            <PanelHead title="Read" />
            <div style={{ display: "grid" }}>
              {venture && <FlankLink href={`/venture/${venture.id}`} label="Venture" value={venture.name} />}
              {society && <FlankLink href={`/society/${society.id}`} label="Society" value={society.name} />}
              {thread && <FlankLink href={`/inbox?t=${thread.id}`} label="Thread" value={thread.title} />}
              {contract && <FlankLink href={`/clerk?c=${contract.id}`} label="Contract" value={`Version ${contract.version}`} />}
              {calls.length > 0 && <FlankLink href="/workroom" label="Calls" value={`${calls.length} against this brick`} />}
              <FlankLink href={`/consensus?d=${b.domain}`} label="Price reference" value={DOMAIN_BY_ID[b.domain].name} />
            </div>
          </Panel>

          <Panel pad={false}>
            <PanelHead title="Attention" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
              <div style={{ padding: "10px 12px", borderRight: "1px solid var(--color-rule-2)" }}>
                <Fig value={b.opens} size={17} weight={560} /><Micro>opens</Micro>
              </div>
              <div style={{ padding: "10px 12px" }}>
                <Fig value={b.watchers} size={17} weight={560} /><Micro>watching</Micro>
              </div>
            </div>
            <div style={{ padding: "0 12px 10px" }}>
              <Micro style={{ color: "var(--color-ink-4)" }}>An open is a row, not an impression.</Micro>
            </div>
          </Panel>

          {comps.length > 0 && (
            <Panel pad={false}>
              <PanelHead title="Settled comparables" sub={b.typeCode} />
              {comps.slice(0, 5).map((c) => (
                <Link key={c.brick} href={`/brick/${c.brick}`}>
                  <div className="row-hover" style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "7px 12px", borderBottom: "1px solid var(--color-rule-2)" }}>
                    <Fig value={c.brick} size={11} dim />
                    <Money gbp={c.gbp} size={11.5} />
                  </div>
                </Link>
              ))}
            </Panel>
          )}
        </aside>
      </div>
      <style>{`
        @media (max-width: 1080px) { .brick-detail { grid-template-columns: minmax(0,1fr) !important; } .brick-flank { position: static !important; } }
        @media (max-width: 620px) { .tl-row { grid-template-columns: 76px minmax(0,1fr) !important; } .tl-row > :nth-child(2) { display: none; } }
      `}</style>
    </Shell>
  );
}

function Party({ label, handle, standing }: { label: string; handle: string; standing?: boolean }) {
  const s = standingOf(handle);
  return (
    <div style={{ display: "grid", gap: 4, minWidth: 0 }}>
      <Micro>{label}</Micro>
      <MemberName handle={handle} size={13} squareSize={17} />
      {standing && <StandingInline s={s} />}
    </div>
  );
}

function FlankLink({ href, label, value }: { href: string; label: string; value: string }) {
  return (
    <Link href={href} className="row-hover">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "8px 12px", borderBottom: "1px solid var(--color-rule-2)", alignItems: "center" }}>
        <Micro>{label}</Micro>
        <span style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</span>
      </div>
    </Link>
  );
}
