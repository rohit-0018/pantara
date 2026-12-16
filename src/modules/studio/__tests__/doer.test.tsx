// @spec Checklist 29 — every brick says who does it, and why: Pantara AI, a person or the owner (items 17–23); jobs only the owner can do
// are never posted; legal or regulated documents become "AI drafts, then a professional checks and signs".
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }), usePathname: () => "/" }));
import { aiMode, aiReason } from "@/core/engine/cut";
import { doerOf } from "../doer";
import { boardOf } from "../board";
import { BrickBody } from "@/modules/agent/ui/BrickParts";
import { brickExtras } from "@/modules/projects/ui/brick/extras";

const row = (seq: number, title: string, o: Record<string, unknown> = {}) => ({ seq, title, fieldId: "DS", typeCode: null, dependsOn: [] as number[], ...o });
const DOC = { kind: "document", what: null, aiHours: null, marketWeeks: null };

describe("who does each job, and why (Checklist 29)", () => {
  it("keeps the switch's own decision and gives its reason from the same checks", () => {
    for (const [field, title] of [["DS", "Logo and brand look"], ["FE", "Online shop with checkout"], ["CT", "Shop fit-out"], ["LE", "Draft the terms and privacy notice"], ["GN", "Open a business bank account"], ["FE", "Check the website's forms"]] as const)
      expect(aiReason(field, title).mode).toBe(aiMode(field, title));
    expect(aiReason("CT", "Shop fit-out").why).toBe("Trades work is done on site by a tradesperson.");
    expect(aiReason("FE", "Online shop with checkout")).toMatchObject({ mode: "preview", why: expect.stringContaining("a developer builds it") });
  });

  it("says Pantara AI drafts a legal document and names the solicitor's job that checks and signs it, and that job names the draft", () => {
    const rows = [row(1, "Draft the terms and privacy notice", { fieldId: "LE", by: "ai", ai: DOC }), row(2, "Check and sign the legal documents", { fieldId: "LE", dependsOn: [1] })];
    expect(doerOf(rows[0]!, rows, { licence: "sra" })).toEqual({ who: "ai", label: "Pantara AI drafts it", why: "A legal document: Pantara AI drafts it, then a solicitor checks and signs it (job 2)." });
    expect(doerOf(rows[1]!, rows, { licence: "sra" })).toEqual({ who: "professional", label: "A licensed professional", why: "A solicitor checks and signs what Pantara AI drafted (job 1); only a company with a confirmed SRA licence can take it." });
  });

  it("puts the owner's own act on their to-do list, never the market, and says why", () => {
    const d = doerOf(row(1, "Open a business bank account", { fieldId: "GN", by: "you" }), []);
    expect(d).toMatchObject({ who: "owner", label: "You" });
    expect(d.why).toMatch(/^Only the owner can do this.*never posted to the Market; Pantara AI gets the forms and links ready\.$/);
  });

  it("says why a job goes to a person, and when the member chose the market over Pantara AI", () => {
    expect(doerOf(row(1, "Shop fit-out", { fieldId: "CT" }), [])).toEqual({ who: "market", label: "A person on the Market", why: "Trades work is done on site by a tradesperson." });
    expect(doerOf(row(1, "Logo and brand look", { by: "market", ai: { kind: "logo concept" } }), [])).toMatchObject({ who: "market", why: "You put it on the Market; Pantara AI could make it for credits instead." });
    expect(doerOf(row(1, "Logo and brand look", { by: "ai", ai: { kind: "logo concept" } }), [])).toMatchObject({ who: "ai", label: "Pantara AI", why: "Brand and logo work Pantara AI makes for credits." });
    expect(doerOf(row(1, "Online shop with checkout", { fieldId: "FE", by: "ai", ai: { kind: "website preview" } }), [])).toMatchObject({ who: "market", label: "A developer on the Market" });
    expect(doerOf(row(1, "Seed round", { fieldId: "CP" }), [])).toMatchObject({ who: "investors" });
    expect(doerOf(row(1, "Smart contract audit", { fieldId: "SC" }), [], { licence: "audit-firm" }).why).toBe("A security audit is signed by an audit firm that answers for its findings. Only a company with a confirmed audit firm licence can take it.");
  });

  it("every job on the board carries its doer, and an opened job shows it", () => {
    const rows = [row(1, "Shop fit-out", { fieldId: "CT", price: 500000n, currency: "GBP", criteria: ["Done"] }), row(2, "Open a business bank account", { fieldId: "GN", by: "you", price: null, currency: "GBP", criteria: ["Open"] })];
    const b = boardOf({ id: "p", objective: "Open a cafe", state: "draft", updated_at: new Date(0), rows, estimate: {} } as never, {}, {});
    expect(b.bricks.map((x) => x.doer?.who)).toEqual(["market", "owner"]);
    const html = renderToStaticMarkup(<BrickBody r={{ ...b.bricks[0]!, price: 500000n }} after={[]} unlocks={[]} />);
    expect(html).toContain("Who does it");
    expect(html).toContain("A person on the Market");
    expect(html).toContain("Trades work is done on site by a tradesperson.");
    // the project page's job panel reads it too, for a brick not posted yet (live 2026-12-16: the map's panel and the plan editor did not show it)
    const x = brickExtras({ jobs: [] }, [{ planId: "p", at: "", done: [], market: [], bricks: b.bricks.map((k) => ({ ...k, jobState: null, jobCode: null })) }], {}, {});
    expect(x["p:2"]!.doer).toEqual({ label: "You", why: b.bricks[1]!.doer!.why });
  });
});
