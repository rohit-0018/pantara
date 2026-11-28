// The Studio's chat, column and plan head after the client call of 2026-11-26 (design/calls/2026-11-26-call-transcript.md): House's two pages in
// one premium box that opens on the project in hand, the plan head's tags and figures, the models still to come, "How many versions?", the
// cut's one bold line, and no signal dots in the Studio's files (user 2026-11-27).
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/studio" }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { HouseBox, houseHref } from "../ui/HouseBox";
import { CanvasHead, Tags, totalWord, type HeadData } from "../ui/board/CanvasHead";
import { tagsOf } from "../ui/board/headTags";
import { ModelPick, moreModels, nameOf } from "../ui/ModelPick";
import { ProposalCard } from "../ui/ProposalCard";
import { CutMap } from "../ui/board/CutMap";
import { WaitStage } from "../ui/WaitStage";
import { AttachedFiles, ATTACH_NOTE } from "../ui/Attach";
import type { PlanCard } from "@/core/agent/turns";

const UI = path.resolve(__dirname, "../ui");
const read = (f: string) => readFileSync(path.join(UI, f), "utf8");

describe("Insights and Business Analytics in one premium box (call 2026-11-26, 10:22 to 10:30, 16:30)", () => {
  // @spec client call 2026-11-26 · 10:26 · two buttons, Insights and Business Analytics, with a premium animation around them
  it("draws both pages together in House's box, with the light round its edge and the breathing ring", () => {
    const html = renderToStaticMarkup(<HouseBox project={null} house />);
    expect(html).toMatch(/^<nav aria-label="House" class="house-box house-badge /);
    expect(html).toContain(">Insights<"); expect(html).toContain(">Business Analytics<");
    expect(html).toContain('href="/studio/insights"'); expect(html).toContain('href="/studio/analytics"');
    expect(html).toContain("house-box-edge"); expect(html).toContain("house-box-ring");
    expect(html.match(/class="house-row /g)).toHaveLength(2);
    expect(renderToStaticMarkup(<HouseBox project={null} house={false} />)).toContain(", not on your plan");
  });
  // @spec client call 2026-11-26 · 11:48 to 12:06 · it suggests the project you are in
  it("opens both on the project the Studio has open, else on their picker", () => {
    const html = renderToStaticMarkup(<HouseBox project="0194f0aa-1111-7000-8000-000000000001" house />);
    expect(html).toContain('href="/studio/insights?project=0194f0aa-1111-7000-8000-000000000001"');
    expect(html).toContain('href="/studio/analytics?project=0194f0aa-1111-7000-8000-000000000001"');
    expect(houseHref("analytics", null)).toBe("/studio/analytics");
  });
  // controller check 2026-11-27: at night the tiles were a veil of the dark card under House's dark words, unreadable
  it("at night a tile is House's room with House's night ink, never a dark veil under the dark words, and that pairing reads", () => {
    const tiles = [...renderToStaticMarkup(<HouseBox project={null} house />).matchAll(/<a [^>]*class="([^"]*)"/g)].map((m) => m[1]!);
    expect(tiles).toHaveLength(2);
    for (const c of tiles) { expect(c).toContain("house-tile"); expect(c).not.toMatch(/\bbg-/); } // the ground is sidebar.css's, per theme
    const css = read("sidebar.css").replace(/\/\*[\s\S]*?\*\//g, "");
    const night = /:is\(\.night, \[data-night\]\) \.house-tile \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(night).toMatch(/background: var\(--house-room\)/);
    expect(night).toMatch(/color: var\(--house-ink\)/);
    expect(css).toMatch(/:is\(\.night, \[data-night\]\) \.house-tile:hover \{ background: color-mix\(in srgb, var\(--house-room\) 78%, var\(--house-accent\)\); \}/);
    // the night tokens as globals.css sets them: the ink on the room reads at 4.5:1 or better
    const g = readFileSync(path.resolve(__dirname, "../../../app/globals.css"), "utf8");
    const block = /\.night, \[data-night\] \{([^}]*--house-room[^}]*)\}/.exec(g)?.[1] ?? "";
    const hex = (name: string) => new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(block)?.[1];
    const lum = (h: string) => { const [r, gg, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * gg! + 0.0722 * b!; };
    const room = hex("--house-room"), ink = hex("--house-ink");
    expect(room && ink).toBeTruthy();
    const [hi, lo] = [lum(ink!), lum(room!)].sort((a, z) => z - a);
    expect((hi! + 0.05) / (lo! + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
  it("the animation is CSS only, in House's own colour, with no gradient, and stands still for reduced motion", () => {
    const css = read("sidebar.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).toMatch(/\.house-box-edge rect \{[^}]*stroke: currentColor[^}]*animation: house-box-run/);
    expect(css).toMatch(/\.house-box-ring \{[^}]*animation: house-box-breathe/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.house-box-edge \{ display: none; \} \.house-box-ring \{ animation: none;/);
    expect(css).not.toMatch(/gradient\(/);
  });
  it("the Studio's column carries the box and reads the project from the Studio, with Made by Pantara AI as a plain row beside it", () => {
    const side = read("Sidebar.tsx");
    expect(side).toContain("<HouseBox project={p.readProject ?? null}");
    expect(side).not.toContain('"/studio/analytics"'); // the old single Analytics row is gone
    expect(side).toMatch(/<HouseBox [^\n]*\/>\s*\{\/\*[^*]*\*\/\}\s*<Link href="\/studio\/made"[^>]*>[\s\S]*?Made by Pantara AI/); // right under the box, not in it
    expect(read("StudioChat.tsx")).toContain("readProject={p.scope?.id ?? homeId ?? p.planProject ?? null}");
  });
});

describe("the note under attached files (studiopieces lane, 2026-11-27)", () => {
  const files = [{ name: "brief.pdf", bytes: 2000, data: "" }];
  it("says the Studio's own words by default, the caller's where the files go elsewhere, and nothing when told so", () => {
    expect(renderToStaticMarkup(<AttachedFiles files={files} error={null} onRemove={() => {}} />)).toContain(ATTACH_NOTE);
    const own = renderToStaticMarkup(<AttachedFiles files={files} error={null} onRemove={() => {}} note="Sent with the change, kept with the piece." />);
    expect(own).toContain("Sent with the change, kept with the piece."); expect(own).not.toContain("by the AI model");
    expect(renderToStaticMarkup(<AttachedFiles files={files} error={null} onRemove={() => {}} note={null} />)).not.toContain("<p");
    expect(read("ChatBox.tsx")).toContain("note={attachNote}");
  });
});

const brick = (seq: number, x: Partial<PlanCard> = {}): PlanCard => ({ planId: "p", seq, title: `Job ${seq}`, price: "10000", currency: "GBP", fieldId: "DS", fieldName: "Design", hue: { solid: "#f60", room: "#fee", deep: "#630" },
  typeName: null, typeCode: null, scope: null, criteria: [], phase: null, postedJobId: null, after: [], unlocks: [], ...x });
const head = (x: Partial<HeadData> = {}): HeadData => ({ objective: "Open a 20-seat cafe in central London", state: "draft", posted: 0, total: 8, ready: 3, cost: "£3,820", weeks: 6, roughWeeks: true, unpriced: [], phases: [], budget: null, project: null, boardHref: "/studio/p", ...x });

describe("the plan head (call 2026-11-26, 07:56 to 08:07, 13:57 to 14:55)", () => {
  // @spec client call 2026-11-26 · 07:56 · open project on the right, the title at the top, the tags, a few more bits of information
  it("counts the tags from the rows: what Pantara AI can do (not a preview, not capital), what is optional, the main field", () => {
    const t = tagsOf([
      brick(1, { ai: { can: true, mode: "full", what: null, by: "ai", aiHours: null, marketWeeks: null, work: null } }),
      brick(2, { ai: { can: true, mode: "preview", what: null, by: "market", aiHours: null, marketWeeks: null, work: null } }),
      brick(3, { optional: true, fieldId: "FE", fieldName: "Front End" }),
      brick(4, { ai: { can: true, what: null, by: "market", aiHours: null, marketWeeks: null, work: null }, optional: true }),
    ]);
    expect(t).toEqual({ ai: 2, optional: 2, field: { name: "Design", solid: "#f60" }, fields: 2 });
  });
  it("draws the title at the top with the way on at its right, the tags under it, then jobs, the total and the rough time", () => {
    const html = renderToStaticMarkup(<CanvasHead b={head({ tags: { ai: 3, optional: 2, field: { name: "Design", solid: "#f60" }, fields: 3 }, roughCost: true })} actions={<span>Open project</span>} />);
    const at = (s: string) => html.indexOf(s);
    expect(at("<h2")).toBeGreaterThan(-1);
    expect(at("Open a 20-seat cafe")).toBeLessThan(at("Open project"));
    expect(at("Open project")).toBeLessThan(at("Pantara AI can do 3"));
    expect(html).toContain("Optional 2"); expect(html).toContain("Design<span class=\"text-ink-3\">+2</span>");
    expect(at("Pantara AI can do 3")).toBeLessThan(at("8</b> jobs"));
    expect(html).toContain("£3,820</b> rough total");
    expect(html).toContain("6 wk</b> rough");
    expect(html).not.toMatch(/[–—]/);
  });
  it("says so far while jobs are unpriced, and draws no tag at nought", () => {
    expect(totalWord({ unpriced: [4], roughCost: true })).toBe("so far");
    expect(totalWord({ unpriced: [], roughCost: false })).toBe("total");
    expect(renderToStaticMarkup(<Tags t={{ ai: 0, optional: 0, field: null, fields: 0 }} />)).toBe("");
    const one = renderToStaticMarkup(<Tags t={{ ai: 1, optional: 0, field: null, fields: 0 }} />);
    expect(one).toContain("Pantara AI can do 1"); expect(one).not.toContain("Optional");
  });
  it("PlanCanvas puts Open project and Edit on the board in the head, beside the title", () => {
    const src = read("PlanCanvas.tsx");
    expect(src).toContain("tags: tagsOf(board.bricks)");
    expect(src).toMatch(/actions=\{<>[\s\S]*Open project[\s\S]*Edit on the board[\s\S]*<\/>\}/);
  });
});

describe("the model picker in the Studio's box (call 2026-11-26, 19:34 to 19:43)", () => {
  // @spec client call 2026-11-26 · 19:34 · the decent models, Opus and the others, unwired: Coming soon
  it("is there with no list set, naming the model in use, and offers the decent models it does not carry", () => {
    const html = renderToStaticMarkup(<ModelPick choices={[]} initial="" more fallback="claude-sonnet-5-5" />);
    expect(html).toContain("Model: Claude Sonnet 5.5");
    expect(nameOf("anthropic/claude-opus-5.5")).toBe("Claude Opus 5.5");
    expect(nameOf("claude-fable-5-1")).toBe("Claude Fable 5.1");
    expect(moreModels(["Claude Sonnet 5.5"]).map((m) => m.label)).toEqual(["Claude Opus", "Claude Haiku", "GPT", "Gemini"]);
    expect(moreModels(["Claude Sonnet 5.5", "Claude Opus 5.5", "DeepSeek V4 Pro"]).map((m) => m.label)).toEqual(["Claude Haiku", "GPT", "Gemini"]);
  });
  it("elsewhere (the project page's box) stays as it was: one model is no choice", () => {
    expect(renderToStaticMarkup(<ModelPick choices={[{ id: "a", label: "Claude Sonnet 5.5", times: 1 }]} initial="" />)).toBe("");
  });
  it("a model still to come is pressed to a Coming soon note and never kept: no cookie, no pick", () => {
    const src = read("ModelPick.tsx");
    expect(src).toMatch(/onClick=\{\(\) => setSoon\(s\.label\)\}/);
    expect(src).toContain(">Coming soon<");
  });
});

const card = (act: string) => renderToStaticMarkup(<ProposalCard id="00000000-0000-7000-8000-000000000001" act={act} tier="commit" title="Make the logo" lines={["Pantara AI makes it."]} initial={null} />);
describe("How many versions? (call 2026-11-26, 17:39 to 17:57)", () => {
  // @spec client call 2026-11-26 · 17:39 · how many copies should I make
  it("the making card asks it with 1, 3 and 5, and no other card does", () => {
    const html = card("studio.runAiWork");
    expect(html).toContain('aria-label="How many versions?"');
    for (const n of [1, 3, 5]) expect(html).toContain(`>${n}</button>`);
    expect(html).not.toContain("Coming soon"); // said only once pressed
    expect(card("studio.decompose")).not.toContain("How many versions?");
    expect(card("studio.changeAiWork")).not.toContain("How many versions?");
  });
});

describe("the wait, in the middle and bold (call 2026-11-26, 17:24 to 17:32, 26:17)", () => {
  it("the cut keeps its one line, bold and centred under its map", () => {
    const html = renderToStaticMarkup(<CutMap live status="Breaking it into jobs" />);
    expect(html).toMatch(/role="status" class="justify-self-center text-center text-\[14px\] font-bold text-ink">Breaking it into jobs…/);
    expect(html.match(/Breaking it into jobs/g)).toHaveLength(1);
    expect(html).not.toContain("cm-say");
  });
  it("the stage is the turning ring, the thinking mark and one bold line", () => {
    const html = renderToStaticMarkup(<WaitStage line="Opening it as a project" size="lg" />);
    expect(html).toContain('role="status"');
    expect(html).toContain("motion-safe:animate-[spin_2.4s_linear_infinite]");
    expect(html).toContain("mark-think");
    expect(html).toMatch(/<b class="[^"]*font-bold[^"]*">Opening it as a project<\/b>/);
  });
  it("a template opening and a piece opening wait in the middle, not on a blank screen or a toast with a pulsing dot", () => {
    expect(read("StudioChat.tsx")).toContain('<WaitStage line="Opening it as a project" size="lg" />');
    expect(read("WorkPanel.tsx")).toContain('<WaitStage line="Opening the piece"');
    expect(read("TemplateCards.tsx")).toContain("<WaitStage line={busy} />");
  });
});

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = path.join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.(tsx|css)$/.test(f) ? [p] : []; });
describe("no signal dots in the Studio (user 2026-11-27)", () => {
  it("no small round mark stands for a state in the Studio's files", () => {
    const dot = /\b(size-(1|1\.5|2|2\.5)|w-(1|1\.5|2|2\.5) h-(1|1\.5|2|2\.5)|h-(1|1\.5|2|2\.5) w-(1|1\.5|2|2\.5))\b[^"`]*\brounded-full\b|\brounded-full\b[^"`]*\b(size-(1|1\.5|2|2\.5)|w-(1|1\.5|2|2\.5) h-(1|1\.5|2|2\.5)|h-(1|1\.5|2|2\.5) w-(1|1\.5|2|2\.5))\b/;
    const found = [...files(UI), path.resolve(__dirname, "../../../app/(member)/studio/(list)/page.tsx")].filter((f) => dot.test(readFileSync(f, "utf8")) || /rounded-full[^"`]*animate-pulse/.test(readFileSync(f, "utf8")));
    expect(found.map((f) => path.relative(UI, f))).toEqual([]);
  });
});

// The project's chat made clear (owner 2026-11-28, screenshot of the project column): what the Studio looked at folded to one line, Pantara
// AI's jobs as one card with a line each and Make all, and no "What's next" label on the step it suggests.
import { Turn } from "../ui/TurnParts";
import { NextCard } from "../ui/board/NextCard";
import type { Part } from "@/core/agent/turns";
describe("a clear answer in the project's column (owner 2026-11-28)", () => {
  const ai = (n: number): Part => ({ type: "proposal", id: `00000000-0000-7000-8000-00000000000${n}`, act: "studio.runAiWork", tier: "commit", title: `Pantara AI makes job ${n} for 10 credits`, lines: [`A written report number ${n}.`, "One credit back if it fails."] });
  const tool = (line: string): Part => ({ type: "tool", name: "x", line, rows: 0, sources: [] });
  const turn = (parts: Part[]) => renderToStaticMarkup(<Turn t={{ id: "t", role: "assistant", body: "", parts }} threadId="th" latest proposals={{}} onChip={() => {}} busy={false} />);
  it("two or more of Pantara AI's jobs are one card: a line each with Make and Skip, Make all with the credits, no versions asked", () => {
    const html = turn([ai(2), ai(3), { type: "text", text: "Both are ready to make." }]);
    expect(html).toContain("Pantara AI can make 2 of these jobs");
    expect(html).toContain("Make all 2 · 20 credits");
    expect(html.match(/>Make<\/button>/g)).toHaveLength(2);
    expect(html.match(/>Skip<\/button>/g)).toHaveLength(2);
    expect(html).not.toContain("How many versions?");
    expect(html).not.toContain("One credit back"); // the fine print stays off the line
    expect(html).toContain("A written report number 2."); // what it makes leads the line
    expect(html).toContain("Job 2 · 10 credits");
    expect(turn([ai(2)])).toContain("How many versions?"); // one job alone keeps its own card
  });
  it("what the Studio looked at is one quiet line, the first thing and how many more", () => {
    const html = turn([tool("read the plan"), tool("checked 0 pieces Pantara AI made"), tool("read the project"), { type: "text", text: "Done." }]);
    expect(html).toContain("Read the plan and 2 more");
    expect(html).not.toContain("checked 0 pieces");
  });
  it("the suggested step is said as itself, never labelled what's next", () => {
    const html = renderToStaticMarkup(<NextCard part={{ type: "next", planId: "p", title: "Make the keyword report", why: "It shapes the rest.", go: { label: "Make it", say: "Make the keyword report" } }} onSay={() => {}} live />);
    expect(html).toContain("Make the keyword report");
    expect(html).not.toMatch(/What.{1,8}s next/);
  });
});

describe("what a search found, as cards (design/34 cycle 7)", () => {
  it("draws each with its picture, its own page in a new tab, its facts and note, the best marked; a result with no picture shows its site's letter", () => {
    const html = renderToStaticMarkup(<Turn t={{ id: "t", role: "assistant", body: "", parts: [{ type: "results", title: "Cafe premises in central London", best: 0, items: [
      { name: "Fitted unit, Farringdon", url: "https://example.com/l/1", host: "example.com", image: "/api/studio/img?u=x&s=y", facts: [{ label: "Rent", value: "£48,000 a year" }], note: "Fitted, late licence." },
      { name: "Deli, Mark Lane", url: "https://realla.co.uk/l/2", host: "realla.co.uk", image: null, facts: [], note: null },
    ] }] }} threadId="th" latest proposals={{}} onChip={() => {}} busy={false} />);
    expect(html).toContain('aria-label="Cafe premises in central London"');
    expect(html).toContain("2 found");
    expect(html).toContain('href="https://example.com/l/1" target="_blank" rel="noopener noreferrer"');
    expect(html).toContain('src="/api/studio/img?u=x&amp;s=y"');
    expect(html).toContain("★ Best match");
    expect(html).toContain("col-span-full"); // the best the whole row wide
    expect(html).toContain("£48,000 a year");
    expect(html).toContain(">r</span>"); // realla's letter where there is no picture
  });
});

import { ThreadRow } from "../ui/ThreadRow";
describe("a conversation still answering, from the sidebar (Xeeno 2026-11-28)", () => {
  const row = (running: boolean) => renderToStaticMarkup(<ThreadRow t={{ id: "t", title: "A 600-word guide", when: "now", state: "draft", running }} current={false} pinned={false} onGo={() => {}} onPin={() => {}} onDelete={() => {}} deleting={false} onCancelDelete={() => {}} onConfirmDelete={() => {}} />);
  it("says Answering… while its reply is being written, and its state again once done", () => {
    expect(row(true)).toContain("Answering…");
    expect(row(true)).not.toContain(">Draft<");
    expect(row(false)).not.toContain("Answering…");
  });
});
