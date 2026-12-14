import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/studio", () => ({ setByAction: async () => ({ ok: true }), postPlanAction: async () => ({ ok: true }) }));
vi.mock("@/app/_actions/projects", () => ({ editPlanBrickAction: async () => ({ ok: true }), removeJobAction: async () => ({ ok: true }), setDependencyAction: async () => ({ ok: true }), removeDependencyAction: async () => ({ ok: true }) }));

import { AiBrickRow, BrickRow, readyToPost } from "../ui/JobRows";
import { BrickControls } from "../ui/Workspace";
import { doneSeqsOf } from "../ui/map-model";
import type { Brick } from "../workspace-queries";
import type { ProjectView } from "../project-queries";

const brick = (seq: number, title: string, ai?: Partial<NonNullable<Brick["ai"]>>) => ({
  planId: "plan-1", seq, title, price: "250000", currency: "GBP", after: [], criteria: [], weeks: 2, weeksFrom: "default", priceFrom: "estimate", priceSource: null,
  suggested: null, capital: null, postedJobId: null, hue: { solid: "#000", room: "#eee", deep: "#111" }, fieldId: "DS", fieldName: "Design", scope: null, jobState: null, jobCode: null,
  ...(ai && { ai: { can: true, mode: "full", what: "a logo", by: "market", aiHours: 2, marketWeeks: 4, work: null, ...ai } }),
}) as unknown as Brick;
const p = { id: "p1", code: "P-X", company_name: "Harbor Mint Labs", company_handle: "harbor-mint", company_id: "c1" } as unknown as ProjectView;
const tz = { zone: "Europe/London", locale: "en-GB" } as never;

const market = (b: Brick, canEdit = true, planId = "plan-1") => <BrickRow key={`${planId}-${b.seq}`} b={b} planId={planId} at="t" of={3} canEdit={canEdit} ready={false} doneSeqs={new Set()} poster={p} tz={tz} />;

describe("a project's jobs list shows what Pantara AI can do apart from the market (7 Nov call, 06:13 and 06:49)", () => {
  it("offers the switch on a row Pantara AI can make, never on one it cannot, and on a Pantara row not yet started", () => {
    const html = renderToStaticMarkup(<><AiBrickRow b={brick(3, "Shop signage", { by: "ai" })} planId="plan-1" />{market(brick(1, "Cafe name and logo", {}))}{market(brick(2, "Lease the unit"))}</>);
    expect(html.match(/Pantara AI can do this/g)).toHaveLength(2);
    expect(html).toContain("Who does it");
    const lease = html.slice(html.indexOf("Lease the unit"));
    expect(lease.slice(0, lease.indexOf("</li>"))).not.toContain("Pantara AI can do this");
    expect(html).toMatch(/<button(?![^>]*disabled="")[^>]*aria-pressed="false"/); // an editor can press it
  });
  it("offers no switch on a Pantara row already started, and gives each switch its own label on a page of several plans", () => {
    const started = brick(1, "Shop signage", { by: "ai", work: { state: "running", href: "/studio/p/ai/w" } } as never);
    const html = renderToStaticMarkup(<><AiBrickRow b={started} planId="plan-1" />{market({ ...brick(1, "Logo", {}), planId: "plan-2" } as Brick, true, "plan-2")}{market({ ...brick(2, "Menu", {}), planId: "plan-2" } as Brick, true, "plan-2")}</>);
    expect(html.match(/Who does it/g)).toHaveLength(2);
    const ids = [...html.matchAll(/aria-labelledby="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("only says who does it, with no switch to press, for a member who cannot edit", () => {
    const html = renderToStaticMarkup(market(brick(1, "Cafe name and logo", {}), false));
    expect(html).toContain("Pantara AI can do this");
    expect(html).toMatch(/<button[^>]*aria-pressed="true"[^>]*disabled=""/);
  });
});

describe("the owner's own jobs and locked rows in the lists (QA 2026-12-14 A review)", () => {
  // @spec design/19 "You" jobs never post · client checklist 2026-12-14 locked rows
  const yours = (done: boolean) => ({ ...brick(1, "Open a business bank account"), price: null, yours: { done, ready: [], links: [] } }) as Brick;
  const locked = { ...brick(2, "Shop signage", {}), price: null, locked: true } as Brick;
  const w = { planId: "plan-1", at: "t", done: [], market: [yours(false), locked] } as never;
  it("asks no price of them, says Yours or Locked, and offers no Pantara AI switch", () => {
    const html = renderToStaticMarkup(<>{market(yours(false))}{market(locked)}<BrickControls b={yours(false)} w={w} canEdit /><BrickControls b={locked} w={w} canEdit /></>);
    expect(html).not.toContain("Set a price to post it.");
    expect(html).toContain(">Yours<"); expect(html).toContain(">Locked<");
    expect(html).not.toContain("Pantara AI can do this");
  });
  it("prints no price on the owner's own job, as the map shows none (QA 2026-12-14 A round 2)", () => {
    const html = renderToStaticMarkup(market({ ...yours(true), price: "15000" } as Brick));
    expect(html).not.toContain("£150");
    expect(html).toContain(">Done<");
  });
  it("lets a row that waits on the owner's job post once that job is marked done", () => {
    const after = { ...brick(3, "Bookkeeping set-up"), after: [{ seq: 1, title: "Open a business bank account" }] } as Brick;
    expect(readyToPost(after, doneSeqsOf([yours(false), after]))).toBe(false);
    expect(readyToPost(after, doneSeqsOf([yours(true), after]))).toBe(true);
  });
});
