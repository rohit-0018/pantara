import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/studio", () => ({ setByAction: async () => ({ ok: true }), postPlanAction: async () => ({ ok: true }) }));
vi.mock("@/app/_actions/projects", () => ({ editPlanBrickAction: async () => ({ ok: true }), removeJobAction: async () => ({ ok: true }), setDependencyAction: async () => ({ ok: true }), removeDependencyAction: async () => ({ ok: true }) }));

import { AiBrickRow, BrickRow } from "../ui/JobRows";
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
