// The one writer of fault rows (design/10 §Logs). Returns the code the member can quote.
// Operators are told about a new fault once an hour per route+message (SPEC §Administration · 2).
import { db, tx } from "./db/client";
import { faultCode } from "./errors";
import { uuidv7 } from "./ids";
import { log } from "./log";
import { notify } from "./notify";

export async function recordFault(input: { route: string; message: string; stack?: string | null; requestId?: string | null; personId?: string | null }): Promise<string> {
  const code = faultCode();
  const message = input.message.slice(0, 1000);
  try {
    const recent = await db().selectFrom("faults").select("id").where("route", "=", input.route).where("message", "=", message)
      .where("at", ">", new Date(Date.now() - 3600_000)).executeTakeFirst();
    await db().insertInto("faults").values({
      id: uuidv7(), code, route: input.route, message, stack: input.stack ?? null,
      request_id: input.requestId ?? null, person_id: input.personId ?? null,
    }).execute();
    if (!recent) await alertOperators(code, input.route, message);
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
      await notify(t, { personId: op.id, category: "system", kind: "fault.new", title: `New fault ${code}`, body: `${route}: ${message.slice(0, 200)}`, href: `/ops/faults?code=${code}` });
    }
  });
}
