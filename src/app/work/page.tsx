import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Room, Shelf } from "@/components/Room";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, StateMark, DomainMark, Money, Fig } from "@/components/prim";
import { BrickCard, Consideration } from "@/components/brick";
import { SpringNum, Deplete, StackBar, Reveal, Stagger, StaggerItem, Columns } from "@/components/draw";
import { Committed } from "@/components/Authored";
import { BRICKS, ME, MEMBER_BY_HANDLE } from "@/lib/seed";
import { NOW, DAY, DOMAIN_BY_ID } from "@/lib/taxonomy";
import { SURFACE_HUE, STATE_HUE, DOMAIN_HUE, STATE_MEANS } from "@/lib/palette";
import { date, dateLong, totalGbp, until } from "@/lib/fmt";
import type { Brick } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

type BandId = "overdue" | "week" | "later";
const BANDS: { id: BandId; label: string; test: (b: Brick) => boolean; gloss: string; hue: string }[] = [
  { id: "overdue", label: "Overdue", test: (b) => b.deadline < NOW, gloss: "The deadline has passed. Each of these is writing a consequence now, not later.", hue: "var(--color-disputed)" },
  { id: "week", label: "This week", test: (b) => b.deadline >= NOW && b.deadline < NOW + 7 * DAY, gloss: "Inside seven days.", hue: "var(--color-delivered)" },
  { id: "later", label: "Later", test: (b) => b.deadline >= NOW + 7 * DAY, gloss: "Beyond seven days.", hue: "var(--color-open)" },
];

function custody(b: Brick, viewer: string): { hand: string; why: string } | null {
  if (b.state === "delivered") return b.verifier
    ? { hand: b.verifier, why: "They confirm it against the criteria. You cannot confirm your own work." }
    : { hand: b.issuer, why: "No verifier is named yet, so it sits with the issuer." };
  if (b.state === "verified") return { hand: b.issuer, why: "Confirmed. The held money is the issuer's to release." };
  if (b.state === "disputed") return { hand: "—", why: "A person decides. No automatic check may conclude this." };
  if (b.state === "returned") return { hand: b.issuer, why: "It went back to them." };
  if (b.holder && b.holder !== viewer) return { hand: b.holder, why: "You passed it on and they accepted." };
  return null;
}

export default async function MyWork({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const side = (one(sp, "side") ?? "held") as "held" | "issued";
  const band = one(sp, "band") as BandId | undefined;
  const hue = SURFACE_HUE.work;

  const held = BRICKS.filter((b) => b.holder === ME && !["settled", "returned", "expired"].includes(b.state));
  const issued = BRICKS.filter((b) => b.issuer === ME && b.state !== "settled");
  const all = (side === "held" ? held : issued).sort((a, z) => a.deadline - z.deadline);
  const rows = band ? all.filter(BANDS.find((x) => x.id === band)!.test) : all;
  const nearest = all.find((b) => b.state === "held") ?? all[0];
  const counts = Object.fromEntries(BANDS.map((x) => [x.id, all.filter(x.test).length])) as Record<BandId, number>;

  const qs = (p: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const cur = { side: side === "held" ? undefined : side, band, ...p };
    for (const [k, v] of Object.entries(cur)) if (v) q.set(k, v);
    const s = q.toString(); return s ? `/work?${s}` : "/work";
  };

  const owed = held.filter((b) => ["delivered", "verified"].includes(b.state)).reduce((t, b) => t + totalGbp(b.consideration), 0);
  const atRisk = held.filter((b) => b.deadline < NOW).reduce((t, b) => t + totalGbp(b.consideration), 0);

  return (
    <Shell title="My Work" sub={`${all.length} open`} hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 26 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 30, flexWrap: "wrap", alignItems: "flex-start" }}>
              <div style={{ display: "grid", gap: 12, maxWidth: 560 }}>
                <h1 className="display" style={{ fontSize: "clamp(30px, 4.6vw, 56px)" }}>
                  Which one bites first
                </h1>
                <p style={{ fontSize: 15.5, color: "var(--room-ink-2)", lineHeight: 1.45 }}>
                  Everything you took on, ordered by deadline. Each row carries the date it goes back
                  to the market if you do nothing — and grouping by field or by price is refused, because
                  neither answers that.
                </p>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, auto)", gap: 26 }}>
                <Big v={counts.overdue} l="overdue" hue="var(--color-disputed)" />
                <Big v={owed} l="delivered, not yet paid" prefix="£" compact hue={hue.solid} />
                <Big v={atRisk} l="at risk if you do nothing" prefix="£" compact hue="var(--color-disputed)" />
              </div>
            </div>

            {nearest && (
              <Link href={`/brick/${nearest.code}`}>
                <div className="hoverable" style={{ background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: 22, display: "grid", gap: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ display: "inline-flex", gap: 12, alignItems: "center", minWidth: 0 }}>
                      <DomainMark id={nearest.domain} size={34} />
                      <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: hue.solid }}>NEXT UP</span>
                        <span style={{ fontSize: 19, fontWeight: 700, letterSpacing: "-0.024em" }}>{nearest.title}</span>
                      </span>
                    </span>
                    <StateMark state={nearest.state} showMeaning />
                  </div>
                  <NearestClock b={nearest} />
                </div>
              </Link>
            )}
          </div>
        </Room>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {BANDS.map((x) => (
              <Chip key={x.id} href={qs({ band: band === x.id ? undefined : x.id })} active={band === x.id} count={counts[x.id]}
                hue={{ solid: x.hue, room: "var(--color-sunk)", deep: "var(--color-ink-2)" }}>{x.label}</Chip>
            ))}
          </div>
          {issued.length > 0 && (
            <div style={{ display: "flex", gap: 8 }}>
              <Chip href={qs({ side: undefined, band: undefined })} active={side === "held"} count={held.length}>You are doing</Chip>
              <Chip href={qs({ side: "issued", band: undefined })} active={side === "issued"} count={issued.length}>You are waiting on</Chip>
            </div>
          )}
        </div>

        {rows.length === 0 ? (
          <Panel><Empty title={side === "held" ? "You are not holding anything" : "You have not issued anything open"} hue={hue}>
            An empty hand is an empty hand. It is not a low score.
          </Empty></Panel>
        ) : (
          BANDS.map((bd) => {
            const group = rows.filter(bd.test);
            if (!group.length) return null;
            return (
              <section key={bd.id} style={{ display: "grid", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 99, background: bd.hue }} />
                    <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.026em" }}>{bd.label}</h2>
                    <SpringNum value={group.length} size={16} weight={700} tone="var(--color-ink-3)" />
                  </span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{bd.gloss}</span>
                </div>
                <Stagger style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }} gap={0.03}>
                  {group.map((b) => {
                    const c = custody(b, ME);
                    return (
                      <StaggerItem key={b.code} style={{ height: "100%" }}>
                        <div style={{ background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: 18, display: "grid", gap: 14, height: "100%", alignContent: "start", position: "relative", overflow: "hidden" }}>
                          <span aria-hidden style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: DOMAIN_HUE[b.domain].solid }} />
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, paddingLeft: 6 }}>
                            <DomainMark id={b.domain} size={26} />
                            <StateMark state={b.state} size="sm" />
                          </div>
                          <Link href={`/brick/${b.code}`} style={{ paddingLeft: 6 }}>
                            <span style={{ fontSize: 15.5, fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.3 }}>{b.title}</span>
                          </Link>
                          <div style={{ paddingLeft: 6 }}><Consideration parts={b.consideration} /></div>
                          <div style={{ paddingLeft: 6 }}><Committed brick={b} viewer={ME} /></div>
                          {c && (
                            <div style={{ display: "grid", gap: 5, padding: "11px 13px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)", marginLeft: 6 }}>
                              <Label>Next hand</Label>
                              {c.hand === "—"
                                ? <span style={{ fontSize: 13, fontWeight: 650 }}>A person</span>
                                : <MemberName handle={c.hand} size={13} squareSize={18} noLink />}
                              <span style={{ fontSize: 12, color: "var(--color-ink-3)", lineHeight: 1.4 }}>{c.why}</span>
                            </div>
                          )}
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingLeft: 6 }}>
                            {b.holder === ME ? (
                              <>
                                <Btn size="sm">Hand back</Btn>
                                <Btn size="sm" disabled={!b.transferable} title={b.transferable ? "An offer the recipient has to accept" : "Not marked transferable when it was issued"}>Hand on</Btn>
                                <Btn size="sm" tone="brand">Declare done</Btn>
                              </>
                            ) : b.state === "delivered" ? <Btn size="sm" tone="brand">Decide on delivery</Btn>
                            : <Btn size="sm" href={`/brick/${b.code}`}>Open it</Btn>}
                          </div>
                        </div>
                      </StaggerItem>
                    );
                  })}
                </Stagger>
              </section>
            );
          })
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>Why there is no grouping by field or price</Label>
              <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                A field grouping tells you what kind of work you hold. A price grouping tells you what it is
                worth. Only the deadline tells you what it costs to ignore, and that is the question this
                place exists to answer. Both groupings are refused.
              </span>
            </div>
          </Panel>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>A cap on how much a newcomer can hold</Label>
              <Refusal label="Not enforced, and the reason is structural">
                Nothing limits the open holds an unproven member may carry. The holds table has no per-member
                constraint and the claim verb counts nothing, so there is nothing for a limit to test against.
                Printing a cap that nothing enforces would be worse than saying this.
              </Refusal>
            </div>
          </Panel>
        </div>
      </div>
    </Shell>
  );
}

function Big({ v, l, prefix, compact, hue }: { v: number; l: string; prefix?: string; compact?: boolean; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} prefix={prefix} compact={compact} size={32} weight={800} display tone={hue} />
      <span style={{ fontSize: 12, color: "var(--room-ink-2)", maxWidth: "16ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}

function NearestClock({ b }: { b: Brick }) {
  const u = until(b.deadline);
  const totalDays = Math.max(1, Math.round((b.deadline - (b.claimedAt ?? b.postedAt)) / DAY));
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <Deplete elapsed={totalDays - u.days} total={totalDays} overdue={u.overdue} height={10} />
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "baseline" }}>
        <span style={{ display: "inline-flex", alignItems: "baseline", gap: 7 }}>
          <SpringNum value={Math.abs(u.days)} size={30} weight={800} display tone={u.overdue ? "var(--color-disputed)" : undefined} />
          <span style={{ fontSize: 14, color: "var(--color-ink-2)" }}>{u.overdue ? "days past the deadline" : "days left"}</span>
        </span>
        <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
          Back on the market {dateLong(b.deadline + 14 * DAY)} if nothing happens
        </span>
        <Money gbp={totalGbp(b.consideration)} size={20} />
      </div>
    </div>
  );
}
