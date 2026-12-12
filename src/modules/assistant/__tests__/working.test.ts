import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { lastWorking } from "../queries";
import { countedOf } from "../acts/ask";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Working } from "../ui/Working";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function threadWith(companyId: string, personId: string, turns: { role: "member" | "assistant"; body: string; sources?: unknown[]; parts?: unknown[] }[]) {
  const id = uuidv7();
  await db().insertInto("assistant_threads").values({ id, company_id: companyId, person_id: personId, title: turns[0]!.body, screen: null }).execute();
  let at = Date.now() - 60_000;
  for (const t of turns) await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: id, role: t.role, body: t.body, sources: t.sources ? JSON.stringify(t.sources) : null, parts: t.parts ? JSON.stringify(t.parts) : null, credits: t.role === "assistant" ? 1 : 0, created_at: new Date(at += 1000) }).execute();
  return id;
}
const src = (table: string, id: string) => ({ table, id, label: `${table} ${id}`, href: `/x/${id}` });

describe("the working", () => {
  it("is the last answer that read rows, grouped by kind in the order first read, with its question; only its asker sees it", async () => {
    const me = await makePerson(); const co = await makeCompany(me.id);
    const colleague = await makePerson(); const outsider = await makePerson(); const theirs = await makeCompany(outsider.id);
    expect(await lastWorking(co.id, me.id)).toBeNull(); // nothing asked: nothing drawn
    const first = await threadWith(co.id, me.id, [{ role: "member", body: "What am I owed?" }, { role: "assistant", body: "£10.", sources: [src("holds", "h1")] }]);
    const t = await threadWith(co.id, me.id, [
      { role: "member", body: "What have I delivered?" },
      { role: "assistant", body: "Two jobs.", sources: [src("jobs", "j1"), src("companies", "c1"), src("jobs", "j2")] },
      { role: "member", body: "Tell me a joke" },
      { role: "assistant", body: "I cannot answer that from the record.", sources: [] }, // a refusal read nothing: the working stays on the answer before it
    ]);
    const w = await lastWorking(co.id, me.id);
    expect(w).toMatchObject({ threadId: t, question: "What have I delivered?", rows: 3, credits: 1 });
    expect(w!.steps.map((s) => [s.table, s.rows.map((r) => r.id)])).toEqual([["jobs", ["j1", "j2"]], ["companies", ["c1"]]]);
    expect(w!.threadId).not.toBe(first);
    expect(await lastWorking(co.id, colleague.id)).toBeNull(); // the same company, another person
    expect(await lastWorking(theirs.id, me.id)).toBeNull(); // the same person read as another company
  });

  it("reads as many rows as the answer counted, never only the chips it kept (QA 2026-12-12 #50)", async () => {
    const me = await makePerson(); const co = await makeCompany(me.id);
    const parts = countedOf([{ text: "", sources: [], rows: 2, thin: false, counted: { table: "jobs", n: 232 } }, null, { text: "", sources: [], rows: 1, thin: false, counted: { table: "jobs", n: 7 } }]);
    expect(parts).toEqual([{ type: "read", table: "jobs", n: 232 }]);
    await threadWith(co.id, me.id, [{ role: "member", body: "How many jobs have I posted?" }, { role: "assistant", body: "232 in all.", sources: [src("jobs", "j1"), src("jobs", "j2")], parts }]);
    const w = await lastWorking(co.id, me.id);
    expect(w!.steps.map((s) => [s.table, s.n, s.rows.length])).toEqual([["jobs", 232, 2]]);
    expect(w!.rows).toBe(232);
    const html = renderToStaticMarkup(createElement(Working, { w: w! }));
    expect(html).toContain("Read 232 jobs"); expect(html).toContain("+230 more");
  });
});
