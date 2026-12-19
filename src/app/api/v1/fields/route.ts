// GET /api/v1/fields — the fields of work open for posting, with the ids pantara_send_work takes as fieldId (Checklist Part 5 item 75).
import { allFields } from "@/modules/companies/queries";
import { jobTypes } from "@/modules/jobs/queries";
import { json, keyed } from "../_lib";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const k = await keyed(req);
  if (k instanceof Response) return k;
  const [fields, types] = await Promise.all([allFields(), jobTypes()]);
  return json({ fields: fields.filter((f) => f.open && (!f.retired_to || f.retired_to === "capital")).map((f) => ({ id: f.id, name: f.name, types: types.filter((t) => t.field_id === f.id).map((t) => ({ code: t.code, name: t.name })) })) });
}
