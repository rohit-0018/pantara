// GET /api/v1 — what the way in for other AI tools offers, as one JSON document an MCP client or a function-calling model can read as it
// stands (Checklist Part 5 item 75). Public: it holds no data, only the description.
import { env } from "@/core/env";
import { describeApi } from "@/modules/api/describe";
import { json } from "./_lib";

export const dynamic = "force-dynamic";

export async function GET() {
  return json(describeApi(env().APP_URL));
}
