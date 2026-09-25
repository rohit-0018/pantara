/* ─── ROUND 31 · P5 · EVERY SERVER-SIDE THROW, FOR FREE ─────────────────────

   > # ⛔ **THERE WAS NO `instrumentation.ts` AT ALL, SO NEXT'S `onRequestError` WAS UNUSED.**
   > *Driven: `ls instrumentation.ts src/instrumentation.ts` said "No such file"
   > for both.* **It is the one place the framework hands you every server-side
   > throw, and nothing was there to catch them.**
   > ⚑ **And there is no Sentry, Datadog, Bugsnag, Rollbar, OTel, pino or
   > winston** — *the whole runtime dependency list is eight packages.*

   ⛔ **A FAULT GOES TO THE STORE, NOT TO `globalThis`.** *`lib/db/reached.ts`
   keeps its ledger there and that was right for its job; but `globalThis` is
   per-instance and this product is `force-dynamic` almost everywhere, so a
   ledger in memory describes the lambda that happened to answer.* **The store
   is the one thing every instance shares.**

   ⛑ **AND IF HE WANTS IT SOMEWHERE ELSE, `PANTARA_ERRORS_URL` IS THE NAME.**
   *`BRIEF-31` `P5`: "if this needs a paid service, it is his — name it in the
   ledger; do not sign up."* **Unset, the row in the store is the whole
   mechanism and it works.**

   ⛔ **NO MEMBER CONTENT EVER.** *The route, the phase, one line, React's digest
   and the handle — never a body. A crash reporter that copies what a member
   typed is a second incident.*

   ⚑ *This file's own failures are swallowed on purpose: a reporter that throws
   while reporting turns one fault into two, and the second one has no reporter.*/
import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const says = (err instanceof Error ? err.message : String(err)).slice(0, 400);
  const digest = typeof err === "object" && err !== null && "digest" in err ? String(err.digest) : null;
  const route = String((context as { routePath?: string })?.routePath ?? request?.path ?? "unknown");
  const phase = String((context as { routerKind?: string; renderSource?: string })?.renderSource
    ?? (context as { routeType?: string })?.routeType ?? "render");

  /* ⛔ IT SAYS SO ON THE WAY PAST, TOO. *The row's own trap: a log nobody opens
     is the state we are already in — but a log SOMEBODY opens is how a fault is
     found in the first minute, and this costs nothing.* */
  console.error(`[pantara] fault on ${route} (${phase})${digest ? ` digest=${digest}` : ""}: ${says}`);

  try {
    const { sql } = await import("@/lib/db/pg");
    const { uuidv7 } = await import("@/lib/db/uuid");
    /* the handle when there is a session, and nothing when there is not — read
       through the spine so a forged cookie cannot put a name on a fault. */
    let handle: string | null = null;
    try {
      const { viewer } = await import("@/lib/db/session");
      handle = (await viewer())?.handle ?? null;
    } catch { /* a fault during a request with no session is the common case */ }

    const at = Date.now();
    await sql(
      `insert into faults (id, route, phase, says, digest, handle, at)
       values ($1::uuid, $2::text, $3::text, $4::text, $5, $6, $7::bigint)`,
      [uuidv7(at), route, phase, says, digest, handle, at]);
  } catch { /* see the header: a reporter that throws is two faults and no report */ }

  const url = process.env.PANTARA_ERRORS_URL;
  if (url) {
    try {
      await fetch(url, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ route, phase, says, digest, at: Date.now() }),
      });
    } catch { /* his endpoint being down must not take the product with it */ }
  }
};
