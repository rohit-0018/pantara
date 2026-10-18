// Listeners are keyed by an explicit name, not by their source text (review 24 L-23).
import { describe, it, expect } from "vitest";
import { tx } from "@/core/db/client";
import { onEvent, afterEvent, emitEvent } from "@/core/events";

describe("event listeners", () => {
  it("two listeners with the same source text both run; the same name registered again replaces, never doubles", async () => {
    const seen: string[] = [];
    const make = (tag: string) => async () => { seen.push(tag); }; // identical source text for both
    onEvent("test.l23", "test.first", make("first"));
    onEvent("test.l23", "test.second", make("second"));
    afterEvent("test.l23", "test.after", make("after"));
    afterEvent("test.l23", "test.after", make("after-edited")); // an HMR reload of an edited listener
    await tx((t) => emitEvent(t, null, { name: "test.l23", subjectType: "test", subjectId: crypto.randomUUID() }));
    expect(seen).toEqual(["first", "second", "after-edited"]);
    onEvent("test.l23", "test.first", make("first-again"));
    seen.length = 0;
    await tx((t) => emitEvent(t, null, { name: "test.l23", subjectType: "test", subjectId: crypto.randomUUID() }));
    expect(seen).toEqual(["first-again", "second", "after-edited"]); // replaced in place, order kept
  });
});
