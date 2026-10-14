// Read-side helpers for journeys: codes come from the outbox, never from the UI.
import postgres from "postgres";
import { JOURNEY_URL } from "../../playwright.config";

export async function lastCode(email: string, purpose = "verify"): Promise<string> {
  const sql = postgres(JOURNEY_URL, { max: 1, onnotice: () => {} });
  try {
    for (let i = 0; i < 20; i++) {
      const rows = await sql<{ data: { code?: string; purpose?: string } }[]>`select data from mail_outbox where to_email = ${email} order by created_at desc limit 5`;
      const hit = rows.find((r) => r.data.purpose === purpose && r.data.code);
      if (hit?.data.code) return hit.data.code;
      await new Promise((r) => setTimeout(r, 250));
    }
    throw new Error(`no ${purpose} code mailed to ${email}`);
  } finally { await sql.end(); }
}

export async function mailsTo(email: string): Promise<string[]> {
  const sql = postgres(JOURNEY_URL, { max: 1, onnotice: () => {} });
  try { return (await sql<{ template: string }[]>`select template from mail_outbox where to_email = ${email} order by created_at`).map((r) => r.template); }
  finally { await sql.end(); }
}
