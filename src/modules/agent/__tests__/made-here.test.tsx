// Pieces made in a conversation stay one press away beside the chat, and the Studio opens one there when asked (owner 2026-12-05).
import { describe, it, expect, vi, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import type { Part } from "@/core/agent/turns";
import type { WorkLive } from "@/modules/studio/ai-queries";
import { runTurn, systemFor, SHOW_LINE } from "../loop";
import { specs } from "../catalogue";
import { say } from "../acts/say";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const live = vi.hoisted(() => ({ w: null as WorkLive | null }));
vi.mock("../ui/useWorkLive", () => ({ useWorkLive: () => ({ w: live.w, gone: false, now: Date.now() }), Progress: () => <div role="progressbar" />, OPEN_WORK: "pantara:open-work" }));
vi.mock("@/app/_actions/studio-ai", () => ({ workLiveAction: async () => null }));
import { MadeHere, PieceCard, piecesOf, newestOfEach } from "../ui/MadeHere";

afterEach(() => { setEngineForTests(null); live.w = null; });

const base: WorkLive = { id: "w1", root: "w1", planId: "p", seq: 1, ask: null, title: "Crumb & Co logo", state: "done", form: "visual", href: "/studio/p/ai/w1", project: null, preview: null, download: "/d", excerpt: null, svg: "<svg xmlns=\"http://www.w3.org/2000/svg\"/>", concepts: [], error: null, startedAt: new Date().toISOString(), typical: null, versions: [], file: null, draft: null };
const turn = (parts: Part[]) => ({ parts });

describe("the Made here switcher", () => {
  // @spec owner 2026-12-05: pieces reachable beside the chat
  it("lists this conversation's pieces only, each once, newest last, and one row per piece however many versions", () => {
    const here = [turn([{ type: "text", text: "Here it is" }, { type: "work", workId: "a" }]), turn([{ type: "work", workId: "b" }]), turn([{ type: "work", workId: "a", open: true }])];
    expect(piecesOf(here)).toEqual(["b", "a"]);
    expect(piecesOf([])).toEqual([]);
    const v1 = { ...base, id: "v1" }, v2 = { ...base, id: "v2" }, site = { ...base, id: "s", root: "s", title: "Crumb & Co website", form: "site" as const };
    expect(newestOfEach([v1, site, v2]).map((w) => w.id)).toEqual(["s", "v2"]);
    expect(newestOfEach([v1, { ...site, title: v1.title }]).map((w) => w.id)).toEqual(["v1", "s"]); // two pieces of one name stay two rows (review 2026-12-05)
  });
  // @spec owner 2026-12-05: pieces reachable beside the chat
  it("is a labelled menu button, closed until pressed, with nothing drawn when nothing was made", () => {
    const h = renderToStaticMarkup(<MadeHere ws={[base, { ...base, id: "w2", title: "Crumb & Co website", form: "site" }]} extra={[{ key: "g", name: "Pitch deck", kind: "Google Doc", icon: "doc", onPick: () => {} }]} />);
    expect(h).toContain('aria-haspopup="menu"');
    expect(h).toContain('aria-expanded="false"');
    expect(h).toContain('aria-label="Made here: 3 pieces"');
    expect(h).toContain("Made here · 3");
    expect(h).not.toContain('role="menu"');
    expect(renderToStaticMarkup(<MadeHere ws={[]} />)).toBe("");
  });
});

describe("a made brick's piece card", () => {
  const work = (state: "running" | "done" | "failed") => ({ id: "w1", state, href: "/studio/p/ai/w1" });
  // @spec owner 2026-12-05: pieces reachable beside the chat
  it("shows the piece itself with View here and Full page once made", () => {
    live.w = base;
    const h = renderToStaticMarkup(<PieceCard work={work("done")} title="Crumb & Co logo" />);
    expect(h).toContain("View here");
    expect(h).toContain("Full page");
    expect(h).toContain('href="/studio/p/ai/w1"');
    expect(h).toContain("data:image/svg+xml");
    expect(h).not.toContain("Ready: open the deliverable");
  });
  // @spec owner 2026-12-05: pieces reachable beside the chat
  it("says Being made with its progress while it runs, and offers no View here", () => {
    live.w = { ...base, state: "running", svg: null };
    const h = renderToStaticMarkup(<PieceCard work={work("running")} title="Crumb & Co logo" />);
    expect(h).toContain("Being made");
    expect(h).toContain('role="progressbar"');
    expect(h).not.toContain("View here");
  });
});

const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });

describe("the Studio opening a piece beside the chat", () => {
  // @spec owner 2026-12-05: pieces reachable beside the chat
  it("opens a piece this conversation made, refuses one from elsewhere, and is told never to say it cannot", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id);
    const actor = await actorFor(p.id, co.id, "owner");
    const plan = async () => { const id = uuidv7(); await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "A logo", state: "draft", rows: JSON.stringify([]) }).execute(); return id; };
    const work = async (planId: string, title: string) => { const id = uuidv7(); await db().insertInto("studio_ai_works").values({ id, company_id: co.id, person_id: p.id, plan_id: planId, seq: 1, kind: "visual", title, body: "", state: "done", credits: 3, finished_at: new Date() }).execute(); return id; };
    const mine = await plan(), other = await plan();
    const logo = await work(mine, "Crumb & Co logo"), away = await work(other, "Another logo");
    const said = "show me the logo";
    const got: string[] = [];
    setEngineForTests(model(async (req) => { got.push(await req.call("show_piece", { workId: away }), await req.call("show_piece", { workId: logo })); return "It is open beside the chat."; }));
    const s = shows(await say({ threadId: null, message: said }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
    await db().updateTable("assistant_threads").set({ plan_ids: [mine] }).where("id", "=", s.threadId).execute();
    const r = await runTurn({ actor, threadId: s.threadId, message: said, history: s.history, planIds: [mine], emit: () => {} });
    expect(got[0]).toMatch(/Not opened/);
    expect(got[1]).toMatch(/Opened beside the conversation/);
    expect(r.parts.filter((x) => x.type === "work")).toEqual([{ type: "work", workId: logo, open: true }]);
    expect(systemFor(actor, [mine])).toContain(SHOW_LINE);
    expect(SHOW_LINE).toMatch(/Never say you cannot open the side panel/);
    expect(specs(true).map((x) => x.name)).toContain("show_piece");
  });
});
