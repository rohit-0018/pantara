// A template's questions read the founder's own words first (Checklist 26) and ask about five (Checklist 27): where and the budget they said
// are not asked, a template question their words settle is answered, five of the rest are asked (where and the budget first when not said),
// and any past five keep the template as written, shown in the review as assumed with Change.
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { STARTER_QUESTIONS } from "../../../../db/seed/system/cut-starter-questions";
import { stepsFor, fitFlow, budgetOf, answerLabel, requestOf, BUDGET } from "../ui/templates/flow";
import { TemplateFlow } from "../ui/templates/TemplateFlow";
import type { TemplateCard } from "../ui/templates/shape";
import { founderFacts } from "@/modules/agent/founder";

const cafe = { questions: STARTER_QUESTIONS["starter-cafe"]! } as unknown as Pick<TemplateCard, "questions">;
const steps = stepsFor(cafe);
const said = founderFacts("I want to open a café in Hackney. I have £20k in savings and can give it 20 hours a week, hands-off ideally.");
const card = { ...cafe, label: "starter-cafe", title: "Open a coffee shop", scene: "cafe", field: { name: "Food", solid: "#123456", deep: "#000000" } } as unknown as TemplateCard;

describe("a template's questions and the founder's words (Checklist 26, 27)", () => {
  // @spec Checklist 26 · template questions skip anything already answered
  it("answers where, the budget, how it is paid for and who serves from the founder's words, and asks the other four", () => {
    expect(steps).toHaveLength(8); // six of the café's own, then where and the budget
    const fit = fitFlow(steps, said);
    expect(fit.answers).toMatchObject({ "g.place": "Hackney", "g.budget": "20000", funding: "own", team: expect.any(String) });
    expect(steps.find((s) => s.id === "team")!.options.find((o) => o.value === fit.answers.team)!.label).toMatch(/hire/i);
    expect(steps.find((s) => s.id === "funding")!.options.find((o) => o.value === fit.answers.funding)!.label).toBe("All my own money");
    expect(fit.asked.map((i) => steps[i]!.id)).toEqual(["have", "unit", "food", "outside"]);
    expect(Object.entries(fit.from).filter(([, v]) => v === "said").map(([k]) => k).sort()).toEqual(["funding", "g.budget", "g.place", "team"]);
    expect(requestOf(steps, fit.answers)).toMatchObject({ place: "Hackney", budget: 20000 });
    expect(answerLabel(BUDGET, "20000")).toBe("£20,000");
    expect(budgetOf("€15,000 (savings)")).toBe(15000);
  });

  // @spec Checklist 27 · no more than about five questions; go with what is usual for the rest
  it("asks five at most: where and the budget first when not said, the template as written for the rest", () => {
    const fit = fitFlow(steps);
    expect(fit.asked).toHaveLength(5);
    expect(fit.asked.map((i) => steps[i]!.id)).toEqual(["have", "funding", "unit", "g.place", "g.budget"]);
    expect(Object.entries(fit.from).filter(([, v]) => v === "assumed").map(([k]) => k)).toEqual(["food", "outside", "team"]);
    expect(fit.answers.food).toBe(steps.find((s) => s.id === "food")!.options[0]!.value); // the template as written
  });

  it("opens on the first question it asks, counting only the asked steps", () => {
    const h = renderToStaticMarkup(<TemplateFlow card={card} price={10} ai={false} why={null} onClose={() => {}} onBuild={() => {}} known={said} />);
    expect(h).toContain("What do you already have?");
    expect(h).toContain("Step 1 of 5");
    expect(h).not.toContain("Where will it be?");
    expect(renderToStaticMarkup(<TemplateFlow card={card} price={10} ai={false} why={null} onClose={() => {}} onBuild={() => {}} />)).toContain("Step 1 of 6");
  });
});
