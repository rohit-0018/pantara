// The pure parts of Contacts (design/42): handles in one shape, what a note mentions, imports, reply links, Engage next and Where you fit.
import { describe, it, expect } from "vitest";
import { normalise, handlesIn, parseImport, replyLink, csvRows } from "../handles";
import { engage } from "../engage";
import { fitsOf } from "../verticals";

describe("handles", () => {
  it("writes each channel in one shape and refuses what cannot be one", () => {
    // @spec design/42 C2
    expect(normalise("x", "https://twitter.com/Jack?lang=en")).toBe("jack");
    expect(normalise("telegram", "t.me/Durov")).toBe("durov");
    expect(normalise("linkedin", "https://uk.linkedin.com/in/Reid-Hoffman/")).toBe("reid-hoffman");
    expect(normalise("whatsapp", "https://wa.me/447700900123")).toBe("447700900123");
    expect(normalise("phone", "+44 (0)20 7946-0958")).toBe("4402079460958");
    expect(normalise("substack", "https://noahpinion.substack.com/p/x")).toBe("noahpinion");
    expect(normalise("web", "https://www.Stripe.com/pricing")).toBe("stripe.com");
    expect(normalise("email", "nope")).toBeNull();
    expect(normalise("phone", "12")).toBeNull();
  });

  it("finds handles in a note, and an @handle only on a line that names its channel", () => {
    // @spec design/42 C5
    const f = handlesIn("Lunch with Sam (sam@co.io)\nTwitter: @samcodes\nmet @someone at the bar\nwhatsapp +44 7700 900123\nhttps://instagram.com/sam.pics");
    expect(f).toEqual(expect.arrayContaining([{ channel: "email", value: "sam@co.io" }, { channel: "x", value: "samcodes" }, { channel: "whatsapp", value: "447700900123" }, { channel: "instagram", value: "sam.pics" }]));
    expect(f.some((h) => h.value === "someone")).toBe(false);
  });

  it("reads Google's CSV, a quoted CSV, and a pasted list", () => {
    // @spec design/42 C2
    expect(csvRows('a,"b ""c""",d\n1,"x\ny",3')).toEqual([["a", 'b "c"', "d"], ["1", "x\ny", "3"]]);
    const g = parseImport('First Name,Last Name,E-mail 1 - Value,Phone 1 - Value,Organization 1 - Name,Organization 1 - Title\nMarie,Curie,marie@radium.fr,+33 1 23 45 67 89,Radium Institute,Director');
    expect(g.format).toBe("csv");
    expect(g.rows[0]).toMatchObject({ name: "Marie Curie", org: "Radium Institute", headline: "Director" });
    expect(g.rows[0]!.handles.map((h) => h.channel).sort()).toEqual(["email", "phone"]);
    const l = parseImport("Ada Lovelace <ada@engine.org>\nCharles Babbage, charles@engine.org, +44 7700 900999");
    expect(l.format).toBe("list");
    expect(l.rows.map((r) => r.name)).toEqual(["Ada Lovelace", "Charles Babbage"]);
    expect(l.rows[1]!.handles.length).toBe(2);
  });

  it("opens each channel with the words in it where the channel allows", () => {
    // @spec design/42 C6
    expect(replyLink("whatsapp", "447700900123", "Hi there")).toEqual({ href: "https://wa.me/447700900123?text=Hi%20there", carries: true });
    expect(replyLink("email", "a@b.co", "Yes")!.href).toBe("mailto:a@b.co?body=Yes");
    expect(replyLink("linkedin", "reid", "Hi")!.carries).toBe(false);
    expect(replyLink("x", null, "Hi")).toBeNull();
  });
});

// review of PR #57: one bad cell never fails a whole import, and a name holding "phone" is kept whole
describe("handles that cannot be stored", () => {
  it("refuses a handle over 200 characters and a bad %-escape, and keeps 'Persephone' whole", () => {
    expect(normalise("email", `${"a".repeat(250)}@x.com`)).toBeNull();
    expect(normalise("linkedin", "https://www.linkedin.com/in/jos%E9")).toBeNull();
    expect(normalise("linkedin", "linkedin.com/in/100%")).toBeNull();
    expect(parseImport("Persephone Black, persephone@x.com").rows[0]!.name).toBe("Persephone Black");
  });
});

describe("Engage next and Where you fit", () => {
  it("waiting on you outranks a quiet contact; a fresh conversation rests", () => {
    // @spec design/42 C7
    const waiting = engage({ marks: [], quietDays: 1, awaiting: true, fits: 0, finds: 0, fresh: 0, linked: false });
    const quiet = engage({ marks: [], quietDays: 60, awaiting: false, fits: 0, finds: 0, fresh: 0, linked: false });
    const fresh = engage({ marks: [], quietDays: 0, awaiting: false, fits: 0, finds: 0, fresh: 0, linked: false });
    expect(waiting.score).toBeGreaterThan(quiet.score);
    expect(quiet.reasons).toEqual(["Quiet for 60 days."]);
    expect(fresh.score).toBe(0);
  });

  it("names supply both ways, an introduction through a partner, and a newcomer they know", () => {
    // @spec design/42 C9
    const fits = fitsOf("Acme", [{ name: "Parts", kind: "wanted" }, { name: "Design", kind: "worked" }], [{ name: "Parts", kind: "worked" }, { name: "Design", kind: "wanted" }, { name: "Legal", kind: "wanted" }],
      [{ name: "LawCo", handle: "lawco", worked: ["Legal"], wanted: [] }], [{ name: "Newbie", handle: "newbie", worked: [], wanted: ["Parts"], joinedDays: 60 }]);
    expect(fits.map((f) => f.kind)).toEqual(["you-supply", "they-supply", "through", "new"]);
    expect(fits[2]!.line).toBe("Acme has worked with LawCo, who does Legal: ask Acme for an introduction.");
    expect(fits[3]!.line).toContain("2 months ago");
  });
});
