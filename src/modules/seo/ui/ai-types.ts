// What the AI answers page reads, as its components take it (the run's view from ai-queries, unchanged).
import type { Metric } from "../ai-metrics";

export type { Metric };
export type Answer = { id: string; status: string; error_code: string | null; answer_text: string | null; surface_name: string; model: string; surface_type: string; collection_method: string; repeat_index: number; prompt: string; version: number; brand_class: string; /** the prompt's topic */ topic?: string | null;
  mentions: { brand_id: string; start_offset: number; end_offset: number; list_rank: number | null }[]; citations: { role: string; url: string; domain: string; title: string | null }[];
  assessed?: { brand_id: string; classifier: string; present: boolean; recommendation_rank: number | null; recommendation_strength: string; brand_tone: string; recommendation_tone: string; evidence: string; valid: boolean; flags: string[] }[] };
export type Opportunity = { key: string; kind: string; title: string; why: string; mechanism: string; target: string; by: "ai" | "market"; ask: string; ids: string[]; score: number; components: { label: string; value: number }[]; confidence: string; prompts?: string[] };
export type Sources = { top: { domain: string; n: number; kind: string }[]; byKind: { kind: string; n: number }[]; concentration: { top5: number; hhi: number; total: number } | null; gap: { domain: string; gap: number; rival: { n: number; of: number }; you: { n: number; of: number }; ids: string[] }[] };
export type Sentiment = { type: string; why: string; n?: number; tones?: Record<string, number>; ids?: string[] };
export type RunView = { run: { id: string; state: string; created_at: Date; classifier_version: string; repeats: number; share_id?: string | null; project_id?: string };
  /** the headline figures per engine (spec §29 section 4) */ byEngine?: { surface: string; answered: number; failed: number; figures: Metric[] }[];
  quality?: { key: string; label: string; value: number | null; says: string; level: string }[]; methodology?: string[]; handle?: string | null; answers: Answer[]; brands: { id: string; name: string; is_target: boolean }[];
  metrics: { headline: Metric[]; share: Metric[]; sentiment: Sentiment }; topDomains: [string, number][];
  sources?: Sources;
  opportunities?: Opportunity[];
  discovered?: { name: string; answers: number }[];
  claims?: { observation_id: string; topic: string; claim: string; evidence: string; accuracy: string }[];
  byTopic?: { topic: string; num: number; den: number }[]; stability?: { perPrompt: { prompt: string; surface: string; stability: number; repeats: number }[]; volatility: number | null } };

export type Filter = { metric: Metric | null; engine: string; you: "" | "yes" | "no"; rival: string; domain: string; prompt: string; /** the prompt's topic (spec §29 section 13) */ topic: string; /** the classifier's tone about the business, where named */ tone: string };
export const NONE: Filter = { metric: null, engine: "", you: "", rival: "", domain: "", prompt: "", topic: "", tone: "" };

export const STATE: Record<string, string> = { queued: "Waiting", running: "Asking", done: "Done", partial: "Some failed", failed: "Failed", completed: "Answered" };
export const TONE: Record<string, string> = { positive: "Positive", mixed_positive: "Mostly positive", neutral: "Neutral", mixed_negative: "Mostly negative", negative: "Negative", uncertain: "Unclear", not_applicable: "n/a" };
export const STRENGTH: Record<string, string> = { primary_recommendation: "Top pick", strong_recommendation: "Strongly recommended", alternative: "One option", neutral_information: "Mentioned", caution: "With a caution", negative_recommendation: "Advised against", not_recommended: "Not recommended", not_applicable: "Not named" };
export const KIND: Record<string, string> = { owned: "Your site", competitor_owned: "Competitor", reference: "Reference", community_ugc: "Community", video: "Video", review: "Reviews", news: "News", government: "Government", academic: "Academic", marketplace: "Marketplace", social: "Social", directory: "Directory", unknown: "Other" };
