import { describe, expect, it } from "vitest";
import { mergeDictation } from "@/modules/agent/ui/dictation";

describe("mergeDictation", () => {
  it("appends spoken words to what was typed", () => expect(mergeDictation("fix the", "roof", " now")).toBe("fix the roof now"));
  it("keeps the base when nothing is heard", () => expect(mergeDictation("fix", "", "")).toBe("fix"));
  it("does not double a space", () => expect(mergeDictation("fix ", "roof", "")).toBe("fix roof"));
  it("starts clean on an empty box", () => expect(mergeDictation("", " roof", "")).toBe("roof"));
});
