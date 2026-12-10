// @spec call 2026-12-07 · a different business asked for in a project's chat is offered as its own project, with the member's own words
import { describe, it, expect, afterEach, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { runTurn, memberAsk } from "../loop";
import { specs, callTool } from "../catalogue";
import { say } from "../acts/say";
import { create as createProject } from "@/modules/projects/acts/project";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
import { NewProjectPill, newProjectHref } from "../ui/TurnParts";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return actorFor(p.id, co.id, "owner");
}
const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });
afterEach(() => setEngineForTests(null));

describe("offer_new_project", () => {
  it("is offered only in a project's conversation and refused outside one", async () => {
    const names = (s: boolean | "job") => specs(s).map((t) => t.name);
    expect(names(true)).toContain("offer_new_project");
    expect(names(false)).not.toContain("offer_new_project");
    expect(names("job")).not.toContain("offer_new_project");
    const actor = await company();
    const c = await callTool("offer_new_project", { ask: "a bakery" }, { actor, threadId: crypto.randomUUID(), memberSaid: ["a bakery"] });
    expect(c.kind).toBe("refused");
  });

  it("draws the button with the member's words, never the model's, and no chips beside it", async () => {
    const actor = await company();
    const pr = shows(await createProject({ title: "Wallet launch", jobIds: [] }, { actor })) as { id: string; code: string };
    const message = "Also I want to open a bakery in Leeds & sell sourdough #1";
    const s = shows(await say({ threadId: null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
    const run = async (ask: string) => {
      setEngineForTests(model(async (req) => { await req.call("offer_new_project", { ask }); return "That belongs in its own project."; }));
      return runTurn({ actor, threadId: s.threadId, message, history: [], planIds: [], project: { id: pr.id, code: pr.code, title: "Wallet launch" }, emit: () => {} });
    };
    const quoted = await run("open a bakery in Leeds");
    expect(quoted.parts.find((p) => p.type === "elsewhere")).toEqual({ type: "elsewhere", ask: "open a bakery in Leeds" });
    expect(quoted.parts.some((p) => p.type === "chips")).toBe(false);
    const invented = await run("Start a premium artisan bakery brand");
    expect(invented.parts.find((p) => p.type === "elsewhere")).toEqual({ type: "elsewhere", ask: message });
  });

  it("keeps at most 500 characters of the ask", () => {
    expect(memberAsk(undefined, ["x".repeat(900)])).toHaveLength(500);
    expect(memberAsk("not said", ["first", "latest"])).toBe("latest");
  });

  it("links a new conversation with the ask in its box, &, # and emoji intact", () => {
    const ask = "Bakery & café #2 🍞";
    const href = newProjectHref(ask);
    expect(new URL(href, "http://x").searchParams.get("ask")).toBe(ask);
    expect(new URL(href, "http://x").searchParams.get("new")).toBe("1");
    expect(new URL(newProjectHref("y".repeat(900)), "http://x").searchParams.get("ask")).toHaveLength(500);
    const html = renderToStaticMarkup(<NewProjectPill ask={ask} />);
    expect(html).toContain("Start a new project with this");
    expect(html).toContain("tap-44");
  });
});
