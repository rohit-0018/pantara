// What Pantara offers, in one place for the front door (the user, 2026-12-03: "we are showcasing very little in the landing page, we need to
// show more of what sells", "list every AI model", "the ones that can be done by Pantara and not be done", "it should be like 30, a
// flywheel ... coming soon need to show that as well"). Read from the code as it stands: the models the Studio offers (ENGINE_MODEL_CHOICES
// and the private and picture models, core/engine/models, core/env), what Pantara AI makes itself (core/engine/work: brand and logo, website,
// clickable app preview, picture, code; core/engine/office: Word, Excel and PowerPoint; seo: analytics), the market's fields (the fields
// table, done by people and companies), and what is not built yet (nav-places SOON, design/DEVIATIONS). A front door is static: when the
// operator changes the model list, change MODELS here too.

/** What a model is good for inside Pantara, each 0 to 3 (the spread on the front door, client 2026-12-04: "some models better at design,
 *  some better at decomposition, some private"). */
export type Skill = "decomposition" | "design" | "code" | "writing" | "research" | "pictures" | "speed";
export const SKILLS: readonly { key: Skill; label: string }[] = [
  { key: "decomposition", label: "Decomposition" }, { key: "design", label: "Design" }, { key: "code", label: "Code" }, { key: "writing", label: "Writing" },
  { key: "research", label: "Research" }, { key: "pictures", label: "Pictures" }, { key: "speed", label: "Speed" },
];
export type Model = {
  name: string; maker: string; note?: string; best: string; ask: string;
  /** what Pantara uses it for, one line */ use: string;
  /** runs only on its sealed providers, with no data kept and no training on it (core/engine/models providerOf) */ private?: boolean;
  strengths: Record<Skill, 0 | 1 | 2 | 3>;
};

/** The models the Studio runs on; a member picks one per conversation (client 2026-11-16), a private one keeps no data (2026-11-28). Each
 *  with what it is best at and something a member might ask it (the front door's switchboard, the user 2026-12-03: "restyle this"), and
 *  its spread. What is read from the code: GLM 5.3 Flash is the private choice (zero data retention, no training, sealed providers), Nano
 *  Banana makes the pictures (ENGINE_MODEL_IMAGE), Sonnet made the best and most faithful sites in the model check (env ENGINE_MODEL_SITE).
 *  The rest of the spread is a modest reading of what each is known for. */
export const MODELS: readonly Model[] = [
  { name: "Claude Opus 5.5", maker: "Anthropic", best: "The hardest thinking", ask: "Plan our token launch, step by step.", use: "Cutting a big goal into the right jobs.",
    strengths: { decomposition: 3, design: 2, code: 3, writing: 3, research: 3, pictures: 0, speed: 1 } },
  { name: "Claude Sonnet 5.5", maker: "Anthropic", best: "Everyday work", ask: "Write the copy for our pricing page.", use: "Sites, copy and code, every day.",
    strengths: { decomposition: 2, design: 3, code: 3, writing: 3, research: 2, pictures: 0, speed: 2 } },
  { name: "Claude Haiku 5.5", maker: "Anthropic", best: "Fast and light", ask: "Sort these 200 messages by topic.", use: "Quick sorting, tagging and replies.",
    strengths: { decomposition: 1, design: 1, code: 2, writing: 2, research: 1, pictures: 0, speed: 3 } },
  { name: "DeepSeek V4 Pro", maker: "DeepSeek", best: "Long code", ask: "Write and test the escrow contract.", use: "Contracts and long code, tested.",
    strengths: { decomposition: 2, design: 1, code: 3, writing: 2, research: 2, pictures: 0, speed: 2 } },
  { name: "Kimi K2.5", maker: "Moonshot", best: "Long documents", ask: "Read this 90 page report and sum it up.", use: "Reading long reports and data rooms.",
    strengths: { decomposition: 2, design: 1, code: 2, writing: 2, research: 3, pictures: 0, speed: 2 } },
  { name: "Qwen 3.8", maker: "Alibaba", best: "Many languages", ask: "Put our site into Spanish and Japanese.", use: "Your site and papers in other languages.",
    strengths: { decomposition: 1, design: 1, code: 2, writing: 3, research: 2, pictures: 0, speed: 2 } },
  { name: "GLM 5.3 Flash", maker: "Z.ai", note: "Private", best: "Keeps no data", ask: "Review this contract and keep nothing.", use: "Anything you would not paste elsewhere.", private: true,
    strengths: { decomposition: 1, design: 1, code: 2, writing: 2, research: 1, pictures: 0, speed: 3 } },
  { name: "Nano Banana 2.1", maker: "Google", note: "Pictures", best: "Pictures", ask: "Four posters for the opening night.", use: "Posters, logos and pictures for a page.",
    strengths: { decomposition: 0, design: 3, code: 0, writing: 0, research: 0, pictures: 3, speed: 2 } },
];

/** How each kind of work reads on the landing (the user, 2026-12-04: "just improve this section"): what it means in Pantara, its sign and colour. */
const JOB_LOOK: Record<Skill | "private", { label: string; line: string; icon: string; hue: string; ink: string }> = {
  decomposition: { label: "Decomposition", line: "One sentence cut into a plan of priced jobs.", icon: "checklist", hue: "var(--color-brand)", ink: "#1b1420" },
  design: { label: "Design", line: "Logos, sites and screens.", icon: "sliders", hue: "var(--color-d-fe)", ink: "#ffffff" },
  code: { label: "Code", line: "Apps and contracts, tested.", icon: "laptop", hue: "var(--color-d-in)", ink: "#ffffff" },
  writing: { label: "Writing", line: "Copy, emails and the papers.", icon: "doc", hue: "var(--color-d-cp)", ink: "#1b1420" },
  research: { label: "Research", line: "Long reports read, sources kept.", icon: "search", hue: "var(--color-d-pr)", ink: "#ffffff" },
  pictures: { label: "Pictures", line: "Posters, product shots and art.", icon: "eye", hue: "var(--color-d-ds)", ink: "#1b1420" },
  speed: { label: "Quick jobs", line: "Sorting, tagging and replies, fast.", icon: "bolt", hue: "var(--color-verified)", ink: "#0d2417" },
  private: { label: "Private", line: "Nothing kept, nothing trained on.", icon: "lock", hue: "var(--house-accent)", ink: "#241447" },
};

/** The model each kind of work is the specialty of, the top pick when strengths tie (its "best" line on the board). */
const LEAD: Partial<Record<Skill, string>> = { decomposition: "Claude Opus 5.5", design: "Claude Sonnet 5.5", code: "DeepSeek V4 Pro", writing: "Claude Sonnet 5.5", research: "Kimi K2.5", pictures: "Nano Banana 2.1", speed: "Claude Haiku 5.5" };

export type JobPick = { key: Skill | "private"; label: string; line: string; icon: string; hue: string; ink: string; picks: { name: string; score: number }[]; models: string[] };
/** The spread by job: for each kind of work, the models that do it best within Pantara, strongest first (the top one the pick, two more
 *  beside it), and the private ones. `models` is every name shown, for lighting them on the board. */
export const PICK_BY_JOB: readonly JobPick[] = [
  ...SKILLS.map((k) => {
    // ties go to the model this kind of work is its specialty (LEAD), so the spread reads across models, not one name everywhere
    const lead = (n: string) => (LEAD[k.key] === n ? 1 : 0);
    const picks = MODELS.filter((m) => m.strengths[k.key] >= 2).sort((x, y) => y.strengths[k.key] - x.strengths[k.key] || lead(y.name) - lead(x.name)).slice(0, 3).map((m) => ({ name: m.name, score: m.strengths[k.key] }));
    return { key: k.key, ...JOB_LOOK[k.key], picks, models: picks.slice(0, 1).map((p) => p.name) };
  }),
  (() => { const picks = MODELS.filter((m) => m.private).map((m) => ({ name: m.name, score: 3 })); return { key: "private" as const, ...JOB_LOOK.private, picks, models: picks.map((p) => p.name) }; })(),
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
