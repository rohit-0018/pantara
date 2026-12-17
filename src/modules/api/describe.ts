// What another AI tool reads first (Checklist Part 5 item 75): the way in, described in one JSON document an MCP client or a function-calling
// model can use as it stands: each tool's name, what it does, its input as JSON schema, and the HTTP call behind it.
import { zodToJsonSchema } from "zod-to-json-schema";
import { SendWorkInput } from "./acts/work";

function sendSchema(): Record<string, unknown> {
  const s = zodToJsonSchema(SendWorkInput, { $refStrategy: "none", effectStrategy: "input", pipeStrategy: "input" }) as Record<string, unknown>;
  delete s.$schema;
  const props = { ...((s.properties as Record<string, unknown>) ?? {}) };
  delete props.__keyId;
  return { ...s, properties: props, required: ((s.required as string[]) ?? []).filter((k) => k !== "__keyId") };
}

export function describeApi(base: string) {
  const root = `${base.replace(/\/$/, "")}/api/v1`;
  return {
    name: "Pantara",
    description: "Pantara is a work marketplace where companies hire other companies and people for real work, hold the money, and check what is delivered. With a company's key, an AI tool can send a piece of work to Pantara and later fetch the finished work with its receipt: what was asked, who did it, who checked it and which checks passed, what was paid and when, and the result measured afterwards.",
    auth: { type: "bearer", header: "Authorization: Bearer <key>", where: "An owner makes a key on Pantara in Settings → Other AI tools. It is shown once.", limits: "600 requests an hour per key; 60 pieces of work sent an hour." },
    rules: [
      "A key acts as the owner who made it, for that company only, while they are its owner.",
      "Work sent waits as a draft for the owner to post, unless the owner let the key post to the Market at once.",
      "Money is never moved by a key: the owner funds a job on Pantara, and every posting rule and check still holds.",
      "Send the same Idempotency-Key header twice and the work is sent once.",
    ],
    tools: [
      { name: "pantara_send_work", description: "Send a piece of work to Pantara: what is wanted, its field, its price in whole units, the currency and what 'done' means as checks. Returns its id to fetch it later.", inputSchema: sendSchema(), http: { method: "POST", url: `${root}/work`, body: "the input as JSON" } },
      { name: "pantara_get_work", description: "Fetch a piece of work this key sent: whether it waits for the owner or is posted, where the job stands, what was delivered and, once finished, its receipt.", inputSchema: { type: "object", properties: { workId: { type: "string", description: "The id pantara_send_work returned." } }, required: ["workId"] }, http: { method: "GET", url: `${root}/work/{workId}` } },
      { name: "pantara_list_work", description: "The work this key sent, newest first.", inputSchema: { type: "object", properties: {} }, http: { method: "GET", url: `${root}/work` } },
      { name: "pantara_list_fields", description: "The fields of work open for posting, with their ids for fieldId.", inputSchema: { type: "object", properties: {} }, http: { method: "GET", url: `${root}/fields` } },
    ],
  };
}
