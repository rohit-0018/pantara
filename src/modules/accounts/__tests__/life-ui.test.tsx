// Pantara Life on screen (Checklist 82-83, design/58): one question at a time with its place in six, Skip and Skip the rest; someone's
// card says looking tells no one; plain words throughout.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("@/app/_actions/life", () => ({ answerLifeAction: async () => null, saveLifeAction: async () => null, draftLifeAction: async () => null, setCofoundingAction: async () => null, postLifeAction: async () => null, askIntroAction: async () => null, setWorkCardAction: async () => null, addOfferAction: async () => null, removeOfferAction: async () => null }));
vi.mock("@/ui/ActForm", () => ({ ActForm: ({ submit, children }: { submit: string; children: React.ReactNode }) => <form><button>{submit}</button>{children}</form> }));

import { LifeQuestions, TheirCard } from "../ui/life/Life";
import type { MyLife } from "../life-queries";

const blank = { line: null, lookingFor: [], introTo: null, building: null, joinSomething: false, offer: null, commit: { hours: null, from: null, money: null, wouldMove: null },
  style: { pace: null, risk: null, setting: null, roles: [] }, hobbies: [], causes: [], sports: [], places: [], cofounding: false, investments: [] };
const life = (next: MyLife["next"], answered: MyLife["answered"] = []): MyLife => ({ card: blank, shown: {} as MyLife["shown"], posted: false, postedAt: null, askedAt: null, answered, draftedAt: null, next });
const plain = (html: string) => expect(html).not.toMatch(/\b(LLM|model|prompt|undefined|null)\b/);

describe("the first-time questions", () => {
  // @spec Checklist 83 · at most six questions, each skippable
  it("starts at the first question with Skip and Skip the rest", () => {
    const html = renderToStaticMarkup(<LifeQuestions life={null} />);
    expect(html).toContain("Question 1 of 6");
    expect(html).toContain('value="looking"');
    expect(html).toContain(">Skip<");
    expect(html).toContain(">Skip the rest<");
    expect(html).toContain(">Next<");
    plain(html);
  });
  it("ends on the sixth with Finish and no Skip the rest", () => {
    const html = renderToStaticMarkup(<LifeQuestions life={life("outside", ["looking", "building", "offer", "commit", "style"])} />);
    expect(html).toContain("Question 6 of 6");
    expect(html).toContain(">Finish<");
    expect(html).not.toContain("Skip the rest");
  });
});

describe("someone's card", () => {
  it("offers an introduction and says looking tells no one", () => {
    const html = renderToStaticMarkup(<TheirCard life={{ personId: "p1", name: "Eve", picture: null, card: { ...blank, building: "A clinic" }, lines: ["building"], mine: false, workHref: "/record/eve/people/p1",
      trust: { identity: true, company: { id: "c1", name: "Eve Co", handle: "eve" }, score: 61, badges: { identity: true, accreditedRaiser: false, investor: null } } }} />);
    expect(html).toContain("A clinic");
    expect(html).toContain("Ask for an introduction");
    expect(html).toContain("Looking at a card never tells its owner");
    expect(html).toContain('href="/record/eve/people/p1"');
    plain(html);
  });
});
