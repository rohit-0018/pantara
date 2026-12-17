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
import { fitBox } from "../ui/ChatBox";
import type { PlanCard } from "@/core/agent/turns";

const UI = path.resolve(__dirname, "../ui");
const read = (f: string) => readFileSync(path.join(UI, f), "utf8");

describe("Insights and Business Analytics as House's two premium buttons (call 2026-11-26, 10:22 to 10:30, 16:30; user 2026-11-27)", () => {
  const css = read("sidebar.css").replace(/\/\*[\s\S]*?\*\//g, "");
  /** the innermost `selector { body }` blocks; a rule inside an @media reads as its own selector */
  const rules = (src: string) => [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1]!.trim(), body: m[2]! }));
  const rule = (sel: string, src = css) => rules(src).find((r) => r.sel === sel)?.body ?? "";
  /** what an at-rule's braces hold, its rules and all */
  const block = (head: string) => { const at = css.indexOf(head); if (at < 0) return ""; const open = css.indexOf("{", at); let depth = 0; for (let i = open; i < css.length; i++) { if (css[i] === "{") depth++; else if (css[i] === "}" && --depth === 0) return css.slice(open + 1, i); } return ""; };
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (c: number[]) => { const [r, g, b] = c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
  const contrast = (a: number[], b: number[]) => { const [hi, lo] = [lum(a), lum(b)].sort((x, z) => z - x); return (hi! + 0.05) / (lo! + 0.05); };
  const stops = (body: string) => /linear-gradient\([^)]*\)/.exec(body)?.[0].match(/#[0-9a-f]{6}/g) ?? [];

  // @spec client call 2026-11-26 · 10:26 · two buttons, Insights and Business Analytics, with a premium animation around them
  // @spec user 2026-11-27 · "it should look properly like a premium button"
  it("draws both pages as two premium buttons under House's word, each with its icon in a glass chip, its name and the arrow", () => {
    const html = renderToStaticMarkup(<HouseBox project={null} house />);
    expect(html).toMatch(/^<nav aria-label="House" /);
    expect(html).toContain('<span class="house-word">House</span>');
    expect(html).toContain(">Insights<"); expect(html).toContain(">Business Analytics<");
    expect(html).toContain('href="/studio/insights"'); expect(html).toContain('href="/studio/analytics"');
    expect(html.match(/<a [^>]*class="house-btn /g)).toHaveLength(2);
    expect(html.match(/class="house-chip"/g)).toHaveLength(2);
    // the pale panel, the dash round its edge and the breathing ring went with the badge look: the beams replace them
    expect(html).not.toMatch(/house-(badge|row|tile|box-edge|box-ring)/);
    const off = renderToStaticMarkup(<HouseBox project={null} house={false} />);
    expect(off).toContain(", not on your plan"); expect(off).toContain("Part of House.");
  });
  // @spec client call 2026-11-26 · 11:48 to 12:06 · it suggests the project you are in
  it("opens both on the project the Studio has open, else on their picker", () => {
    const html = renderToStaticMarkup(<HouseBox project="0194f0aa-1111-7000-8000-000000000001" house />);
    expect(html).toContain('href="/studio/insights?project=0194f0aa-1111-7000-8000-000000000001"');
    expect(html).toContain('href="/studio/analytics?project=0194f0aa-1111-7000-8000-000000000001"');
    expect(houseHref("analytics", null)).toBe("/studio/analytics");
  });
  // client 2026-11-30: the buttons wear House's own violet, the badge's, in both themes, with its dark words (they were a dark violet with
  // white words, after the controller check of 2026-11-27 found the old tiles dark on dark at night)
  it("is one violet button in both themes: dark words on its ground, a House word that reads, and a ground that stands off the night page", () => {
    const btn = rule(".house-btn");
    expect(btn).toMatch(/color: #241447;/);
    const ground = stops(btn);
    expect(ground.length).toBeGreaterThanOrEqual(2);
    for (const g of ground) expect(contrast(rgb("#241447"), rgb(g))).toBeGreaterThanOrEqual(4.5);
    // the grounds as globals.css sets them, the darkest each theme puts under the column (its sunk well)
    const g = readFileSync(path.resolve(__dirname, "../../../app/globals.css"), "utf8");
    const nightTokens = /\.night, \[data-night\] \{([^}]*--color-sunk[^}]*)\}/.exec(g)?.[1] ?? "";
    const token = (src: string, name: string) => new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(src)?.[1] ?? "";
    const daySunk = token(g, "--color-sunk"), nightSunk = token(nightTokens, "--color-sunk");
    expect(daySunk && nightSunk).toBeTruthy();
    const word = rule(".house-word"), wordNight = rule(":is(.night, [data-night]) .house-word");
    expect(word).toMatch(/color: transparent;/); expect(word).toMatch(/-webkit-background-clip: text;/); expect(word).toMatch(/[^-]background-clip: text;/);
    expect(stops(word).length).toBeGreaterThanOrEqual(2); expect(stops(wordNight).length).toBeGreaterThanOrEqual(2);
    for (const s of stops(word)) expect(contrast(rgb(s), rgb(daySunk))).toBeGreaterThanOrEqual(4.5);
    for (const s of stops(wordNight)) expect(contrast(rgb(s), rgb(nightSunk))).toBeGreaterThanOrEqual(4.5);
    // at night the light ground is its own edge on the dark page, 3:1 or more at its deepest stop (WCAG 1.4.11, a control's edge)
    expect(contrast(rgb(ground[ground.length - 1]!), rgb(nightSunk))).toBeGreaterThanOrEqual(3);
  });
  // @spec user 2026-11-27 · a beam of light round each button's border (Magic UI's Border Beam, React Bits' Star Border), a shine on hover
  it("runs a beam round each border on a registered angle, the two out of step; a hover or a focus sweeps a shine once; reduced motion stills both", () => {
    expect(css).toMatch(/@property --house-beam \{ syntax: "<angle>"; inherits: false; initial-value: 0deg; \}/);
    expect(css).toMatch(/@keyframes house-beam \{ to \{ --house-beam: 360deg; \} \}/);
    const beam = rule(".house-btn::before");
    expect(beam).toMatch(/conic-gradient\(from var\(--house-beam\)/);
    expect(beam).toMatch(/-webkit-mask-composite: xor;/); expect(beam).toMatch(/[^-]mask-composite: exclude;/);
    const turn = Number(/animation: house-beam ([\d.]+)s linear infinite/.exec(beam)?.[1]);
    expect(turn).toBeGreaterThanOrEqual(4); expect(turn).toBeLessThanOrEqual(6);
    expect(rule(".house-btn:nth-child(2)::before")).toMatch(/animation-delay: -[\d.]+s;/);
    expect(rule(".house-btn:hover::after, .house-btn:focus-visible::after")).toMatch(/transform: translateX\(100%\)/);
    // the button under the cursor never moves (house rule 2026-10-29): only its shine travels
    const moved = rules(css).filter((r) => r.sel.split(",").some((s) => /:(hover|focus-visible)$/.test(s.trim())) && /\b(transform|translate|scale)\s*:/.test(r.body));
    expect(moved.map((r) => r.sel)).toEqual([]);
    const still = block("@media (prefers-reduced-motion: reduce)");
    expect(rule(".house-btn::before", still)).toMatch(/animation: none;/);
    expect(rule(".house-btn::before", still)).toMatch(/background: rgb\(/); // a still ring all round, not a beam stopped on one side
    expect(rule(".house-btn::after", still)).toMatch(/display: none;/);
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

describe("every chat box is the Studio's (user 2026-11-28: the project's box \"is not the standard input we use consistently\")", () => {
  it("one line that grows to 220px, the Studio's type size, and the Studio's send: clear until there is something to send", () => {
    const box = read("ChatBox.tsx"), studio = read("StudioChat.tsx");
    expect(box).toContain("b.style.height = `${Math.min(h, 220)}px`");
    for (const src of [box, studio]) {
      expect(src).toMatch(/fitBox\((b|box\.current)\)/); // one sizing for both: the words, or the placeholder while empty
      expect(src).toContain("w-full resize-none bg-transparent text-[15px] leading-[1.5] text-ink");
      expect(src).toContain("disabled:bg-transparent disabled:text-ink-3 disabled:active:scale-100");
      expect(src).toContain("motion-safe:group-enabled:group-hover:translate-x-[3px]");
    }
    expect(box).not.toContain("disabled:bg-sunk");
    expect(box).toMatch(/rows = 1,/);
    expect(readFileSync(path.join(__dirname, "../../projects/ui/AskStudio.tsx"), "utf8")).not.toMatch(/<ChatBox [^\n]*rows=\{/); // the project's box keeps the one line
  });

  it("an empty box is as tall as its placeholder, so a narrow column never shows a scrollbar beside it", () => {
    const b = { value: "", placeholder: "Ask about this project, or tell it what to change", style: { height: "" } } as unknown as HTMLTextAreaElement;
    Object.defineProperty(b, "scrollHeight", { get: () => (b.value ? 52 : 26) }); // the placeholder wraps to two lines in a narrow column
    fitBox(b);
    expect([b.style.height, b.value]).toEqual(["52px", ""]); // measured with the placeholder in it, then handed back empty
    const typed = { value: "x".repeat(4000), placeholder: "", style: { height: "" }, scrollHeight: 900 } as unknown as HTMLTextAreaElement;
    fitBox(typed);
    expect(typed.style.height).toBe("220px");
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
  it("PlanCanvas puts Make it a project and Edit on the board in the head, beside the title", () => {
    const src = read("PlanCanvas.tsx");
    expect(src).toContain("tags: tagsOf(board.bricks)");
    expect(src).toMatch(/actions=\{<>[\s\S]*Make it a project[\s\S]*Edit on the board[\s\S]*<\/>\}/);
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

const LOGO = { quoteId: "00000000-0000-7000-8000-0000000000aa", n: 3 };
const card = (act: string, versions: typeof LOGO | null = LOGO) => renderToStaticMarkup(<ProposalCard id="00000000-0000-7000-8000-000000000001" act={act} tier="commit" title="Make the logo" lines={["Pantara AI makes it."]} initial={null} versions={versions ?? undefined} />);
describe("How many versions? (call 2026-11-26, 17:39 to 17:57)", () => {
  // @spec client call 2026-11-26 · 17:39 · how many copies should I make
  it("a new logo's making card asks it with 1, 3 and 5, three picked, at the same price; no other card does", () => {
    const html = card("studio.runAiWork");
    expect(html).toContain('aria-label="How many versions?"');
    for (const n of [1, 3, 5]) expect(html).toContain(`>${n}</button>`);
    expect(html).toContain('aria-pressed="true"'); expect(html).toContain("Same price");
    expect(html).not.toContain("Coming soon"); // it works now (studio.setAiVersions)
    expect(card("studio.runAiWork", null)).not.toContain("How many versions?"); // a report is one piece
    expect(card("studio.decompose")).not.toContain("How many versions?");
    expect(card("studio.changeAiWork")).not.toContain("How many versions?");
  });
});

describe("the recommended model on a making card (client 2026-12-02)", () => {
  // @spec client chat 2026-12-02 · it should give recommended model
  it("keeps the Recommended line under what it makes, and drops the refund line", () => {
    const html = renderToStaticMarkup(<ProposalCard id="00000000-0000-7000-8000-000000000002" act="studio.runAiWork" tier="commit" title="Pantara AI makes job 1 for 25 credits"
      lines={["A one-page website.", "Recommended: Claude Opus 5.5. Builds the most polished, faithful pages. Made with it.", "Credits come back if it fails."]} initial={null} />);
    expect(html).toContain("Recommended: Claude Opus 5.5"); expect(html).not.toContain("come back if it fails");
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
    // a switch's knob is the control itself, not a dot for a state (owner 2026-12-05: the round knob on Best quality)
    const read = (f: string) => readFileSync(f, "utf8").replace(/"[^"`]*\bswitch-knob\b[^"`]*"|`[^`]*\bswitch-knob\b[^`]*`/g, "");
    const found = [...files(UI), path.resolve(__dirname, "../../../app/(member)/studio/(list)/page.tsx")].filter((f) => dot.test(read(f)) || /rounded-full[^"`]*animate-pulse/.test(read(f)));
    expect(found.map((f) => path.relative(UI, f))).toEqual([]);
  });
});

// The project's chat made clear (owner 2026-11-28, screenshot of the project column): what the Studio looked at folded to one line, Pantara
// AI's jobs as one card with a line each and Make all, and no "What's next" label on the step it suggests.
import { Turn, modelOnly } from "../ui/TurnParts";
import { NextCard } from "../ui/board/NextCard";
import type { Part } from "@/core/agent/turns";
describe("a clear answer in the project's column (owner 2026-11-28)", () => {
  const ai = (n: number): Part => ({ type: "proposal", id: `00000000-0000-7000-8000-00000000000${n}`, act: "studio.runAiWork", tier: "commit", title: `Pantara AI makes job ${n} for 10 credits`, lines: [`A written report number ${n}.`, "One credit back if it fails."] });
  const tool = (line: string): Part => ({ type: "tool", name: "x", line, rows: 0, sources: [] });
  const turn = (parts: Part[]) => renderToStaticMarkup(<Turn t={{ id: "t", role: "assistant", body: "", parts }} threadId="th" latest proposals={{}} onChip={() => {}} busy={false} />);
  it("two or more of Pantara AI's jobs are one card: a line each with Make and Skip, Make all with the credits, no versions asked", () => {
    const html = turn([ai(2), ai(3), { type: "text", text: "Both are ready to make." }]);
    expect(html).toContain("Ready to make");
    expect(html.replace(/<[^>]+>/g, "")).toContain("Make all 2· 20 credits");
    expect(html.match(/>Make<\/button>/g)).toHaveLength(2);
    expect(html.match(/>Skip<\/button>/g)).toHaveLength(2);
    expect(html).not.toContain("How many versions?");
    expect(html).not.toContain("One credit back"); // the fine print stays off the line
    expect(html).toContain(">Written report number 2<"); // its short name leads the line (owner 2026-12-05)
    expect(html).toContain("A written report number 2."); // what it makes, on one line under it
    expect(html).toContain(">10 credits<");
    expect(html).not.toContain("Job 2");
    expect(turn([{ ...ai(2), versions: LOGO } as Part])).toContain("How many versions?"); // one job alone keeps its own card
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

// Kirill 2026-12-01: two red cards in the thread were the server's words to the model ("Do not ask again: quote the piece now
// (studio_quoteAiWork ...)", "Cut the other goal as its own plan with studio_decompose"); the thread never draws a refusal like that
describe("a refusal written for the model is never drawn (Kirill 2026-12-01)", () => {
  const turn = (parts: Part[]) => renderToStaticMarkup(<Turn t={{ id: "t", role: "assistant", body: "", parts }} threadId="th" latest proposals={{}} onChip={() => {}} busy={false} />);
  const did = (says: string, ok = false): Part => ({ type: "did", act: "studio_editRows", says, ok });
  it("hides a refusal that names a tool or speaks of the member, and keeps one written to the member", () => {
    const html = turn([{ type: "text", text: "The launch plan is three jobs." },
      did("You already asked this piece's questions and the member answered. Do not ask again: quote the piece now (studio_quoteAiWork, or studio_makePiece first)."),
      did("That plan is one piece Pantara AI makes on its own: nothing is added to it. Cut the other goal as its own plan with studio_decompose."),
      did("Only an owner can post jobs for this company.")]);
    expect(html).toContain("The launch plan is three jobs.");
    expect(html).not.toMatch(/studio_quoteAiWork|studio_decompose|the member answered/);
    expect(html).toContain("Only an owner can post jobs for this company.");
    expect(modelOnly(did("Cut it with studio_decompose."))).toBe(true);
    expect(modelOnly(did("Done with studio_decompose.", true))).toBe(false); // only a refusal is hidden
  });
});

import { BoardSummary } from "../ui/board/BoardSummary";
describe("a budget in another currency (QA 2026-12-12 #49)", () => {
  const apart = { minor: "80000000", currency: "INR", over: false, totalMinor: "0", unpriced: 3, apart: "GBP" };
  it("the head and the strip say it is not compared, never within it or so far", () => {
    const h = renderToStaticMarkup(<CanvasHead b={head({ budget: apart })} />);
    expect(h).toContain("INR 800,000 budget, not compared"); expect(h).not.toMatch(/within|so far ·/i);
    const s = renderToStaticMarkup(<BoardSummary board={{ total: 3, ready: 0, cost: "", weeks: 4, unpriced: [], posted: 0, roughWeeks: false, budget: apart } as never} compact />);
    expect(s).toContain("Budget INR 800,000 · work priced in GBP, not compared"); expect(s).not.toMatch(/Within your|so far/);
  });
});
