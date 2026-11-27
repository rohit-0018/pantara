// My Work's page draws the map from every state while the board below is narrowed to one (client call 2026-11-26, 31:19), and the plan
// cap rides in the control row, not as a card of its own at the foot.
import { describe, it, expect, vi } from "vitest";
import { createElement, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, redirect: (to: string) => { throw new Error(`redirect ${to}`); }, usePathname: () => "/work", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import Work from "@/app/(member)/work/page";
import { WorkMap } from "../ui/work/Map";
import { Chips } from "../ui/work/Chips";
import { post } from "../acts/post";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

type El = { type: unknown; props: Record<string, unknown> & { children?: ReactNode } };
const walk = (n: ReactNode, out: El[] = []): El[] => {
  if (Array.isArray(n)) n.forEach((c) => walk(c, out));
  else if (isValidElement(n)) { out.push(n as El); walk((n.props as El["props"]).children, out); }
  return out;
};
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("My Work's map reads every state under the page's other filters", () => {
  it("narrowed to one state below, the map above still lays out every state the side holds", async () => {
    // @spec §The work list · 1, 3, U1
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(), holder = await company();
    const make = async (title: string) => shows(await post({ title, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 20 * 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    const taken = await make("Taken by the holder"); shows(await acceptNow({ jobId: taken.jobId }, { actor: holder.actor }));
    await make("Still open on the market");
    as.actor = poster.actor;
    const els = walk(await Work({ searchParams: Promise.resolve({ side: "issued", state: "open" }) }));
    const map = els.find((e) => e.type === WorkMap)!;
    expect(map).toBeTruthy();
    const titles = (map.props.rows as { title: string }[]).map((r) => r.title);
    expect(titles).toEqual(expect.arrayContaining(["Taken by the holder", "Still open on the market"])); // not narrowed to open
    expect(map.props.side).toBe("issued");
    expect((map.props.sp as { state?: string }).state).toBe("open"); // the lane in use is the page's own state filter
    const html = renderToStaticMarkup(createElement(WorkMap, map.props as Parameters<typeof WorkMap>[0]));
    expect(html).toContain('aria-label="To start, 1 job"'); // real rows, drawn: the open one waits to start, the taken one is in progress
    expect(html).toContain('aria-label="In progress, 1 job"');
    expect(html).toMatch(/data-lane="start" data-on="true"/);
    expect(els.some((e) => e.type === Chips)).toBe(true);
    expect(els.some((e) => typeof e.type === "function" && (e.type as { name?: string }).name === "Closing")).toBe(false); // the cap is no card of its own
  });
});
