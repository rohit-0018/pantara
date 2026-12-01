// The questions panel walked question by question (client call 2026-11-26, 26:39 to 27:06: "There was eight questions. I did two ... And then I
// can't answer the third question, why?"). The cause: the panel's place lived in the panel itself, keyed by the turn that drew it, and the turn
// streamed in is swapped for the stored one when the reply ends (a new id), and a new conversation's whole Studio is drawn again under its id;
// each time the panel started over at question 1 with every pick gone, under the member's hand. Its place is now kept by its questions.
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/studio" }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { AskChips, Waiting } from "../ui/TurnParts";
import { START, pickIn, typeIn, onwardFrom, goTo, doneOf, walkKey, keepWalk, walkOf, dropWalk, type Walk } from "../ui/askWalk";
import { answerMessage, optionsOf, DONT_KNOW, SKIP_ASK } from "../ask";

const qs = [
  { q: "What type of interaction?", options: ["Connect people", "Sell things"] },
  { q: "Who are the users?", options: ["Consumers", "Businesses"], multi: true },
  { q: "Which platforms?", options: ["iOS", "Android", "Both"] },
];
const ask = { type: "ask" as const, questions: qs, skip: SKIP_ASK };
const pick = (w: Walk, o: string) => pickIn(qs, w, o);

describe("walking the questions panel", () => {
  // @spec client call 2026-11-26 · 26:39 to 27:06 · the third question can be answered
  it("walks three questions: each pick moves on, a several-answer question waits for Next, the third is answered and all three go", () => {
    let r = pick(START, "Connect people");
    expect(r.walk.at).toBe(1); expect(r.all).toBe(false);
    r = pick(r.walk, "Consumers"); // several answers: it stays
    expect(r.walk.at).toBe(1);
    r = pick(r.walk, "Businesses");
    const w = goTo(qs, r.walk, 2);
    expect(w.at).toBe(2); expect(doneOf(qs, w)).toBe(2);
    r = pick(w, "Both");
    expect(r.all).toBe(true); expect(doneOf(qs, r.walk)).toBe(3);
    const said = answerMessage(qs, r.walk.picked, r.walk.other);
    expect(said).toContain("What type of interaction?\nConnect people");
    expect(said).toContain("Who are the users?\nConsumers, Businesses");
    expect(said).toContain("Which platforms?\nBoth");
  });

  it("Kirill's path: I don't know twice, then the third question takes its pick or typed words", () => {
    const single = qs.map((x) => ({ ...x, multi: false }));
    let r = pickIn(single, START, DONT_KNOW);
    r = pickIn(single, r.walk, DONT_KNOW);
    expect(r.walk.at).toBe(2);
    expect(optionsOf(single[2]!)).toContain("Android");
    const typed = typeIn(single, r.walk, "Web first");
    const on = onwardFrom(single, typed);
    expect(on.all).toBe(true);
    expect(answerMessage(single, on.walk.picked, on.walk.other)).toContain("Which platforms?\nWeb first");
  });

  it("an answer given out of order sends the next pick to the question still open", () => {
    const w = pick(goTo(qs, START, 2), "iOS").walk; // the third first: back to the first still open
    expect(w.at).toBe(0);
    expect(pick(w, "Sell things").walk.at).toBe(1);
  });

  it("the panel drawn again for the same questions opens where the member was, in that conversation only", () => {
    const w: Walk = { at: 2, picked: { 0: ["Connect people"], 1: ["Consumers"] }, other: {} };
    keepWalk(walkKey(qs, "thread-1"), w);
    const again = renderToStaticMarkup(<AskChips ask={ask} scope="thread-1" send={() => {}} />);
    expect(again).toContain("Question 3 of 3");
    expect(again).toContain("Which platforms?");
    expect(again).toContain("2 of 3 answered");
    const elsewhere = renderToStaticMarkup(<AskChips ask={ask} scope="thread-2" send={() => {}} />);
    expect(elsewhere).toContain("Question 1 of 3");
    dropWalk(walkKey(qs, "thread-1"));
    expect(walkOf(walkKey(qs, "thread-1"))).toBeUndefined();
  });

  it("Send works and pops once every question has its answer, not before, and the skip reads without a dash", () => {
    keepWalk(walkKey(qs, "t-pop"), { at: 2, picked: { 0: ["Sell things"], 1: ["Businesses"] }, other: {} });
    const two = renderToStaticMarkup(<AskChips ask={ask} scope="t-pop" send={() => {}} />);
    expect(two).not.toContain("ready-pop");
    expect(two).toMatch(/<button type="button"(?![^>]*disabled="")[^>]*aria-describedby="[^"]+-left"[^>]*>Send answers</); // two of three: pressed, it shows the third, never a dead button (live Studio test 2026-11-30)
    keepWalk(walkKey(qs, "t-pop"), { at: 2, picked: { 0: ["Sell things"], 1: ["Businesses"], 2: ["iOS"] }, other: {} });
    expect(renderToStaticMarkup(<AskChips ask={ask} scope="t-pop" send={() => {}} />)).toContain("ready-pop");
    expect(two).toContain("Skip: go with what is usual");
    expect(two).not.toMatch(/[–—]/);
  });

  // @spec client call 2026-11-26 · 21:20 to 21:38 · choices usable while it thinks
  it("while a reply is coming an answer is queued, and the panel says so", () => {
    const html = renderToStaticMarkup(<AskChips ask={{ type: "ask", questions: [{ q: "Your area?", options: ["Central London", "East London"] }], skip: "" }} held queued onUnqueue={() => {}} send={() => {}} />);
    expect(html).toContain("Queued, it goes when this reply ends");
    expect(html).toContain(">Change<");
    expect(renderToStaticMarkup(<AskChips ask={ask} held send={() => {}} />)).toContain("Send answers"); // held, nothing queued: the panel as ever
  });
});

describe("waiting on a reply", () => {
  // @spec client 2026-11-30 · the wait in the middle is gone: the mark thinking at the reply's left with its changing word is the one loader
  it("waits as the compact line at the reply's left, never a stage in the middle", () => {
    const html = renderToStaticMarkup(<Waiting status="Drawing a cut" secs={0} />);
    expect(html).not.toContain("wait-stage");
    expect(html).toContain('role="status"');
    expect(html).toMatch(/work-word[^>]*>Drawing a cut…/);
    expect(html.match(/Drawing a cut/g)).toHaveLength(1); // one line, never a second one repeating it
    expect(renderToStaticMarkup(<Waiting status={null} secs={5} />)).not.toContain("font-mono");
    expect(readFileSync(path.join(__dirname, "../ui/StudioChat.tsx"), "utf8")).not.toMatch(/<Waiting [^>]*stage=/);
  });
});

// A narrow column or the Dock (design/34 cycle 5): the same questions, tighter, the own-answer box behind a link, so the answer above stays in view.
describe("the question panel in a narrow space", () => {
  it("draws tighter rows, a shorter list and a link for an own answer; the full panel keeps its box", () => {
    const small = renderToStaticMarkup(<AskChips ask={ask} send={() => {}} compact />);
    const full = renderToStaticMarkup(<AskChips ask={ask} send={() => {}} />);
    expect(small).toContain("Type my own answer");
    expect(small).not.toContain('placeholder="Something else? Type it"');
    expect(small).toContain("min-h-10");
    expect(small).toContain("max-h-[min(30dvh,240px)]");
    expect(full).toContain('placeholder="Something else? Type it"');
    expect(full).toContain("min-h-12");
    expect(small).toContain("Skip: go with what is usual");
  });
});
