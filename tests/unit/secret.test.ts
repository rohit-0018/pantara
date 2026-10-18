import { describe, it, expect } from "vitest";
import { encrypt, openSecret, looksEncrypted } from "@/core/secret";

describe("openSecret (26 Q-18)", () => {
  it("opens ciphertext, passes plain from before encryption through, and never hands back ciphertext it could not open", () => {
    const c = encrypt("12-34-56 12345678");
    expect(looksEncrypted(c)).toBe(true);
    expect(openSecret(c)).toBe("12-34-56 12345678");
    expect(openSecret("12-34-56 12345678")).toBe("12-34-56 12345678"); // a row from before encryption
    expect(openSecret("GB33BUKB20201555555555")).toBe("GB33BUKB20201555555555");
    const [iv, tag, body] = c.split(".");
    const otherKey = `${iv}.${tag!.slice(0, 5)}${tag![5] === "A" ? "B" : "A"}${tag!.slice(6)}.${body}`; // what a changed APP_KEY looks like: the tag fails
    expect(openSecret(otherKey)).toBeNull();
    expect(openSecret(null)).toBeNull(); expect(openSecret("")).toBeNull();
  });
});
