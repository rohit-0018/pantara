// @spec Checklist 33 — "One chat, on every page. The Studio, the project, each plan and the Market all use the same Pantara AI chat, with the
// same memory and look as the main chat, including its usage meter. The owner can ask about whatever is on the screen. The chat knows what has
// already happened in the project. If the website already exists, it offers to improve it, not build it again. 'Best quality' is on by default.
// One credit meter replaces asking for credits on every message."
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/market" }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { bestSwitch } from "@/core/engine/models";
import { ContextParts, creditsLine } from "../ui/ContextRing";
import { StudioDock } from "../ui/StudioDock";
import { AskPantara } from "@/ui/AskPantara";
import { PROJECT_STATE_LINE } from "../loop";
import { projectStateFor, websiteOf } from "@/modules/projects/queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const ROOT = path.resolve(__dirname, "../../../..");
const read = (f: string) => readFileSync(path.join(ROOT, f), "utf8");
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;|&rsquo;/g, "'").replace(/\s+/g, " ");
const METER = { used: 4000, window: 200000, share: 0.02, earlier: 0, model: "claude-sonnet" };

describe("one credit meter (Checklist 33)", () => {
  it("says what is left this month and what a message costs once, in the meter, instead of beside every message", () => {
    expect(creditsLine({ left: 1240, turn: 1 })).toBe("1,240 credits left this month · a message costs 1 credit, nothing when it cannot answer");
    expect(creditsLine({ left: 1, turn: 0 })).toBe("1 credit left this month · messages here are free");
    const html = text(renderToStaticMarkup(<ContextParts meter={METER} credits={{ left: 300, turn: 2 }} />));
    expect(html).toContain("Pantara AI context");
    expect(html).toContain("300 credits left this month · a message costs 2 credits");
    expect(text(renderToStaticMarkup(<ContextParts meter={METER} />))).not.toContain("credits left");
  });

  it("is in every chat from the first word: the Dock on any page draws the same chat with its meter and the credits in it", () => {
    const html = renderToStaticMarkup(<StudioDock page={{ path: "/market", name: "the Market" }} cost={{ turn: 1, doc: 3, cut: 5, balance: 420 }} gate={{ ok: true }} />);
    expect(html).toMatch(/aria-label="About \d+% of Pantara AI&#x27;s context used[^"]*420 credits left this month · a message costs 1 credit/);
    expect(text(html)).toContain("Ask about the Market");
    // a page's own conversation (a plan's) opens where it left off, with no starter asks over it
    const thread = { id: uuidv7(), turns: [{ id: "t1", role: "member" as const, body: "Cut me a plan for a bakery", parts: [] }, { id: "t2", role: "assistant" as const, body: "Here is the plan for your bakery.", parts: [{ type: "text" as const, text: "Here is the plan for your bakery." }] }], proposals: {} };
    const on = text(renderToStaticMarkup(<StudioDock page={{ path: "/studio/x", name: "this plan" }} cost={{ turn: 1, doc: 3, cut: 5, balance: 9 }} gate={{ ok: true }} thread={thread} />));
    expect(on).toContain("Here is the plan for your bakery.");
    expect(on).not.toContain("What is waiting on me?");
  });

  it("the main Studio, the project and the Dock all give the chat the balance; the chat keeps it from each turn's own count", () => {
    const chat = read("src/modules/agent/ui/StudioChat.tsx");
    expect(chat).toMatch(/setCreditsLeft\(data\.balance\)/);
    expect(chat).toMatch(/credits=\{creditsLeft === null \? null : \{ left: creditsLeft, turn: turnCost \}\}/);
    expect(read("src/app/(member)/projects/[code]/page.tsx")).toMatch(/balance: q\.balance/);
    expect(read("src/app/_actions/agent.ts")).toMatch(/balance: q\.balance/);
  });
});

describe("the chat on every page (Checklist 33)", () => {
  it("a door to it in the bar for one who may act for a company, and the plan page opens it on the plan's own conversation", () => {
    const html = renderToStaticMarkup(<AskPantara />);
    expect(html).toContain("aria-label=\"Ask Pantara AI about this page\"");
    expect(text(html)).toContain("Ask Pantara AI");
    expect(read("src/ui/Shell.tsx")).toMatch(/inCompany && allowed\(actor, "company\.act", null\)\.ok && <AskPantara \/>/);
    expect(read("src/app/(member)/studio/[id]/page.tsx")).toMatch(/data-dock-thread=\{thread\?\.id\} data-dock-name="this plan"/);
    expect(read("src/modules/assistant/ui/Dock.tsx")).toMatch(/dockStudioAction\(want\)/);
  });

  it("'Best quality' is on by default", () => {
    expect(read("db/migrations/0126_person_best_quality.up.sql")).toMatch(/best_quality boolean not null default true/);
    expect(bestSwitch(undefined)).not.toBe(false);
  });
});

describe("the chat knows the business's website (Checklist 33)", () => {
  it("reads it from the business's profile, its references, else the site its weekly check watches", () => {
    expect(websiteOf({ business_profile: { website: "https://crumb.example" }, reference_links: ["https://other.example"] })).toBe("https://crumb.example");
    expect(websiteOf({ business_profile: null, reference_links: ["notes", "https://other.example/menu"] })).toBe("https://other.example/menu");
    expect(websiteOf({ business_profile: null, reference_links: [] }, "https://watched.example")).toBe("https://watched.example");
    expect(websiteOf({ business_profile: null, reference_links: [] })).toBeNull();
  });

  it("a project's chat is told the website exists, and to offer to improve it, never to build it again", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const id = uuidv7();
    await db().insertInto("projects").values({ id, code: `P-W${id.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: co.id, title: "Crumb bakery", objective: "Grow the bakery", reference_links: JSON.stringify(["https://crumb.example"]) } as never).execute();
    expect(await projectStateFor(id, actor)).toContain("The business's website already exists: https://crumb.example");
    expect(PROJECT_STATE_LINE).toMatch(/website already exists, offer to improve that website .* never to build a new one/);
  });
});
