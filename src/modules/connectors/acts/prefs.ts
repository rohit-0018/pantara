// connectors.setPrefs / connectors.allowRead: the member's own choices for each app, as Claude's connectors offer them (client 2026-12-12).
// Never the agent's (tiers: never): what Pantara AI may read is the member's call, made with their own press.
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { APPS, APP_NAME } from "../apps";

const App = z.enum(APPS);

export const setConnectorPrefs = defineAct({
  name: "connectors.setPrefs",
  input: z.object({ app: App, enabled: z.boolean().optional(), reads: z.enum(["auto", "ask"]).optional() }).refine((x) => x.enabled !== undefined || x.reads !== undefined, "Nothing to change."),
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const set = { ...(input.enabled !== undefined && { enabled: input.enabled }), ...(input.reads && { reads: input.reads }), updated_at: new Date() };
    await tx.insertInto("connector_prefs").values({ person_id: actor.personId, app: input.app, enabled: input.enabled ?? true, reads: input.reads ?? "auto" })
      .onConflict((oc) => oc.columns(["person_id", "app"]).doUpdateSet(set)).execute();
    await emit({ name: "connector.prefs_set", subjectType: "person", subjectId: actor.personId, data: { app: input.app, ...(input.enabled !== undefined && { enabled: input.enabled }), ...(input.reads && { reads: input.reads }) } });
    const name = APP_NAME[input.app];
    return did(input.enabled === false ? `${name} is off in your chats.` : input.enabled ? `${name} is on in your chats.` : input.reads === "ask" ? `Pantara AI asks before reading ${name}.` : `Pantara AI reads ${name} when it helps, without asking.`);
  },
});

/** The member's answer to an Allow card: this conversation only, or from now on (the app's reads become "auto"). */
export const allowConnectorRead = defineAct({
  name: "connectors.allowRead",
  input: z.object({ app: App, threadId: z.string().uuid(), always: z.boolean().default(false) }),
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const t = await tx.selectFrom("assistant_threads").select("id").where("id", "=", input.threadId).where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    if (!t) throw new Refused("That conversation is not yours.", "not-found");
    await tx.updateTable("assistant_threads").set({ connectors_allowed: sql<string[]>`array(select distinct unnest(connectors_allowed || array[${input.app}]::text[]))` }).where("id", "=", t.id).execute();
    if (input.always) await tx.insertInto("connector_prefs").values({ person_id: actor.personId, app: input.app, reads: "auto" })
      .onConflict((oc) => oc.columns(["person_id", "app"]).doUpdateSet({ reads: "auto", updated_at: new Date() })).execute();
    await emit({ name: "connector.read_allowed", subjectType: "person", subjectId: actor.personId, data: { app: input.app, thread: t.id, always: input.always } });
    return did(input.always ? `Pantara AI reads ${APP_NAME[input.app]} when it helps, from now on.` : `Allowed in this conversation.`);
  },
});
