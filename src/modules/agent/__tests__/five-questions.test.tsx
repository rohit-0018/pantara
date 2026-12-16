// No more than about five questions (Checklist 27): every round of one goal together, the server's own questions included; past five
// nothing more is asked and the cut goes with what is usual; "go with what is usual" stays; every assumption the cut made is listed and
// each can be changed, in the Studio from the composer and on the plan page by opening the plan's conversation with the words in its box.
import { describe, it, expect, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import type { Part } from "@/core/agent/turns";
import { runTurn } from "../loop";
import { say } from "../acts/say";
import { askedSince, QUESTION_CAP } from "../brief";
import { SKIP_ASK } from "../ask";
import { WhyJobs, changeWords } from "../ui/board/WhyJobs";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function member() { const p = await makePerson(); const co = await makeCompany(p.id); return { actor: await actorFor(p.id, co.id, "owner") }; }
const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });
async function turn(actor: Awaited<ReturnType<typeof member>>["actor"], message: string, threadId?: string) {
  const s = shows(await say({ threadId: threadId ?? null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
  const r = await runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: [], emit: () => {} });
  await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: s.threadId, role: "assistant", body: r.text || "…", parts: JSON.stringify(r.parts) }).execute(); // the route keeps the answer; here by hand
  return { ...r, threadId: s.threadId };
}
const asked = (parts: Part[]) => (parts.find((p) => p.type === "ask") as Extract<Part, { type: "ask" }> | undefined);
const q = (n: number, from = 1) => Array.from({ length: n }, (_, i) => ({ q: `Question ${from + i}?`, options: ["Yes", "No"], multi: false }));
afterEach(() => setEngineForTests(null));

describe("about five questions (Checklist 27)", () => {
  // @spec Checklist 27 · no more than about five questions
  it("asks at most five in a round, then only what is left, then nothing, telling the model to cut with what is usual", async () => {
    const { actor } = await member();
    expect(QUESTION_CAP).toBe(5);
    setEngineForTests(model(async (req) => { await req.call("ask_member", { questions: q(8) }); return "A few questions."; }));
    const one = await turn(actor, "I want to open a restaurant with table service, around sixty seats, a bar and a small terrace");
    expect(asked(one.parts)?.questions.map((x) => x.q)).toEqual(["Question 1?", "Question 2?", "Question 3?", "Question 4?", "Question 5?"]);
    expect(asked(one.parts)?.skip).toBe(SKIP_ASK); // "go with what is usual" stays

    let told = "";
    setEngineForTests(model(async (req) => { told = await req.call("ask_member", { questions: q(2, 6) }); return "More."; }));
    const two = await turn(actor, "Question 1? Yes", one.threadId);
    expect(asked(two.parts)).toBeUndefined();
    expect(told).toContain("5 questions were asked for this goal already");
    expect(told).toContain("cut it now with studio_decompose, going with what is usual");
  });

  it("a later round has only what the earlier ones left", async () => {
    const { actor } = await member();
    setEngineForTests(model(async (req) => { await req.call("ask_member", { questions: q(3) }); return "Questions."; }));
    const one = await turn(actor, "I want to open a restaurant with table service, around sixty seats, a bar and a small terrace");
    const first = asked(one.parts)!.questions.length;
    expect(first).toBeLessThanOrEqual(5);
    setEngineForTests(model(async (req) => { await req.call("ask_member", { questions: q(4, 10) }); return "More."; }));
    const two = await turn(actor, "Question 1? Yes", one.threadId);
    expect(asked(two.parts)?.questions).toHaveLength(5 - first);
  });

  it("counts only the rounds just before now: a reply that asked nothing or a cut starts the count again", () => {
    const ask = (n: number) => ({ role: "assistant", body: "", parts: [{ type: "ask", questions: q(n) }] });
    const said = { role: "member", body: "yes" };
    expect(askedSince([ask(3), said, ask(2), said])).toBe(5);
    expect(askedSince([ask(4), said, { role: "assistant", body: "Done.", parts: [{ type: "text", text: "Done." }] }, said, ask(1), said])).toBe(1);
    expect(askedSince([ask(4), said, { role: "assistant", body: "", parts: [{ type: "did", ok: true, act: "studio.decompose" }] }, said])).toBe(0);
  });

  // @spec Checklist 27 · list every assumption the Studio made, and let the founder change any of them
  it("lists every assumption, each with Change it: in the Studio from the composer, on the plan page into the plan's conversation", () => {
    const d = { summary: "A sit-down restaurant.", old: "", links: false, ask: false, jobs: {}, answers: [], leftOut: [],
      assumptions: [{ about: "The city", assumed: "London prices", change: "Tell me the city", rows: [] }, { about: "Seats", assumed: "Sixty seats", change: "Tell me the seats", rows: [] }, { about: "Opening", assumed: "In six months", change: "Tell me the date", rows: [] }] };
    const page = renderToStaticMarkup(<WhyJobs d={{ ...d, changeHref: "/studio?c=t1&plan=p1" }} />);
    for (const a of d.assumptions) expect(page).toContain(a.assumed);
    expect(page.match(/>Change it</g)).toHaveLength(3);
    expect(page).toContain(`href="/studio?c=t1&amp;plan=p1&amp;ask=${encodeURIComponent(changeWords("The city"))}"`);
    const studio = renderToStaticMarkup(<WhyJobs d={{ ...d, ask: true }} />);
    expect(studio.match(/<button type="button"[^>]*>Change it</g)).toHaveLength(3);
    expect(renderToStaticMarkup(<WhyJobs d={d} />)).not.toContain("Change it"); // neither: nowhere to change it from
    expect(changeWords("The city")).toBe("About the city: ");
  });
});
