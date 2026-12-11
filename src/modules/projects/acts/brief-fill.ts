// projects.fillVentureBrief: the brief filled in from the project's own work (client call 2026-12-07; design/39 §Filled from the project).
// The model reads the record once, for the price of reading a document, and leaves suggestions the owner accepts or dismisses; nothing is
// written into the brief here. An answer with nothing to suggest, or one that cannot be read, costs nothing.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { engine, metered, type Usage } from "@/core/ports/engine";
import { READ_KIND } from "./documents";
import { ventureBriefOf } from "../venture-queries";
import { FILL_SYSTEM, fillMessage, fillRecord, filledSays, parseFill, suggestionsOf, type Suggestion } from "../brief-fill";

const LIMIT_MS = 60_000;

export const fillVentureBrief = defineAct({
  name: "projects.fillVentureBrief",
  input: z.object({ projectId: z.string().uuid() }),
  requires: "company",
  rate: { gate: "projects.fillBrief", subject: (_, a) => a.companyId! },
  async run({ input, actor, tx, emit }) {
    const p = await tx.selectFrom("projects").select(["id", "code", "title", "company_id"]).where("id", "=", input.projectId).executeTakeFirst();
    if (!p) throw new Refused("No such project.", "not-found");
    may(actor, "job.poster", { companyId: p.company_id });
    const eng = await engine();
    if (!eng.converse) throw new Refused("Pantara AI is not connected here, so the brief cannot be filled in from the project. Write it yourself with Edit brief.", "no-model");
    const [record, own] = await Promise.all([fillRecord(p.id, p.company_id), ventureBriefOf(p.id, actor)]);
    if (!record || !own) throw new Refused("This project has nothing to read yet: no goal, finished piece or document.", "nothing");
    const keptOf = () => tx.selectFrom("venture_brief_proposals").select(["section", "body", "state"]).where("project_id", "=", p.id).where("state", "in", ["proposed", "dismissed"]).orderBy("created_at", "desc").limit(60).execute();
    const kept = await keptOf();
    const words = (state: string) => kept.filter((k) => k.state === state).slice(0, 20).map((k) => `${k.section}: ${k.body}`);
    const message = fillMessage(own.brief, { waiting: words("proposed"), dismissed: words("dismissed") }, record.text);
    type Read = { outcome: "answered"; found: Suggestion[]; usage?: Usage } | { outcome: "refused" | "error"; reason: string; usage?: Usage };
    // judged inside the meter, so reading that finds nothing new is refunded
    const m = await metered({ companyId: p.company_id, personId: actor.personId }, READ_KIND, { ventureBrief: p.id, chars: message.length }, async (signal): Promise<Read> => {
      const r = await eng.converse!({ system: FILL_SYSTEM, staticChars: FILL_SYSTEM.length, history: [], message, tools: [], call: async () => "", onText: () => {}, signal, maxRounds: 1 });
      if (r.outcome !== "answered") return r;
      const changes = parseFill(r.text);
      if (!changes) return { outcome: "error", reason: "unreadable", usage: r.usage };
      const found = suggestionsOf(changes, own.brief, kept, record.pieces);
      return found.length ? { outcome: "answered", found, usage: r.usage } : { outcome: "refused", reason: "nothing-new", usage: r.usage };
    }, LIMIT_MS);
    const r = m.result, free = m.price > 0 ? " No credit was taken." : "";
    if (r.outcome !== "answered") throw r.outcome === "refused" && r.reason === "nothing-new"
      ? new Refused(`The project says nothing the brief does not already say.${free}`, "nothing-new")
      : new Refused(`The project could not be read just now.${free} Try again.`, "cannot-read");
    await tx.selectFrom("projects").select("id").where("id", "=", p.id).forUpdate().executeTakeFirstOrThrow();
    await tx.insertInto("venture_brief_proposals").values(r.found.map((s) => ({ id: uuidv7(), project_id: p.id, company_id: p.company_id, section: s.section, body: s.body, why: s.why, source: s.sourceId ? "ai_work" : "studio", source_id: s.sourceId, proposed_by: actor.personId })))
      .onConflict((oc) => oc.doNothing()).execute(); // the same words may have been suggested by the conversation while this read
    await emit({ name: "project.venture_brief_filled", subjectType: "project", subjectId: p.id, data: { suggested: r.found.length, pieces: record.pieces.length, credits: m.credits } });
    return did(`${filledSays(r.found)}${m.credits ? ` (${m.credits} credits; ${m.balance} left)` : ""}`, { href: `/projects/${p.code}#venture-brief` });
  },
});
