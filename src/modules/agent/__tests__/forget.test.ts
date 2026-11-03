// Deleting a Studio conversation (design/29 §Deleting a conversation): the owner alone, its turns and pin with it.
import { describe, it, expect, vi } from "vitest";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { say } from "../acts/say";
import { pin } from "../acts/pin";
import { deleteThread } from "../acts/forget";
import { renameThread } from "../acts/rename";
import { ageOf } from "../ui/sideList";

vi.mock("@/core/session", () => ({ viewer: async () => null }));
vi.mock("@/core/same-origin", () => ({ sameOrigin: () => true }));

const mk = async () => { const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; };

describe("agent.deleteThread and agent.renameThread", () => {
  it("removes the conversation, its turns and pin; nobody else may", async () => {
    // @spec §Studio · deleting a conversation
    const me = await mk(), other = await mk();
    const said = await say({ message: "what is waiting on me?" }, { actor: me.actor });
    const { threadId } = (said as { shows: { threadId: string } }).shows;
    await pin({ kind: "thread", refId: threadId, pinned: true }, { actor: me.actor });

    expect(await deleteThread({ threadId }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await deleteThread({ threadId }, { actor: me.actor })).toMatchObject({ ok: true });

    expect(await db().selectFrom("assistant_threads").select("id").where("id", "=", threadId).execute()).toHaveLength(0);
    expect(await db().selectFrom("assistant_turns").select("id").where("thread_id", "=", threadId).execute()).toHaveLength(0);
    expect(await db().selectFrom("studio_pins").select("id").where("ref_id", "=", threadId).execute()).toHaveLength(0);
    expect(await deleteThread({ threadId }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-found" });
  });

  it("renames the owner's conversation only, and refuses an empty name", async () => {
    const me = await mk(), other = await mk();
    const { threadId } = ((await say({ message: "what is waiting on me?" }, { actor: me.actor })) as { shows: { threadId: string } }).shows;
    expect(await renameThread({ threadId, title: "Hiring a CFO" }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await renameThread({ threadId, title: "   " }, { actor: me.actor })).toMatchObject({ ok: false });
    expect(await renameThread({ threadId, title: "  Hiring a CFO " }, { actor: me.actor })).toMatchObject({ ok: true });
    expect((await db().selectFrom("assistant_threads").select("title").where("id", "=", threadId).executeTakeFirstOrThrow()).title).toBe("Hiring a CFO");
  });
});

describe("the sidebar's date headings", () => {
  it("count calendar days in the member's timezone", () => {
    const now = new Date("2026-11-03T01:30:00Z"); // 07:00 in Kolkata, still 2 November in New York
    expect(ageOf(new Date("2026-11-02T20:00:00Z"), now, "Asia/Kolkata")).toBe("Today");
    expect(ageOf(new Date("2026-11-02T20:00:00Z"), now, "America/New_York")).toBe("Today");
    expect(ageOf(new Date("2026-11-02T10:00:00Z"), now, "Asia/Kolkata")).toBe("Yesterday");
    expect(ageOf(new Date("2026-10-28T10:00:00Z"), now, "Asia/Kolkata")).toBe("Previous 7 days");
    expect(ageOf(new Date("2026-10-20T10:00:00Z"), now, "Asia/Kolkata")).toBe("Older");
  });
});
