// The one writer of fault rows (design/10 §Logs). Returns the code the member can quote.
import { db } from "./db/client";
import { faultCode } from "./errors";
import { uuidv7 } from "./ids";
import { log } from "./log";

export async function recordFault(input: { route: string; message: string; stack?: string | null; requestId?: string | null; personId?: string | null }): Promise<string> {
  const code = faultCode();
  try {
    await db().insertInto("faults").values({
      id: uuidv7(), code, route: input.route, message: input.message.slice(0, 1000), stack: input.stack ?? null,
      request_id: input.requestId ?? null, person_id: input.personId ?? null,
    }).execute();
  } catch (e) {
    log.error({ code, err: String(e), message: input.message }, "fault could not be written");
  }
  log.error({ code, route: input.route, message: input.message }, "fault");
  return code;
}
