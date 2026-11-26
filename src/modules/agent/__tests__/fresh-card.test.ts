// Only a card streamed in this tab may start by itself; one read back on a reload never does (user 2026-11-26).
import { it, expect } from "vitest";
import { FRESH, foldTurn } from "../ui/turnStream";

it("marks a streamed card fresh, and nothing else", () => {
  const edit = () => {}; const status = () => {};
  foldTurn("part", { type: "proposal", id: "card-1", act: "studio.decompose" }, edit, status);
  foldTurn("part", { type: "did", act: "x", says: "y", ok: true }, edit, status);
  foldTurn("done", { parts: [{ type: "proposal", id: "card-2" }] }, edit, status);
  expect([...FRESH]).toEqual(["card-1"]);
  expect(FRESH.delete("card-1")).toBe(true);
  expect(FRESH.delete("card-1")).toBe(false); // started once only
});
