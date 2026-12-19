// @spec QA 17 Dec E5, E9, P146-12 · a company's weekly site watch is not this project's website; made-piece buttons are 44 px on touch; a piece is read once
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const calls = vi.hoisted(() => ({ n: 0 }));
vi.mock("@/app/_actions/studio-ai", () => ({ workLiveAction: async (id: string) => { calls.n++; await new Promise((r) => setTimeout(r, 5)); return { id, state: "done" }; } }));

import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { projectStateFor } from "../queries";
import { askWork } from "@/modules/agent/ui/useWorkLive";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const ROOT = path.resolve(__dirname, "../../../..");
const project = async (co: string, refs: string[]) => {
  const id = uuidv7();
  await db().insertInto("projects").values({ id, code: `P-S${id.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: co, title: "Corner café", objective: "Open the café", reference_links: JSON.stringify(refs) } as never).execute();
  return id;
};

describe("the company's weekly site watch (QA 17 Dec E5)", () => {
  it("is never this project's website on its own, while the project's own site still is", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    await db().insertInto("site_watches").values({ company_id: co.id, site: "agency.example", person_id: p.id, next_at: new Date() } as never).execute();
    const cafe = await project(co.id, []);
    const state = await projectStateFor(cafe, actor);
    expect(state).not.toContain("website already exists");
    expect(state).toContain("The company's weekly site check watches agency.example; nothing says it is this business's website.");
    const own = await project(co.id, ["https://cafe.example"]);
    expect(await projectStateFor(own, actor)).toContain("The business's website already exists: https://cafe.example");
  });
});

describe("a made piece's buttons (QA 17 Dec E9)", () => {
  it("are 44 px tall on a touch screen", () => {
    expect(readFileSync(path.join(ROOT, "src/modules/projects/ui/WorkResult.tsx"), "utf8")).toMatch(/const pill = "tap-44 /);
  });
});

describe("a piece shown twice on a page (QA 17 Dec P146-12)", () => {
  it("is asked for once while the first read is out", async () => {
    calls.n = 0;
    const [a, b] = await Promise.all([askWork("w1", false), askWork("w1", false)]);
    expect(calls.n).toBe(1);
    expect(a).toBe(b);
    await askWork("w1", false);
    expect(calls.n).toBe(2); // the next poll asks again
  });
});
