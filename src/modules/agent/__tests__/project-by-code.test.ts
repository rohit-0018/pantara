// /studio?project= may carry the project's code; a code that isn't the viewer's opens nothing, never a crash (QA 2026-12-11).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { projectScope } from "../queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("a project named in the Studio's address", () => {
  it("opens by its code as well as its id, and only for its own company", async () => {
    const me = await company(), other = await company();
    const id = uuidv7(), code = `P-Q${id.slice(-5).toUpperCase()}`;
    await db().insertInto("projects").values({ id, code, company_id: me.co.id, title: "Books", objective: "" }).execute();
    expect(await projectScope(code, me.actor)).toEqual({ id, code, title: "Books" });
    expect(await projectScope(id, me.actor)).toEqual({ id, code, title: "Books" });
    expect(await projectScope(code, other.actor)).toBeNull();
    expect(await projectScope("P-NOSUCH", me.actor)).toBeNull();
  });
});
