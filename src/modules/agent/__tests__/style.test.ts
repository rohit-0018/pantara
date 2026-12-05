// How the Studio answers a person (client feedback 2026-11-29): plain by default, operator once they choose it; the turn's system prompt follows.
import { describe, it, expect } from "vitest";
import { setStyle } from "../acts/style";
import { styleOf } from "../queries";
import { systemFor, PLAIN_LINE, OPERATOR_LINE, SHAPE_LINE } from "../loop";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

describe("studio answer style", () => {
  // @spec client 2026-11-29 · make plain answers a preference (Operator / Plain), not a global rule
  it("is plain until the person chooses operator, and back", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    expect(await styleOf(p.id)).toBe("plain");
    shows(await setStyle({ style: "operator" }, { actor }));
    expect(await styleOf(p.id)).toBe("operator");
    shows(await setStyle({ style: "plain" }, { actor }));
    expect(await styleOf(p.id)).toBe("plain");
  });

  it("refuses a style that is not one of the two", async () => {
    const p = await makePerson(); const actor = await actorFor(p.id);
    expect((await setStyle({ style: "kid" as never }, { actor })).ok).toBe(false);
    expect(await styleOf(p.id)).toBe("plain");
  });

  it("one person's choice is theirs alone", async () => {
    const a = await makePerson(); const b = await makePerson();
    shows(await setStyle({ style: "operator" }, { actor: await actorFor(a.id) }));
    expect(await styleOf(b.id)).toBe("plain");
  });

  it("the system prompt carries the plain line by default and the operator line instead when chosen", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const plain = systemFor(actor, []), operator = systemFor(actor, [], null, null, false, null, "operator");
    expect(plain).toContain(PLAIN_LINE); expect(plain).not.toContain(OPERATOR_LINE);
    expect(operator).toContain(OPERATOR_LINE); expect(operator).not.toContain(PLAIN_LINE);
  });

  it("every answer leads with one line, keeps to a few pointers and bolds its key words, whichever style (owner 2026-12-05)", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    for (const style of ["plain", "operator"] as const) expect(systemFor(actor, [], null, null, false, null, style)).toContain(SHAPE_LINE);
    expect(systemFor(actor, [], { id: "x", code: "P-X", title: "A project" })).toContain(SHAPE_LINE);
    expect(SHAPE_LINE).toMatch(/\*\*bold\*\*/); expect(SHAPE_LINE).toMatch(/\*italics\*/); expect(SHAPE_LINE).toMatch(/one line and nothing more/);
  });
});
