// A piece the conversation already has is not made again when a plan's questions are answered (live check 2026-11-26: two paid logo cards).
import { it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { samePiece } from "../catalogue";
import { draftOf } from "@/modules/studio/ai-queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

it("refuses the same piece twice in one conversation, unless the member asks for another", async () => {
  const p = await makePerson(); const co = await makeCompany(p.id, { name: "Co" }); const actor = await actorFor(p.id, co.id, "owner");
  const plan = uuidv7(), thread = uuidv7();
  await db().insertInto("studio_plans").values({ id: plan, company_id: co.id, person_id: p.id, objective: "PIZZADOGE logo", state: "draft", path: "piece", rows: "[]" }).execute();
  await db().insertInto("assistant_threads").values({ id: thread, company_id: co.id, person_id: p.id, title: "t", plan_ids: [plan] }).execute();
  expect(await samePiece("PIZZADOGE meme coin logo", thread, actor, "Solana, 1bn supply")).toEqual({ title: "PIZZADOGE logo", planId: plan });
  expect(await samePiece("PIZZADOGE meme coin logo", thread, actor, "make another logo")).toBeNull();
  expect(await samePiece("PIZZADOGE website", thread, actor, "Solana")).toBeNull();
  expect(await samePiece("PIZZADOGE logo", uuidv7(), actor, "Solana")).toBeNull();
});

it("leaves the logo slot out of a page while it is written", () => {
  expect(draftOf("```html\n<header><img src=\"{{logo}}\" alt=\"logo\"><h1>Leaf</h1>", "site")).not.toContain("logo\"");
});
