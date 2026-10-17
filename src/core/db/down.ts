// Tells "the database did not answer" apart from every other failure, so a page can say so plainly instead of the generic crash
// (G.md D6: with Postgres stopped, the operator saw "Loading the page again usually fixes it" and no code).

const NET = new Set(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "EAI_AGAIN", "EHOSTUNREACH", "ENETUNREACH", "EPIPE"]);
// Postgres: 08 is the connection class; 57P01-03 the server shutting down or starting; 53300 too many connections
const PG = /^(08...|57P0[123]|53300)$/;
const WORDS = /Connection terminated|timeout exceeded when trying to connect|Connection ended unexpectedly|the database system is (starting up|shutting down)|no answer within/i;

export function isDbDown(e: unknown, depth = 0): boolean {
  if (!e || typeof e !== "object" || depth > 3) return false;
  const x = e as { code?: unknown; message?: unknown; errors?: unknown; cause?: unknown };
  if (typeof x.code === "string" && (NET.has(x.code) || PG.test(x.code))) return true;
  if (typeof x.message === "string" && WORDS.test(x.message)) return true;
  // node reports a refused localhost (IPv4 and IPv6 both tried) as an AggregateError holding each attempt
  if (Array.isArray(x.errors) && x.errors.some((y) => isDbDown(y, depth + 1))) return true;
  return isDbDown(x.cause, depth + 1);
}
