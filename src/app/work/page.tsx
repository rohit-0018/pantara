import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Micro, Fig, Money, H, Panel, PanelHead, Chip, Btn, Refusal, Empty, MemberName, Seal, StateMark } from "@/components/prim";
import { Consideration, Deadline } from "@/components/brick";
import { Committed, VerifyStrike } from "@/components/Authored";
import { StandingInline } from "@/components/Standing";
import { BRICKS, ME, MEMBER_BY_HANDLE, VENTURES } from "@/lib/seed";
import { NOW, DAY, DOMAIN_BY_ID } from "@/lib/taxonomy";
import { date, dateLong, totalGbp, until } from "@/lib/fmt";
import { standingOf } from "@/lib/standing";
import type { Brick } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

type BandId = "overdue" | "week" | "later";
const BANDS: { id: BandId; label: string; test: (b: Brick) => boolean; gloss: string }[] = [
  { id: "overdue", label: "Overdue", test: (b) => b.deadline < NOW, gloss: "The deadline has passed. Every one of these is writing a consequence now, not later." },
  { id: "week", label: "This week", test: (b) => b.deadline >= NOW && b.deadline < NOW + 7 * DAY, gloss: "Inside seven days." },
  { id: "later", label: "Later", test: (b) => b.deadline >= NOW + 7 * DAY, gloss: "Beyond seven days. Ordered by which arrives first, not by price and not by domain." },
];

/* Custody made visible. Names the next hand and why it is not yours. */
function custody(b: Brick, viewer: string): { hand: string; why: string } | null {
  if (b.state === "delivered") {
    return b.verifier
      ? { hand: b.verifier, why: "Named verifier. They confirm against the criteria; you cannot confirm your own." }
      : { hand: b.issuer, why: "The issuer's acceptance. No verifier has been named yet, so it sits with them." };
  }
  if (b.state === "verified") return { hand: b.issuer, why: "Release. The work is confirmed; the held consideration is the issuer's to release." };
  if (b.state === "disputed") return { hand: "—", why: "A person. Release of held money is never decided automatically." };
  if (b.state === "returned") return { hand: b.issuer, why: "It went back. The issuer decides whether to re-scope it or let it expire." };
  if (b.holder && b.holder !== viewer) return { hand: b.holder, why: "You passed it on and they accepted. The delivery clock is theirs." };
  return null;
}

export default async function MyWork({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const side = (one(sp, "side") ?? "held") as "held" | "issued";
  const band = one(sp, "band") as BandId | undefined;

  const held = BRICKS.filter((b) => b.holder === ME && !["settled", "returned", "expired"].includes(b.state));
  const issued = BRICKS.filter((b) => b.issuer === ME && !["settled"].includes(b.state));
  const rowsAll = (side === "held" ? held : issued).sort((a, z) => a.deadline - z.deadline);
  const rows = band ? rowsAll.filter((b) => BANDS.find((x) => x.id === band)!.test(b)) : rowsAll;
  const nearest = rowsAll[0];

  const counts = Object.fromEntries(BANDS.map((x) => [x.id, rowsAll.filter(x.test).length])) as Record<BandId, number>;
  const qs = (p: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const cur = { side: side === "held" ? undefined : side, band, ...p };
    for (const [k, v] of Object.entries(cur)) if (v) q.set(k, v);
    const s = q.toString(); return s ? `/work?${s}` : "/work";
  };

  let lastBand: BandId | null = null;
  const s = standingOf(ME);

  return (
    <Shell title="My Work" sub={`${rowsAll.length} open ${side === "held" ? "holds" : "issues"}`}>
      <div style={{ display: "grid", gap: 18, maxWidth: 1080 }}>
        <H level={1} sub="Every job you have taken and owe to somebody outside your own company, ordered by which deadline arrives first. Each row carries the date it returns to the open market if nothing is done.">
          Which obligation bites first
        </H>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {BANDS.map((x) => (
              <Chip key={x.id} href={qs({ band: band === x.id ? undefined : x.id })} active={band === x.id} count={counts[x.id]}>
                {x.label}
              </Chip>
            ))}
          </div>
          {issued.length > 0 && (
            <div style={{ display: "flex", gap: 6 }}>
              <Chip href={qs({ side: undefined, band: undefined })} active={side === "held"} count={held.length}>Held by you</Chip>
              <Chip href={qs({ side: "issued", band: undefined })} active={side === "issued"} count={issued.length}>Issued by you</Chip>
            </div>
          )}
        </div>

        {/* The nearest row prints its consequence in full. */}
        {nearest && !band && side === "held" && (
          <Panel pad={false}>
            <PanelHead title="Nearest" sub={nearest.code} right={<Deadline ms={nearest.deadline} state={nearest.state} />} />
            <div style={{ padding: 14, display: "grid", gap: 10 }}>
              <Link href={`/brick/${nearest.code}`}>
                <span style={{ fontSize: 15, fontWeight: 520, letterSpacing: "-0.012em" }}>{nearest.title}</span>
              </Link>
              <Committed brick={nearest} viewer={ME} alwaysOpen />
              <Exits b={nearest} />
            </div>
          </Panel>
        )}

        {rows.length === 0 ? (
          <Empty title={side === "held" ? "You hold nothing open" : "You have issued nothing open"}>
            {side === "held"
              ? "An empty hand is not a low score. It is an empty hand."
              : "The issuer's half renders only for a member who has issued something. You have not, in this band."}
          </Empty>
        ) : (
          <Panel pad={false}>
            <div className="work-head" style={{
              display: "grid", gridTemplateColumns: "84px minmax(0,1fr) 100px 104px 150px 58px",
              gap: 14, padding: "0 12px", height: 28, alignItems: "center",
              background: "var(--color-recess)", borderBottom: "1px solid var(--color-rule)",
            }}>
              <Micro>Code</Micro><Micro>Work</Micro><Micro>State</Micro>
              <Micro>Consideration</Micro><Micro className="hide-md">Next hand</Micro>
              <Micro style={{ textAlign: "right" }}>Due</Micro>
            </div>
            {rows.map((b) => {
              const thisBand = BANDS.find((x) => x.test(b))!.id;
              const head = thisBand !== lastBand ? thisBand : null;
              lastBand = thisBand;
              const c = custody(b, ME);
              return (
                <div key={b.code}>
                  {head && (
                    <div style={{ padding: "9px 12px 6px", background: "var(--color-canvas)", borderBottom: "1px solid var(--color-rule-2)", display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
                      <Micro style={{ color: "var(--color-ink)" }}>{BANDS.find((x) => x.id === head)!.label}</Micro>
                      <span style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{BANDS.find((x) => x.id === head)!.gloss}</span>
                    </div>
                  )}
                  <div className="work-head row-hover" style={{
                    display: "grid", gridTemplateColumns: "84px minmax(0,1fr) 100px 104px 150px 58px",
                    gap: 14, padding: "7px 12px", alignItems: "start",
                    borderBottom: "1px solid var(--color-rule-2)",
                    borderLeft: thisBand === "overdue" ? "2px solid var(--color-ink)" : "2px solid transparent",
                  }}>
                    <Link href={`/brick/${b.code}`}><Fig value={b.code} size={11.5} /></Link>
                    <span style={{ display: "grid", gap: 5, minWidth: 0 }}>
                      <Link href={`/brick/${b.code}`}>
                        <span style={{ fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>{b.title}</span>
                      </Link>
                      <Committed brick={b} viewer={ME} />
                      <Exits b={b} small />
                    </span>
                    <StateMark state={b.state} />
                    <Consideration parts={b.consideration} />
                    <span className="hide-md" style={{ display: "grid", gap: 2, minWidth: 0 }}>
                      {c ? (
                        <>
                          {c.hand === "—" ? <Micro style={{ color: "var(--color-ink)" }}>A person</Micro> : <MemberName handle={c.hand} size={11.5} squareSize={13} noLink />}
                          <span style={{ fontSize: 10.5, color: "var(--color-ink-3)", lineHeight: 1.35 }}>{c.why}</span>
                        </>
                      ) : (
                        <>
                          <Micro style={{ color: "var(--color-ink-2)" }}>Yours</Micro>
                          <span style={{ fontSize: 10.5, color: "var(--color-ink-3)" }}>Nothing is waiting on anybody else.</span>
                        </>
                      )}
                    </span>
                    <span style={{ textAlign: "right" }}><Deadline ms={b.deadline} state={b.state} /></span>
                  </div>
                </div>
              );
            })}
          </Panel>
        )}

        <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
          <Panel>
            <div style={{ display: "grid", gap: 8 }}>
              <Micro>Why this is not grouped by domain or by price</Micro>
              <span style={{ fontSize: 12.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                Because neither answers the question this surface exists to answer. A domain grouping tells you what kind
                of work you hold; a price grouping tells you what it is worth. Only the deadline tells you what it costs
                to ignore. Both groupings are refused.
              </span>
            </div>
          </Panel>
          <Panel>
            <div style={{ display: "grid", gap: 8 }}>
              <Micro>Capacity limits for newcomers</Micro>
              <Refusal label="Absent — and the reason is structural">
                A cap on the open holds an unproven member may carry is not enforced. The holds table carries no per-member
                constraint and the claim verb counts nothing, so there is nothing for a limit to test against. Stating a cap
                here that nothing enforces would be worse than saying this.
              </Refusal>
            </div>
          </Panel>
        </div>
      </div>
      <style>{`@media (max-width: 900px) { .work-head { grid-template-columns: 76px minmax(0,1fr) 92px 56px !important; } .work-head > :nth-child(4) { display: none; } }`}</style>
    </Shell>
  );
}

function Exits({ b, small }: { b: Brick; small?: boolean }) {
  const canVerify = b.state === "delivered" && b.holder !== ME && b.issuer !== ME;
  if (b.holder !== ME) {
    return (
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        {b.state === "open" && <Micro style={{ color: "var(--color-ink-3)" }}>Nobody has taken this brick.</Micro>}
        {b.state === "held" && b.holder && (
          <Micro style={{ color: "var(--color-ink-3)" }}>
            {MEMBER_BY_HANDLE[b.holder]?.name} holds it. It returns to the Market on {dateLong(b.deadline + 14 * DAY)} if you do nothing.
          </Micro>
        )}
        {b.state === "delivered" && <Btn size="sm">Decide on delivery</Btn>}
      </div>
    );
  }
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      <Btn size="sm">Hand back</Btn>
      <Btn size="sm" disabled={!b.transferable} title={b.transferable ? "An offer the named recipient must accept" : "Not marked transferable at issuance"}>Hand on</Btn>
      <Btn size="sm" tone={small ? "ghost" : "solid"}>Declare done</Btn>
    </div>
  );
}
