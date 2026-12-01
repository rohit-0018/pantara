// Which E2B sandbox is a conversation's code workspace (design/31 G11, 0121). Core infrastructure, written in its own tx (GUIDELINES §2):
// the member's message started the turn; the sandbox id is plumbing the turn keeps so the next message comes back to the same files.
import { sql } from "kysely";
import { db, tx } from "../db/client";

export async function workspaceOf(threadId: string): Promise<string | null> {
  return (await db().selectFrom("agent_workspaces").select("sandbox_id").where("thread_id", "=", threadId).executeTakeFirst())?.sandbox_id ?? null;
}

export async function keepWorkspace(threadId: string, a: { companyId: string; personId: string; sandboxId: string }) {
  await tx(async (t) => {
    await t.insertInto("agent_workspaces").values({ thread_id: threadId, company_id: a.companyId, person_id: a.personId, sandbox_id: a.sandboxId })
      .onConflict((oc) => oc.column("thread_id").doUpdateSet({ sandbox_id: a.sandboxId, used_at: sql`now()` })).execute();
  });
}
