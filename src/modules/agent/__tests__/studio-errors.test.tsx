// Kirill's three notes on the Studio (2026-12-08): a real Try again on a cut that failed, one error said once, and highlights coloured by
// what they mean.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/studio" }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { ProposalCard, afterPress, failed } from "../ui/ProposalCard";
import { FailLine, TurnEnd, failLine, resendable, LOST } from "../ui/Failed";
import { toneOf } from "../ui/highlight";
import type { ChatTurn } from "../ui/TurnParts";

const read = (f: string) => readFileSync(path.resolve(__dirname, "../ui", f), "utf8");
const TIMEOUT = "Breaking this down took longer than three minutes, so it was stopped and nothing was saved; no credits were used. Press Try again.";
const INCOMPLETE = "The answer came back incomplete, so nothing was saved; no credits were used. Press Try again.";
const cut = (initial: { state: string; says: string | null; href: string | null } | null) => renderToStaticMarkup(
  <ProposalCard id="00000000-0000-7000-8000-0000000000c1" act="studio.decompose" tier="commit" title="Break it into jobs" lines={["Open a bakery in Leeds"]} yes="Break it into jobs" initial={initial} />);

describe("a cut that failed has a real Try again (Kirill 2026-12-08)", () => {
  // @spec Kirill 2026-12-08 · "it says there a 'try again' button but there is not one"
  it("timed out or incomplete: no busy map, one short line, and the brand Try again", () => {
    for (const [says, line] of [[TIMEOUT, "Timed out · no credits used"], [INCOMPLETE, "Came back incomplete · no credits used"]] as const) {
      const html = cut({ state: "pending", says, href: null });
      expect(html).toContain('data-card="failed"');
      expect(html).toContain(line);
      expect(html).toMatch(/<button[^>]*class="[^"]*bg-brand[^"]*again-btn[^"]*"[^>]*>.*Try again<\/button>/);
      expect(html).not.toContain("Breaking it into jobs");
      expect(html).not.toContain("cm-live");
      expect(html.replace(/title="[^"]*"/g, "")).not.toContain("Press Try again"); // the button says it
      expect(html).toContain(`title="${says}"`); // the whole sentence is still there to read
    }
  });
  it("a run still going on the server (the card drawn again mid-cut) shows the splitting map and no button; a fresh card offers its press", () => {
    const running = cut({ state: "running", says: null, href: null });
    expect(running).toContain("Breaking it into jobs…");
    expect(running).toContain("cm-live");
    expect(running).not.toContain("<button");
    const fresh = cut(null);
    expect(fresh).toContain(">Break it into jobs</button>");
    expect(fresh).not.toContain("Try again");
  });
  it("what a press comes back with, as the card's state", () => {
    const was = { state: "pending", says: null, href: null };
    expect(afterPress(null, true, was)).toEqual({ state: "pending", says: LOST, href: null }); // the stream dropped mid-cut
    expect(failed(afterPress(null, true, was))).toBe(true);
    expect(afterPress({ ok: false, refused: true, code: "cannot-cut-retry", says: TIMEOUT }, true, was)).toMatchObject({ state: "pending", says: TIMEOUT });
    expect(afterPress({ ok: false, refused: true, code: "proposal-running", says: "This is still running. Give it a moment before pressing again." }, true, was)).toEqual({ state: "running", says: null, href: null });
    expect(afterPress({ ok: false, refused: true, code: "proposal-replaced", says: "A newer card replaced this one: use the card below." }, true, was).state).toBe("replaced");
    expect(afterPress({ ok: false, refused: true, code: "proposal-done", says: "This proposal was already decided." }, true, was)).toMatchObject({ state: "done", says: null });
    expect(afterPress({ ok: true, says: "Cut into 6 jobs." }, true, was)).toMatchObject({ state: "done", says: "Cut into 6 jobs." });
    expect(afterPress({ ok: false, refused: true, code: "price", says: "No price." }, false, { state: "pending", says: null, href: null }).state).toBe("pending");
  });
  it("the press no longer waits on the page read after it, so a slow refresh cannot hold the card busy", () => {
    const src = read("ProposalCard.tsx");
    expect(src).not.toMatch(/const decide = \(yes: boolean\) => start\(/);
    expect(src).toMatch(/flying\.current = false; setBusy\(false\);\s*setS\(\(was\) => afterPress\(o, yes, was\)\);\s*router\.refresh\(\);/);
  });
});

describe("one error, one sentence (Kirill 2026-12-08)", () => {
  // @spec Kirill 2026-12-08 · "we do not need two messages saying the error … one sentence is enough"
  const turn = (end: ChatTurn["end"], parts: ChatTurn["parts"] = []): ChatTurn => ({ id: "t1", role: "assistant", body: "", parts, end });
  it("a dropped reply is one line with Try again; under a card it adds nothing; Stop is a quiet note", () => {
    const lost = renderToStaticMarkup(<TurnEnd t={turn("lost")} last onRetry={() => {}} />);
    expect(lost).toContain(">Connection lost</b>");
    expect(lost).toContain("Try again");
    expect(lost.match(/role="status"/g)).toHaveLength(1);
    expect(renderToStaticMarkup(<TurnEnd t={turn("lost")} last={false} onRetry={() => {}} />)).not.toContain("Try again"); // only the newest is asked again
    const card = turn("lost", [{ type: "proposal", id: "p1", act: "studio.decompose", tier: "commit", title: "Break it into jobs", lines: [] } as unknown as ChatTurn["parts"][number]]);
    expect(renderToStaticMarkup(<TurnEnd t={card} last onRetry={() => {}} />)).toBe("");
    expect(renderToStaticMarkup(<TurnEnd t={turn("stopped")} last onRetry={() => {}} />)).toContain("Stopped · not charged");
    expect(renderToStaticMarkup(<TurnEnd t={turn(undefined)} last onRetry={() => {}} />)).toBe("");
  });
  it("the chat adds no second bubble: the old sentences are gone", () => {
    const chat = read("StudioChat.tsx");
    expect(chat).not.toContain("The connection dropped. Anything already shown above was kept");
    expect(chat).not.toContain("Stopped. Nothing more was done");
    expect(chat).toMatch(/end: \(e as Error\)\.name === "AbortError" \? "stopped" : heard \? "lost" : "unsent"/);
    expect(chat).toContain("<TurnEnd ");
  });
  it("a failure is said short, by its cause, with no dash", () => {
    expect(failLine(TIMEOUT)).toBe("Timed out · no credits used");
    expect(failLine("The AI model is out of reach right now, so this was not broken down; no credits were used. Try again in a few minutes.")).toBe("AI model out of reach · no credits used");
    expect(failLine("That did not go through. Nothing was done; press it again.")).toBe(LOST);
    expect(failLine("Your key was refused. So this was not broken down.")).toBe("Your key was refused");
    expect(renderToStaticMarkup(<FailLine says={TIMEOUT} />)).not.toMatch(/[–—]/);
    expect(resendable("Open a bakery\n\nWhat I am doing: a side project")).toBe("Open a bakery");
    expect(resendable("Read these\n\n(Attached to this message: a.pdf, b.pdf)")).toBe("Read these");
  });
});

describe("highlights coloured by what they mean (Kirill 2026-12-08)", () => {
  // @spec Kirill 2026-12-08 · "more of the colour scheme for those, like red and green"
  it("reads the tone from the words, a warning winning over a reassurance", () => {
    for (const t of ["Done", "Ready to post", "Paid in full", "Confirmed by the poster", "Yes"]) expect(toneOf(t)).toBe("good");
    for (const t of ["Risk", "Missing the permit", "Overdue", "No budget set", "Payment failed", "In dispute", "Not done"]) expect(toneOf(t)).toBe("risk");
    for (const t of ["Waiting on the poster", "Pending review", "Due Friday", "Before you post"]) expect(toneOf(t)).toBe("wait");
    for (const t of ["Brand identity", "Step one: the menu", "£1,250"]) expect(toneOf(t)).toBe("key");
    expect(toneOf("Paid before Friday")).toBe("wait");
  });
  it("each tone is a tinted room with its family's ink, from tokens both themes carry; steps turn through the house's hues", () => {
    const css = read("answer.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).toMatch(/\[data-tone="good"\] \{ --hl-room: var\(--color-verified-room\); --hl-ink: var\(--color-verified-deep\); \}/);
    expect(css).toMatch(/\[data-tone="risk"\] \{ --hl-room: var\(--color-disputed-room\); --hl-ink: var\(--color-disputed-deep\); \}/);
    expect(css).toMatch(/\[data-tone="wait"\] \{ --hl-room: color-mix\(in srgb, var\(--color-gold\) 17%, transparent\); --hl-ink: var\(--color-gold-ink\); \}/);
    expect(css).toMatch(/\.answer ol > li:nth-child\(5n\+2\) \{ --step-room: var\(--color-d-fe-room\)/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*\.answer b, \.answer strong \{ animation: hl-sweep/);
    expect(read("TurnParts.tsx")).toMatch(/querySelectorAll<HTMLElement>\("b, strong"\)\.forEach\(\(b\) => \{ const t = toneOf\(b\.textContent \?\? ""\)/);
  });
});
