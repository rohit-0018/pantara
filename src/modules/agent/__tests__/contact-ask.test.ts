// @spec owner 2026-12-03 · a real website never shows a made-up email: the Studio asks for the business's email and phone
import { describe, it, expect } from "vitest";
import { withContact, CONTACT_ASK } from "../catalogue";
import { PIECE_ASKS } from "../loop";

const asked = [{ q: "What look should the site have?", options: ["Warm", "Bold"], multi: false }];
const qs = (out: unknown) => (out as { q: string }[]).map((x) => x.q);

describe("a website asks for its contact details", () => {
  it("adds the email and phone question to a website's first round", () => {
    expect(qs(withContact(asked, [], ["Make me a logo and a website for my bike shop"]))).toEqual(["What look should the site have?", CONTACT_ASK]);
  });
  it("does not ask when the member gave an email or phone, asked it already, or wants no website", () => {
    expect(qs(withContact(asked, [], ["Make me a website, email us at hi@spoke.in"]))).not.toContain(CONTACT_ASK);
    expect(qs(withContact(asked, [], ["Make me a website, call +91 98450 12345"]))).not.toContain(CONTACT_ASK);
    expect(qs(withContact([...asked, { q: "Which email should the site use?", options: ["a", "b"] }], [], ["Make me a website"]))).toHaveLength(2);
    expect(qs(withContact(asked, [{ role: "assistant", parts: [{ type: "ask", questions: [{ q: CONTACT_ASK }] }] }], ["Make me a website"]))).not.toContain(CONTACT_ASK);
    expect(qs(withContact(asked, [], ["Make me a logo for my bike shop"]))).not.toContain(CONTACT_ASK);
  });
  it("tells the model never to make the details up", () => {
    expect(PIECE_ASKS).toContain("a website always asks which email and phone visitors should use");
    expect(PIECE_ASKS).not.toContain("placeholders instead of asking");
  });
});
