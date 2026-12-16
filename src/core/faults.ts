// The one writer of fault rows (design/10 §Logs). Returns the code the member can quote.
// Operators are told about a new fault once an hour per route+message (SPEC §Administration · 2).
import { sql } from "kysely";
import { db, tx } from "./db/client";
import { faultCode } from "./errors";
import { uuidv7 } from "./ids";
import { log } from "./log";
import { notify } from "./notify";

/** `once`: a text the message carries (a payment's reference); a fault on the same route already carrying it is not written again, checked
 *  and written under one lock (QA 15 Dec R-6). */
export async function recordFault(input: { route: string; message: string; stack?: string | null; requestId?: string | null; personId?: string | null; once?: string }): Promise<string> {
  const code = faultCode();
  const message = input.message.slice(0, 1000);
  try {
    const recent = await db().selectFrom("faults").select("id").where("route", "=", input.route).where("message", "=", message)
      .where("at", ">", new Date(Date.now() - 3600_000)).executeTakeFirst();
    const wrote = await tx(async (t) => {
      if (input.once) {
        await sql`select pg_advisory_xact_lock(hashtext(${`fault:${input.route}:${input.once}`}))`.execute(t);
        if (await t.selectFrom("faults").select("id").where("route", "=", input.route).where(sql<boolean>`position(${input.once} in message) > 0`).executeTakeFirst()) return false;
      }
      await t.insertInto("faults").values({
        id: uuidv7(), code, route: input.route, message, stack: input.stack ?? null,
        request_id: input.requestId ?? null, person_id: input.personId ?? null,
      }).execute();
      return true;
    });
    if (wrote && !recent) await alertOperators(code, input.route, message);
  } catch (e) {
    log.error({ code, err: String(e), message }, "fault could not be written");
  }
  log.error({ code, route: input.route, message }, "fault");
  return code;
}

async function alertOperators(code: string, route: string, message: string) {
  const ops = await db().selectFrom("persons").select("id").where("is_operator", "=", true).where("state", "=", "active").execute();
  if (!ops.length) return;
  await tx(async (t) => {
    for (const op of ops) {
      await notify(t, { personId: op.id, category: "ops", kind: "fault.new", title: `New fault ${code}`, body: `${route}: ${message.slice(0, 200)}`, href: `/ops/faults?code=${code}` });
    }
  });
}
