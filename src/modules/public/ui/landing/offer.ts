// What Pantara offers, in one place for the front door (the user, 2026-12-03: "we are showcasing very little in the landing page, we need to
// show more of what sells", "list every AI model", "the ones that can be done by Pantara and not be done", "it should be like 30, a
// flywheel ... coming soon need to show that as well"). Read from the code as it stands: the models the Studio offers (ENGINE_MODEL_CHOICES
// and the private and picture models, core/engine/models, core/env), what Pantara AI makes itself (core/engine/work: brand and logo, website,
// clickable app preview, picture, code; core/engine/office: Word, Excel and PowerPoint; seo: analytics), the market's fields (the fields
// table, done by people and companies), and what is not built yet (nav-places SOON, design/DEVIATIONS). A front door is static: when the
// operator changes the model list, change MODELS here too.

export type Model = { name: string; maker: string; note?: string; best: string; ask: string };

/** The models the Studio runs on; a member picks one per conversation (Kirill 2026-11-16), a private one keeps no data (2026-11-28). Each
 *  with what it is best at and something a member might ask it (the front door's switchboard, the user 2026-12-03: "restyle this"). */
export const MODELS: readonly Model[] = [
  { name: "Claude Opus 5.5", maker: "Anthropic", best: "The hardest thinking", ask: "Plan our token launch, step by step." },
  { name: "Claude Sonnet 5.5", maker: "Anthropic", best: "Everyday work", ask: "Write the copy for our pricing page." },
  { name: "Claude Haiku 5.5", maker: "Anthropic", best: "Fast and light", ask: "Sort these 200 messages by topic." },
  { name: "DeepSeek V4 Pro", maker: "DeepSeek", best: "Long code", ask: "Write and test the escrow contract." },
  { name: "Kimi K2.5", maker: "Moonshot", best: "Long documents", ask: "Read this 90 page report and sum it up." },
  { name: "Qwen 3.8", maker: "Alibaba", best: "Many languages", ask: "Put our site into Spanish and Japanese." },
  { name: "GLM 5.3 Flash", maker: "Z.ai", note: "Private", best: "Keeps no data", ask: "Review this contract and keep nothing." },
  { name: "Nano Banana 2.1", maker: "Google", note: "Pictures", best: "Pictures", ask: "Four posters for the opening night." },
];

export type Work = { title: string; line: string; status: "ai" | "market" | "soon" };

/** What Pantara AI makes itself, today. */
export const AI_MAKES: readonly Work[] = [
  { title: "Logos and brand guides", line: "A mark in several directions, its colours and type.", status: "ai" },
  { title: "Websites", line: "Designed, written and put live.", status: "ai" },
  { title: "App previews", line: "Clickable screens to hand a developer.", status: "ai" },
  { title: "Pictures", line: "Posters, flyers, banners and illustrations.", status: "ai" },
  { title: "Code and smart contracts", line: "Written and tested in a sandbox.", status: "ai" },
  { title: "Documents", line: "Terms, policies and plans, as Word files.", status: "ai" },
  { title: "Spreadsheets", line: "Models and budgets, as Excel files.", status: "ai" },
  { title: "Pitch decks", line: "The story of a raise, as slides.", status: "ai" },
  { title: "SEO and GEO", line: "How search engines and AI assistants find you.", status: "ai" },
  { title: "Research", line: "Answers from the web, with their sources.", status: "ai" },
  { title: "Job plans", line: "One sentence cut into priced jobs.", status: "ai" },
];

/** What people and companies do on the market: the fields. */
export const MARKET_FIELDS: readonly Work[] = [
  "Protocol engineering", "Security and audit", "Front end", "Mechanism and tokenomics", "Infrastructure", "Legal", "Research and data",
  "Design", "Growth", "Compliance", "Raising capital", "Introductions", "Construction and trades", "Any other work",
].map((title) => ({ title, line: "Done by people and companies, paid when both sides tick it.", status: "market" as const }));

/** What is coming, said as coming. */
export const COMING_SOON: readonly Work[] = [
  { title: "Pantara Life", line: "The person behind the work.", status: "soon" },
  { title: "Network", line: "Who you know, and who they know.", status: "soon" },
  { title: "The Race", line: "Earn a place by the work you finish.", status: "soon" },
  { title: "Workroom", line: "Calls and notes, kept with the job.", status: "soon" },
];
