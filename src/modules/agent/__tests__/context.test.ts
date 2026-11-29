// A long Studio conversation never resets at random (client call 2026-11-24, 01:01:31): turns older than the read-back are kept as a
// digest of what the member said and what was done, read with every turn, and the turn reports how full the model's context is.
import { describe, it, expect } from "vitest";
import { earlierDigest, meterOf, windowOf, SYSTEM_CHARS, EARLIER_CHARS } from "../context";
import { systemFor } from "../loop";
import { specs } from "../catalogue";
import { say, HISTORY } from "../acts/say";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("the conversation's memory", () => {
  it("keeps what the member said and what was done, not the model's prose, newest first under the cap", () => {
    const d = earlierDigest([{ role: "member", body: "Open a cafe in Shoreditch, 40 seats" }, { role: "assistant", body: "Here are some thoughts about cafes…" }, { role: "assistant", body: "Done: the plan was made" }, { role: "assistant", body: "Not now: the member set this card aside (studio.postPlan). Nothing was done." }]);
    expect(d.text.split("\n")).toEqual(["- The member said: Open a cafe in Shoreditch, 40 seats", "- Done: the plan was made", "- Not now: the member set this card aside (studio.postPlan). Nothing was done."]);
    expect(d.turns).toBe(4);
    const many = earlierDigest(Array.from({ length: 200 }, (_, i) => ({ role: "member", body: `ask number ${i} ${"x".repeat(200)}` })));
    expect(many.text.length).toBeLessThanOrEqual(EARLIER_CHARS);
    expect(many.text).toContain("ask number 199"); // the newest are the ones kept
    expect(many.text).not.toContain("ask number 0 ");
  });

  it("agent.say hands the turn the digest of everything older than the read-back", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const t = uuidv7();
    await db().insertInto("assistant_threads").values({ id: t, company_id: co.id, person_id: p.id, title: "t", screen: "/studio", surface: "studio" }).execute();
    const base = Date.now() - 1e7;
    await db().insertInto("assistant_turns").values(Array.from({ length: HISTORY + 4 }, (_, i) => ({ id: uuidv7(), thread_id: t, role: i % 2 ? "assistant" : "member", body: i % 2 ? "Done: step" : `the oldest thing ${i}`, created_at: new Date(base + i * 1000) }))).execute();
    const out = await say({ threadId: t, message: "and now?" }, { actor });
    expect(out.ok).toBe(true);
    const shows = (out as { shows: { history: unknown[]; earlier: { text: string; turns: number } } }).shows;
    expect(shows.history).toHaveLength(HISTORY);
    expect(shows.earlier.turns).toBe(4);
    expect(shows.earlier.text).toContain("The member said: the oldest thing 0");
  });
});

describe("the context meter", () => {
  it("reads the model's window from its id and reports the share filled", () => {
    expect(windowOf("anthropic/claude-sonnet-5.5")).toBe(200_000);
    expect(windowOf("google/gemini-2.5-pro")).toBe(1_000_000);
    expect(windowOf("someone/unknown")).toBe(128_000);
    expect(meterOf(400_000, "anthropic/claude-opus-5.5", 3)).toEqual({ used: 100_000, window: 200_000, share: 0.5, earlier: 3 });
    expect(meterOf(4_000_000, "x", 0).share).toBe(1);
  });
  it("SYSTEM_CHARS is close to what a turn really sends besides the conversation", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const real = systemFor(actor, [], null, null, false, "found").length + JSON.stringify(specs(false)).length;
    expect(SYSTEM_CHARS / real).toBeGreaterThan(0.6);
    expect(SYSTEM_CHARS / real).toBeLessThan(1.6);
  });
});

import { conversationContext } from "../queries";
describe("conversationContext", () => {
  it("meters a conversation when it opens, for its own person only", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const q = await makePerson(); const other = await actorFor(q.id, (await makeCompany(q.id)).id, "owner");
    const t = uuidv7();
    await db().insertInto("assistant_threads").values({ id: t, company_id: co.id, person_id: p.id, title: "t", screen: "/studio", surface: "studio" }).execute();
    await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: t, role: "member", body: "x".repeat(4000) }).execute();
    const m = await conversationContext(t, actor, "anthropic/claude-sonnet-5.5");
    expect(m).toMatchObject({ used: Math.ceil((4000 + SYSTEM_CHARS) / 4), window: 200_000, earlier: 0 });
    expect(await conversationContext(t, other, undefined)).toBeNull(); // another person's conversation is not theirs to meter
  });
});

describe("the meter in every Studio chat (user 2026-11-29)", () => {
  it("counts the next turn as the server sends it: recent turns whole, older as a digest, typed words and files, against the model's window", async () => {
    const { nextTurnMeter, fileChars, HISTORY, SYSTEM_CHARS } = await import("../context");
    const turns = Array.from({ length: HISTORY + 10 }, (_, i) => ({ role: i % 2 ? "assistant" : "member", body: "x".repeat(4000) }));
    const m = nextTurnMeter(turns, "anthropic/claude-haiku-5.5");
    expect(m.window).toBe(200_000); expect(m.earlier).toBe(10);
    expect(m.used).toBeGreaterThan(Math.ceil((HISTORY * 4000 + SYSTEM_CHARS) / 4) - 1);
    expect(nextTurnMeter([], "anthropic/claude-haiku-5.5", fileChars({ kind: "text", bytes: 400_000 })).share).toBeGreaterThan(0.5); // a big file fills it
    expect(fileChars({ kind: "image", bytes: 3_000_000 })).toBe(6_400);
  });
  it("draws a ring whose words say the share, and the way out once it is nearly full", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { createElement } = await import("react");
    const { ContextRing } = await import("../ui/ContextRing");
    const low = renderToStaticMarkup(createElement(ContextRing, { meter: { used: 20_000, window: 200_000, share: 0.1, earlier: 0 } }));
    expect(low).toContain("About 10% of this model&#x27;s memory used (20k of 200k tokens)"); expect(low).not.toContain("Nearly full");
    const full = renderToStaticMarkup(createElement(ContextRing, { meter: { used: 184_000, window: 200_000, share: 0.92, earlier: 12 } }));
    expect(full).toContain("Nearly full: start a new conversation"); expect(full).toContain("12 older messages are kept"); expect(full).toContain("92%");
  });
});

describe("a conversation's title (screen walk 2026-11-29)", () => {
  it("keeps the member's words, drops the attached-files line, and cuts at a word", async () => {
    const { titleOf } = await import("../acts/say");
    expect(titleOf("Read the attached file and tell me what matters for what I am building.\n\n(Attached to this message: costs.csv)")).toBe("Read the attached file and tell me what matters for what I am building.");
    expect(titleOf("Open a cafe\n\nWhat I am doing: founding a business")).toBe("Open a cafe");
    const t = titleOf("word ".repeat(40)); expect(t.length).toBeLessThanOrEqual(81); expect(t.endsWith("…")).toBe(true);
  });
});
