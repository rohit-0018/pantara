// A run's answers as CSV rows (GEO spec P0 "CSV export"): one row per ask, with what it names and cites. A cell a spreadsheet would run
// as a formula is written as text (core/csv).
import { csvRow } from "@/core/csv";
import { isOwnCite } from "./ai-classify";
import type { aiRunOf } from "./ai-queries";

export function aiRunCsv(v: NonNullable<Awaited<ReturnType<typeof aiRunOf>>>): string {
  const name = new Map(v.brands.map((b) => [b.id, b.name]));
  const target = v.target?.id ?? null;
  const head = ["prompt", "prompt_version", "prompt_class", "engine", "model", "surface_type", "collection_method", "repeat", "status", "error", "names_business", "business_list_rank", "competitors_named", "own_site_cited", "cited_domains", "pages_read_not_cited", "answered_at", "classifier", "answer"];
  const rows = v.answers.map((a) => {
    const done = a.status === "completed";
    const you = a.mentions.filter((m) => m.brand_id === target);
    const ranks = you.map((m) => m.list_rank).filter((r): r is number => r !== null);
    const cited = a.citations.filter((c) => c.role === "visible_citation");
    return csvRow([a.prompt, a.version, a.brand_class, a.surface_name, a.model, a.surface_type, a.collection_method, a.repeat_index, a.status, a.error_code ?? "",
      done ? (you.length ? "yes" : "no") : "", ranks.length ? Math.min(...ranks) : "", [...new Set(a.mentions.filter((m) => m.brand_id !== target).map((m) => name.get(m.brand_id) ?? ""))].join("; "),
      done ? (cited.some((c) => isOwnCite(c.url, v.target?.domains ?? [])) ? "yes" : "no") : "", [...new Set(cited.map((c) => c.domain))].join("; "), a.citations.filter((c) => c.role === "retrieved_source").length,
      a.completed_at ? new Date(a.completed_at).toISOString() : "", v.run.classifier_version, a.answer_text ?? ""]);
  });
  return [csvRow(head), ...rows].join("\r\n") + "\r\n";
}
