// The job shows which route it took and its 48-hour wait (Checklist 50, 51), the licence its field needs, and asks its owner about a
// supplier they already use (Checklist 55).
import { describe, it, expect, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }), usePathname: () => "/jobs/J-PRAAAAA" }));
vi.mock("@/app/_actions/jobs", () => ({ rerouteAction: async () => null, takeForTeamAction: async () => null, teamDoneAction: async () => null, inviteSupplierAction: async () => null }));
import { renderToStaticMarkup } from "react-dom/server";
import { RoutePanel, LicenceGate } from "../ui/job/RoutePanel";
import type { JobRouteView } from "../route-queries";

const view = (over: Partial<JobRouteView> = {}): JobRouteView => ({
  id: "j", company_id: "poster", state: "open", field_id: "LE", route: "known", route_next: ["market"], route_until: new Date(Date.now() + 47 * 3600_000), route_moves_on: true,
  route_waiting_at: null, route_held: false, team_person_id: null, team_taken_at: null, society_id: null, field_name: "Legal", requires_licence_kind: "sra", team_person_name: null,
  owner: true, offered: [{ name: "Halide Law", handle: "halide", state: "sent" }], suppliers: [], team: [], ...over,
});
const when = () => "Thu 14:00";
const ok = { ok: true as const };

describe("the job's route on its page", () => {
  it("the owner reads the step, the wait, who it is offered to, the licence, and may change it or invite a supplier", () => {
    // @spec Checklist 50, 51, 55
    const html = renderToStaticMarkup(<RoutePanel r={view()} gate={ok} personId="p" when={when} />);
    expect(html).toContain("People you know until Thu 14:00. If nobody takes it, it goes to the Market by itself.");
    expect(html).toContain("Offered now to Halide Law.");
    expect(html).toContain("needs a checked SRA licence");
    expect(html).toContain("Change where it is offered");
    expect(html).toContain("Already have a lawyer or designer you use? Invite them to do it here.");
  });
  it("waited out, the owner is asked to decide; a company it is offered to reads only its own part", () => {
    expect(renderToStaticMarkup(<RoutePanel r={view({ route_until: null, route_waiting_at: new Date() })} gate={ok} personId="p" when={when} />)).toContain("Decide where it goes now");
    const theirs = renderToStaticMarkup(<RoutePanel r={view({ owner: false, offered: [] })} gate={ok} personId="q" when={when} />);
    expect(theirs).toContain("offered to you privately");
    expect(theirs).not.toContain("Change where it is offered");
    expect(theirs).not.toContain("Invite them");
  });
  it("team work: the teammate who works in the field takes it; done, it says no fee and no score", () => {
    // @spec Checklist 49 · 4
    const team = view({ route: "team", route_next: ["known", "market"], requires_licence_kind: null, team: [{ personId: "t", name: "Ana" }] });
    expect(renderToStaticMarkup(<RoutePanel r={team} gate={ok} personId="t" when={when} />)).toContain("I&#x27;ll do it for the team");
    expect(renderToStaticMarkup(<RoutePanel r={{ ...team, team_person_id: "t" }} gate={ok} personId="t" when={when} />)).toContain("Mark it done");
    expect(renderToStaticMarkup(<RoutePanel r={{ ...team, state: "confirmed", team_person_id: "t", team_person_name: "Ana" }} gate={ok} personId="p" when={when} />)).toContain("Done by Ana. Team work has no Pantara fee");
  });
  it("every reader of a licensed field's job is told who can take it", () => {
    expect(renderToStaticMarkup(<LicenceGate kind="sra" />)).toContain("only they can take it");
    expect(renderToStaticMarkup(<LicenceGate kind={null} />)).toBe("");
  });
});
