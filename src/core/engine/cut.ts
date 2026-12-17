// The one shape a cut has, whichever path made it (design/19). Templates are written in it, the model is made to answer in it,
// and normaliseCut() is the only door into a plan: unknown job types out, numbering dense, every dependency earlier and acyclic.
import type { CutRow, Registry } from "../ports/engine";

/** The order work happens in. A cut lists its rows ground → build → verify → ship; a row never waits on a later phase. */
export const PHASES = ["ground", "build", "verify", "ship"] as const;
export type Phase = (typeof PHASES)[number];
export const PHASE_WORDS: Record<Phase, string> = {
  ground: "what must exist before anything is built: the entity, the opinion, the identity, the schedule",
  build: "the thing itself, made",
  verify: "proof it holds: review, invariants, simulation, measurement",
  ship: "put in front of people, with a way back",
};

/** What Pantara AI can make itself (client call 2026-11-07): most desk work, as text, an SVG graphic or an HTML prototype; the market keeps
 *  physical, legal, licensed, capital, on-site and relationship work (client call 2026-11-07, 16:00: "not limited to logos"). */
export const AI_KINDS = ["brand identity", "logo concept", "design concept", "tokenomics", "token image concept", "signage concept", "research report", "supplier research", "marketing plan", "social content", "copy", "business plan", "financial model", "strategy", "technical spec", "web prototype", "document", "website preview", "website", "code"] as const;
/** The one kind that rides beside a market row instead of replacing it: a clickable HTML preview for the developer (user direction 2026-11-08). */
export const PREVIEW_KIND = "website preview";
export type AiKind = (typeof AI_KINDS)[number];
const AI_WORDS: [RegExp, AiKind][] = [[/\blogo\b/i, "logo concept"], [/\b(brand identity|branding|brand guide(lines)?|brand book|visual identity)\b/i, "brand identity"], [/\btoken (image|art|icon|picture|mark)\b/i, "token image concept"],
  [/\btokenomics|token (supply|model|economics|design)\b/i, "tokenomics"], [/\bsign(age|s)?\b/i, "signage concept"], [/\bsuppliers?\b/i, "supplier research"],
  [/\b(prototype|mock-?ups?|wireframes?|click-?through)\b/i, "web prototype"], [/\b(business plan|pitch deck|investor deck|one-pager)\b/i, "business plan"], [/\b(financial|revenue|pricing|cash ?flow) (model|forecast|projections?)\b/i, "financial model"],
  [/\b(social (media )?(content|posts?|calendar)|content calendar|newsletters?|blog posts?)\b/i, "social content"],
  [/\bmarketing plan|go-to-market|launch plan|marketing strategy|seo plan\b/i, "marketing plan"], [/\b(copywriting|copy for|marketing copy|website words|wording|scripts?)\b/i, "copy"],
  [/\b(research report|market research|market study|desk research|competitor (research|analysis)|survey of|feasibility)\b/i, "research report"], [/\b(spec(ification)?s?|requirements|architecture|whitepaper|white paper)\b/i, "technical spec"],
  [/\b(strategy|roadmap|positioning)\b/i, "strategy"], [/\b(design concepts?|menu design|packaging design|ui design|interface design)\b/i, "design concept"],
  [/\b(illustrations?|posters?|banners?|flyers?|pictures?|artwork|icons?|infographics?|thumbnails?|stickers?|mascots?)\b/i, "design concept"],
  [/\b(web ?sites?|web ?pages?|landing pages?|home ?pages?|one-pagers? site)\b/i, "website"]];
/** The fields whose work Pantara AI can make as text or a drawing (db/seed/system/fields.ts): brand, design, research, marketing, writing,
 *  plans, models, tokenomics and other work. Building, infrastructure, legal, licensed, audit and capital work never (QA 2026-11-08: a shop
 *  website was marked AI). The sub-brackets of client checklist item 75 join their bracket's side. */
export const AI_FIELDS = new Set(["DS", "RS", "GR", "TK", "GN", "BP", "OP", "LL", "SA", "SM", "EM", "WR", "PH", "WD", "PK", "FM", "MR", "OD"]);
/** Legal, licensed, audit, capital, introductions and building trades: always a person on the market, even for a written piece. */
const MARKET_FIELDS = new Set(["LE", "CM", "SC", "CP", "IT", "CT", "CL", "EL", "IP", "CR", "DP", "IS", "CN", "ES", "DR"]);
/** A written piece, a model or a prototype is desk work in any other field: an architecture spec for the contracts, a hosting plan (client call 2026-11-07). */
const DESK = /\b(plans?|strateg(y|ies)|spec(ification)?s?|requirements|architecture|whitepaper|white paper|reports?|research|analysis|roadmap|brief|documentation|guide|proposal|(financial|revenue|pricing|business|token) model|forecast|prototype|mock-?ups?|wireframes?|notes?|copy|copywriting|articles?|blog( posts?)?|newsletters?|press releases?|announcements?|scripts?|captions?|descriptions?|wording)\b/i;
/** Posts, newsletters and captions written for the business: content Pantara AI writes, whatever event or week they are for. */
const CONTENT = /\b(social (media )?(content|posts?|calendar)|content calendar|newsletters?|blog posts?|captions?|(linkedin|instagram|insta|facebook|tiktok|x|twitter|threads) posts?|(launch|announcement) (posts?|emails?|copy|messages?))\b/i;
/** A plan that is a licensed product, not a document: an insurance plan, a pension plan. */
const LICENSED = /\b(insurance|pension|licen[cs]es?|permits?|tax returns?|lease)\b/i;
/** Work that needs hands, a site, a licence or a person's relationships, which Pantara AI never takes (client call 2026-11-07). */
const HUMAN = /\b(events?|launch(es)?|venues?|catering|photo ?shoots?|photography|filming|video (shoot|production)|printing|delivery|deliveries|moving|removals?|hiring|recruit\w*|staff\w*|cleaning|shipping|stock|inventory|equipment|machines?|purchase|(goods|food|stock|beans?|ingredients?|products?) supply|supply of|outreach|partnerships?|negotiat\w*|introductions?|sales calls?|influencers?|accountan\w*|bookkeeping|tax|insurance|licen[cs]es?|permits?|registration|incorporat\w*|company set-?up|bank account|notar\w*|lease|premises|install\w*|fit-?outs?|kitchens?)\b/i;
/** Other work that needs a person: hiring, a till or card reader, payroll (2026-12-09: read as AI work in the starter-template count). Only in
 *  GN, so a front end for a till or a payroll product keeps its preview. */
const GN_HANDS = /\b(hired|hires?|payroll|tills?|card (?:readers?|machines?|terminals?)|payment terminals?|point[- ]of[- ]sale)\b/i;
/** Code Pantara AI writes itself, with its tests (client 2026-11-30: "creation of the coin contract can be done via AI"): a contract, a back
 *  end, an API, a script, a bot or an indexer in the software fields (Smart contracts and protocols, Websites, Apps, Back end, AI tools). Deploying, launching, hosting and auditing it stay the market's. */
const CODE_FIELDS = new Set(["PR", "FE", "AP", "BE", "AI"]);
const CODE = /\b(smart contracts?|contracts?|back[- ]?ends?|apis?|scripts?|bots?|indexers?|programs?|code)\b/i;
const NOT_CODE = /\b(audit\w*|deploy\w*|launch\w*|mainnet|go[- ]live|host\w*|servers?|monitor\w*|reviews?|legal|lawyers?|terms)\b/i;
/** Code by its type, whatever the short title says (client chat 2026-12-07: "Coin" or "Token contract" lost the detail the engine needs):
 *  contracts, a client, a bridge, an indexer, a keeper. Infrastructure, audits and a launch are never code Pantara AI writes. */
const CODE_TYPES = new Set(["PROTO.SOL.CORE", "PROTO.SOL.PERIPH", "PROTO.RUST.CLIENT", "PROTO.BRIDGE", "PROTO.INDEX", "PROTO.KEEPER"]);
/** What a row says besides its title: its type code, and whether the cut marked it code (the model's own marking, kept when its scope names
 *  code). The title still rules out what it names (an audit, a deployment, a spec). */
export type RowFacts = { typeCode?: string | null; code?: boolean; /** the full working title the cut wrote; eligibility reads it over the short display title (call 2026-12-07, Jamie 05:22) */ workTitle?: string | null };
/** The title the rules read: the full working title when the row has one, else the short one shown on the board. */
const working = (title: string, also?: RowFacts) => (also?.workTitle && also.workTitle.trim().length >= 3 ? also.workTitle : title);
/** Names code in a scope: not a bare "contract", which may be a legal one (review of #61). */
const CODE_SCOPE = /\b(smart contracts?|contract code|back[- ]?ends?|apis?|scripts?|bots?|indexers?|programs?|code|solidity|rust|typescript|python)\b/i;
/** "The contract and its tests" is code; "agree the contract with the agency" is a legal one. */
const LEGAL_SCOPE = /\b(agree\w*|agreements?|legal|lawyers?|solicitors?|sign\w*|employment|suppliers?|agency|lease|terms)\b/i;
const scopeNamesCode = (scope: string) => CODE_SCOPE.test(scope) || (/\bcontracts?\b/i.test(scope) && !LEGAL_SCOPE.test(scope));
/** The facts a stored row carries: its type code, and a "code" marking only while its scope still names code, so a row renamed by hand to
 *  other work is not run as code from a stale marking (review of #61). The cut reads the same rule (aiOf). */
export const rowFacts = (r: { typeCode?: string | null; ai?: { kind?: unknown } | null; scope?: string | null; workTitle?: string | null }): RowFacts =>
  ({ typeCode: r.typeCode ?? null, code: r.ai?.kind === "code" && scopeNamesCode(r.scope ?? ""), workTitle: r.workTitle ?? null });
/** Types whose work is a person's whatever the title says: a token's launch and distribution, creators filming the product (2026-12-09:
 *  eligibility follows the type, not only the short title). */
const HUMAN_TYPES = new Set(["TOKEN.LAUNCH", "GRO.UGC", "LEG.EW.ENTITY"]);
/** Filing a company: a person does it, but not only a solicitor (status report 2026-12-11, B20). */
const FILING = /\b(company (set-?up|formation|registration|incorporation)|incorporat\w* (of )?(the |a |your )?(company|business|ltd|limited company)|(register|form|set up|setting up) (the |a |your )?(limited )?company|companies house registration)\b/i;
const OWN_AML = /^(?![\s\S]*\bfca\b)(?=[\s\S]*\b(hmrc|icb|aat|acca|icaew|icas|cima|ciot|att|aia|ipa|(professional|supervisory)( accountancy)? bod(y|ies))\b)(?=[\s\S]*\b((anti[- ])?money[- ]laundering|aml)\b)(?=[\s\S]*\b(registration|register|supervis\w*)\b)/i;
/** Beside the filing, work that is a solicitor's. */
const COUNSEL = /\b(agreements?|opinions?|advice|solicitors?|lawyers?|counsel|shareholders?|contracts?|terms|polic(y|ies)|legal (view|review))\b/i;
export const isCodeRow = (field: string, shown: string, also?: RowFacts) => { const title = working(shown, also); return CODE_FIELDS.has(field) && !NOT_CODE.test(title) && !DESK.test(title)
  && (CODE.test(title) || CODE_TYPES.has(also?.typeCode ?? "") || !!also?.code); };
/** Real builds Pantara AI never touches, not even with a preview. */
const HARD_BUILDS = /\b(back[- ]?ends?|apis?|databases?|smart contracts?|contracts?|fit-?outs?|kitchens?|premises|install\w*|servers?|hosting|infrastructure|lease|plumbing|wiring|construction)\b/i;
/** A legal or regulated document: Pantara AI drafts it, then a professional checks and signs it (Checklist 18.3, 29: "AI drafts, then a
 *  professional checks and signs"). Terms, a privacy or cookie notice, an engagement letter, a contract or agreement between named parties,
 *  a business's written policies and its staff handbook. Not a smart contract, a lease, a licence or a filing: those are not drafts. */
const DRAFT_POLICY = /\b(privacy (policy|notice)|terms (of (use|service|business|engagement)|and conditions)|(booking|cancellation|membership|class|sales|delivery|customer|client) (terms|polic(y|ies))|cookie (policy|notice)|engagement letters?|letters? of engagement|(client|customer|service|supplier|employment|consultancy|freelancer?|contractor|partnership|shareholders?'?|founders?'?|non-disclosure|confidentiality|data processing) (agreements?|contracts?)|ndas?|(refund|returns|complaints|data protection|acceptable use|equal opportunit(y|ies)|health and safety|anti-money laundering|money laundering|aml) polic(y|ies)|(staff|employee) handbooks?)\b/i;
/** The person's half of a legal document: checking, signing, advising, negotiating or filing it. */
const LEGAL_PERSON = /\b(review\w*|check\w*|sign\w*|advice|filing|negotiat\w*|agree(s|d|ing)?|compar\w*|research\w*|find\w*|set(?!\s+up)|setting(?!\s+up))\b/i;
/** "Solicitor check of the drafted policy" is the person's half; "Policy drafted, ready for a solicitor's check" is the draft (QA 2026-12-14 F). */
const personsHalf = (t: string) => { const p = t.search(LEGAL_PERSON), d = t.search(/\bdraft\w*/i); return p >= 0 && (d < 0 || p < d); };
/** A legal draft by either title: a short working title may drop the document's name (QA 2026-12-14 F). */
const draftDoc = (shown: string, also?: RowFacts) => (DRAFT_POLICY.test(working(shown, also)) || DRAFT_POLICY.test(shown)) && !personsHalf(working(shown, also)) && !personsHalf(shown);
/** What a "You" job comes with: what to have ready, and the official pages where it is done (each link checked 2026-12-14). */
export type OwnerTask = { ready: string[]; links: { label: string; href: string }[] };
const GOV = (path: string, label: string) => ({ label, href: `https://www.gov.uk/${path}` });
const AML = /\b((anti[- ])?money[- ]laundering|aml)\b[^.]*\b(supervis\w*|regist\w*)\b|\b(supervis\w*|regist\w*)\b[^.]*\b((anti[- ])?money[- ]laundering|aml)\b/i;
const AML_BODIES = "(icb|aat|acca|icaew|icas|cima|ciot|att|aia|ipa|professional bod(y|ies))";
/** Work only the owner can do (Checklist 23: "signing a lease, opening a bank account, registering"; the bookkeeping example in item 22):
 *  nobody else can legally or practically do it, so it is never posted and Pantara AI does not make it. First match wins. Writing,
 *  preparing, comparing or researching any of these is not the owner's act itself, and stays with whoever does that. */
const OWNER_TASKS: [RegExp, OwnerTask, string?][] = [
  [/\b(open\w*|set(ting)? up|apply\w* for)\s+(?:[\w'’-]+\s+){0,5}bank accounts?\b(?!\s+(feeds?|reconcil\w*|rules?|sync\w*)\b)(?!\s+(in|into|to|for)\s+(the |your |our |a )?(xero|quickbooks|sage|freeagent|accounting|bookkeeping|software|app|ledger)\b)|^\s*(a )?business bank account\s*$/i,
    { ready: ["Photo ID and proof of address for each owner", "The company number, if the business is registered", "What the business does and the money you expect through it"], links: [] }, "Open a business bank account"],
  [/\bsign\w*\b[^.]*\blease\b|\blease\b[^.]*\bsign\w*/i,
    { ready: ["The final lease from the landlord, with the rent, the term and the break dates", "Your solicitor's or surveyor's notes, if you had it checked"], links: [GOV("renting-business-property-tenant-responsibilities", "Renting business property: your responsibilities (GOV.UK)")] }, "Sign the lease"],
  [/\b(ico|data protection)\b[^.]*\b(fee|regist\w*)\b/i,
    { ready: ["The business's name and address", "Your number of staff and yearly turnover (they set the fee tier)", "A card or direct debit for the fee"], links: [{ label: "Pay the data protection fee (ICO)", href: "https://ico.org.uk/for-organisations/data-protection-fee/" }] }, "Pay the ICO data protection fee"],
  [new RegExp(`^(?=[^.]*\\bhmrc\\b)(?![^.]*\\b${AML_BODIES}\\b)(?=[^.]*(?:${AML.source}))`, "i"),
    { ready: ["Your business details and who runs it", "A fit and proper test for each owner and manager (HMRC asks for it)"], links: [GOV("guidance/money-laundering-regulations-register-with-hmrc", "Register with HMRC for money laundering supervision (GOV.UK)")] }, "Register for AML supervision"],
  [AML, // a professional body supervises its own members, not HMRC (QA 2026-12-14 B)
    { ready: ["Your business details and who runs it", "Which body supervises you: your professional body if you belong to one, else HMRC"], links: [GOV("guidance/money-laundering-regulations-who-needs-to-register", "Who needs to register for money laundering supervision (GOV.UK)")] }, "Register for AML supervision"],
  [/\bregist\w*\b[^.]*\bvat\b|\bvat\b[^.]*\bregist\w*/i,
    { ready: ["Your Government Gateway login", "The business's turnover and bank details", "The company number or your National Insurance number"], links: [GOV("register-for-vat", "Register for VAT (GOV.UK)")] }, "Register for VAT"],
  [/\bregist\w*\b[^.]*\b(employer|paye)\b|\b(employer|paye)\b[^.]*\bregist\w*/i,
    { ready: ["Your Government Gateway login", "The date you first pay someone", "The company number or your National Insurance number"], links: [GOV("register-employer", "Register as an employer (GOV.UK)")] }, "Register as an employer"],
  [/\bregist\w*\b[^.]*\b(self[- ]assessment|sole trader)\b|\b(self[- ]assessment|sole trader)\b[^.]*\bregist\w*/i,
    { ready: ["Your National Insurance number", "The date you started trading", "Your Government Gateway login, or make one"], links: [GOV("set-up-sole-trader", "Set up as a sole trader (GOV.UK)"), GOV("register-for-self-assessment", "Register for Self Assessment (GOV.UK)")] }, "Register for Self Assessment"],
  [/\bregist\w*\b[^.]*\b(corporation tax|company\b[^.]*\bfor tax)\b|\bcorporation tax(,?\s+(and|&)?\s*(paye|vat|employer))*\s+regist\w*/i,
    { ready: ["The company number and registered office", "The date the company started trading"], links: [GOV("corporation-tax", "Corporation Tax (GOV.UK)")] }, "Register for Corporation Tax"],
  [/^\s*regist\w*\s+(the |your |our |a )?(business|practice|firm)\b[^.]*\bfor tax\b/i, // "Register the practice with HMRC for tax" (QA 2026-12-14 B5, B6)
    { ready: ["Your Government Gateway login", "The company number and the date it started trading, or your National Insurance number if you trade alone"], links: [GOV("corporation-tax", "Corporation Tax, for a limited company (GOV.UK)"), GOV("register-for-self-assessment", "Self Assessment, if you trade alone (GOV.UK)")] }, "Register the business for tax"],
  [/^(?![^.]*\bpremises licen[cs]e)(?:[^.]*\b(apply\w*|get\w*|obtain\w*|take|takes|taking|taken)\b[^.]*\bpersonal licen[cs]e\b|\s*personal licen[cs]e( application)?\s*$)/i, // held by a named person, who takes the course (Licensing Act 2003; QA 15 Dec)
    { ready: ["The accredited licensing qualification (APLH), taken by you", "A basic criminal record check and photo ID", "The fee your local council charges"], links: [GOV("find-licences/personal-licence-to-sell-alcohol", "Apply for a personal licence to sell alcohol (GOV.UK)")] }, "Apply for a personal licence"],
  [/^(?![^.]*\blicen[cs]\w*)(?=[^.]*\bfood business\b)[^.]*\bregist\w*/i,
    { ready: ["The premises address", "What food you will make or sell", "Your opening date (register at least 28 days before)"], links: [GOV("food-business-registration", "Register a food business (GOV.UK)")] }, "Register as a food business"],
  [/\b(get\w*|apply\w*|obtain\w*|regist\w*)\b[^.]*\b(nie|nif|tax id(entification)?( number)?)\b/i, // a tax ID abroad, e.g. Spain's NIE (QA 15 Dec Q15-2)
    { ready: ["Your passport and a copy of it", "Why you need the number: starting a business, buying or working", "The official form, and the fee where one is asked"], links: [] }, "Get your tax ID number"],
  [/^\s*(register\w*|registration of) (the |your |a )?(business|company|limited company)\b|^\s*(the )?(business|company) registered\b|\bregist\w*\b[^.]*\bcompanies house\b/i,
    { ready: ["The company name and registered office address", "Each director's and shareholder's details", "The SIC code for what the business does"], links: [GOV("limited-company-formation", "Set up a limited company (GOV.UK)"), GOV("set-up-sole-trader", "Or set up as a sole trader (GOV.UK)")] }],
  [/\b(xero|quickbooks)\b[^.]*\bpartner\w*/i,
    { ready: ["Your practice's details and qualifications", "The email you will use with clients"], links: [{ label: "Xero partner programme", href: "https://www.xero.com/uk/partner-programs/partners/" }] }],
  [/\bsign(s|ed|ing)? off\b[^.]*\b(books|accounts|year[- ]end)\b|\b(approve|submit)\w*\b[^.]*\b(vat returns?|tax returns?|making tax digital|mtd)\b/i,
    { ready: ["The figures Pantara AI or your bookkeeper prepared", "Your Government Gateway login, to submit"], links: [GOV("guidance/sign-up-for-making-tax-digital-for-vat", "Making Tax Digital for VAT (GOV.UK)")] }],
  [/\bcall\w*\b[^.]*\b(referrals?|introductions?)\b/i,
    { ready: ["A short list of who to call, and what you can offer them"], links: [] }],
];
/** A country outside the UK, named in a plan's goal or answers: its owner's tasks are done with that country's offices, not GOV.UK's. */
const PLACE_ABROAD = /\b(spain|france|germany|italy|portugal|ireland|netherlands|holland|belgium|austria|switzerland|sweden|norway|denmark|finland|poland|greece|cyprus|malta|croatia|czechia|czech republic|hungary|romania|bulgaria|luxembourg|iceland|estonia|latvia|lithuania|slovakia|slovenia|united states|usa|america|canada|mexico|brazil|argentina|australia|new zealand|india(?! pale)|pakistan|bangladesh|sri lanka|nepal|uae|united arab emirates|dubai|abu dhabi|saudi arabia|qatar|kuwait|bahrain|oman|egypt|morocco|nigeria|kenya|ghana|south africa|singapore|malaysia|indonesia|thailand|vietnam|philippines|hong kong|japan|south korea|madrid|barcelona|m[aá]laga|valencia|seville|sevilla|marbella|paris|lyon|berlin|munich|rome|milan|lisbon|porto|amsterdam|brussels|vienna|zurich|geneva|new york|los angeles|toronto|sydney|melbourne|mumbai|delhi|bangalore|bengaluru)\b/i;
/** UK places, taken out first: "Northern Ireland" is not Ireland. Nationality words are never read ("a Spanish restaurant in Leeds"). */
const IN_UK = /\bnorthern ireland\b/gi;
/** Pure: whether a plan's own words put the business outside the UK. A plan that names no place is a UK one (Pantara's default). */
export const abroadIn = (said: string) => PLACE_ABROAD.test(said.replace(IN_UK, " "));
/** UK words in what to have ready, and the plain words that hold anywhere. */
const UK_WORDS: [RegExp, string][] = [
  [/Your Government Gateway login, or make one/, "Your login for the tax office's online service, or make one"],
  [/Your Government Gateway login, to submit/, "Your login for the tax office's online service, to submit"],
  [/Your Government Gateway login/, "Your login for the tax office's online service"],
  [/your National Insurance number/g, "your personal tax number"],
  [/Your National Insurance number/g, "Your personal tax number"],
  [/ \(HMRC asks for it\)/, ""],
  [/, else HMRC/, ", else the country's supervisor"],
  [/The SIC code for what the business does/, "The activity code for what the business does"],
];
/** The owner's task as it is done where the plan is: outside the UK the GOV.UK and ICO pages are not the ones to use, so they are left off
 *  and the UK words become plain ones (live check 2026-12-15: a restaurant in Málaga was sent to GOV.UK and the Government Gateway). */
export function ownerTaskIn(shown: string, also: RowFacts | undefined, abroad: boolean): OwnerTask | null {
  const t = ownerTask(shown, also);
  if (!t || !abroad) return t;
  return { ready: t.ready.map((r) => UK_WORDS.reduce((s, [re, w]) => s.replace(re, w), r)), links: t.links.filter((l) => !/^https:\/\/(www\.gov\.uk|ico\.org\.uk)\//.test(l.href)) };
}
/** The person's preparing or checking, not the owner's own act. */
const NOT_OWNERS = /\b(draft\w*|prepar\w*|research\w*|compar\w*|shortlist\w*|advice|advis\w*|review\w*|negotiat\w*|search\w*|template\w*|guide)\b/i;
/** Pure: the owner's own task a row names, or null (Checklist 23). */
export function ownerTask(shown: string, also?: RowFacts): OwnerTask | null {
  return entryOf(shown, also)?.[1] ?? null;
}
const ownerEntry = (title: string) => (NOT_OWNERS.test(title) ? undefined : OWNER_TASKS.find(([re]) => re.test(title)));
/** A working title that is someone else's deliverable (a draft, a review, advice), not only the steps before the owner's act. */
const OTHERS_WORK = /\b(draft\w*|prepar\w*|review\w*|advice|advis\w*|negotiat\w*|template\w*|guide)\b/i;
const entryOf = (shown: string, also?: RowFacts) => ownerEntry(working(shown, also)) ?? (also?.workTitle && !OTHERS_WORK.test(also.workTitle) ? ownerEntry(shown) : undefined); // a shown title that is the act stands (QA 15 Dec Q15-2)

/** A person trying a site's forms: never Pantara AI's, though it names a website (Checklist 20.1). */
const FORMS_TRIED = /\b(check\w*|test\w*|tr(y|ies|ying))\b[^.]*\bforms?\b/i;
/** Searching for and shortlisting premises, sites or units: desk research. */
const DESK_SEARCH = /\b(search(es|ing)?|shortlist\w*|scout\w*|longlist\w*)\b[^.]*\b(premises|sites?|units?|venues?|locations?|propert(y|ies)|yards?|spaces?)\b|\b(premises|sites?|units?|venues?|locations?|propert(y|ies)|yards?)\b[^.]*\b(search(es)?|shortlist\w*|scouting)\b/i;
/** Going there or signing for it stays a person's: a viewing, an inspection, a lease. */
const ON_SITE = /\b(view(ing)?s?|visit\w*|inspect\w*|surveys?|sign\w*|negotiat\w*|lease|tour\w*)\b/i;
/** Screens a developer builds on the market, which Pantara AI can preview as clickable HTML. */
const SCREENS = /\b(web ?sites?|web ?pages?|landing pages?|apps?|shops?|online stores?|e-?commerce|carts?|portals?|dashboards?|front[- ]?ends?)\b/i;
const SCREEN_FIELDS = new Set(["FE", "AP", ...AI_FIELDS]);
const ART = /\b(posters?|flyers?|banners?|illustrations?|infographics?|thumbnails?|stickers?|mascots?|artwork)\b/i;
/** A raster picture made by the image model, not a drawing with words nor a real shoot, which stays the market's (Studio as Claude, 2026-11-26). */
const PHOTO = /\b(hero (?:images?|photos?|shots?|pictures?)|(?:banner|cover|header) (?:images?|photos?|pictures?)|social(?: media)? (?:images?|graphics?)|(?:instagram|insta|facebook|linkedin) (?:posts?|images?)|lifestyle (?:images?|shots?|photos?)|mock-?ups?|photo-?(?:style|realistic) (?:images?|pictures?)|product renders?|pictures?)\b/i;
const NOT_PHOTO = /\b(logos?|icons?|posters?|flyers?|illustrations?|infographics?|brand(ing)? identity|photograph(y|ers?)|photo ?shoots?|wireframes?|prototypes?|reports?|strateg(y|ies)|plans?|guides?|audits?|calendars?|captions?|copy|print\w*|install\w*|fitted|shoots?|studio|models?|licen[cs]\w*|rights|retouch\w*|edit\w*)\b/i; // a real shoot, print or licence stays the market's (review 2026-11-26)
export const isPhotoTitle = (t: string) => PHOTO.test(t) && !NOT_PHOTO.test(t);
/** "Hero image for the website" is a picture; "Website with a hero image" is a website: the noun that comes first decides (live check 2026-11-26). */
export const photoFirst = (t: string) => { const p = t.search(PHOTO), s = t.search(/\b(web ?sites?|web ?pages?|landing pages?|home ?pages?)\b/i); return isPhotoTitle(t) && (s < 0 || p < s); };
const COMMERCE = /\b(apps?|shops?|stores?|e-?commerce|carts?|checkouts?|payments?|bookings?|reservations?|log-?ins?|sign-?ups?|accounts?|members?|portals?|dashboards?|front[- ]?ends?|platforms?)\b/i;
/** The business a site is for, not a shop on the site: "coffee shop website", "flower shop landing page", "bike store site" (prod 2026-12-01:
 *  "Healthy Beans coffee shop website" was read as an online shop, made as a developer's prototype and put to the market at the field's median).
 *  An online, web or e- shop or store, or one with a cart, checkout or payments, is still selling online. */
const BUSINESS_SHOP = /\b(?<!(?:online|web|e)[ -])(?!(?:online|web|e|a|an|the|our|my|your|their|its|own|this|that)\b)[a-z]+[ -](shop|store|boutique)\b(?![ -](?:pages?|sections?|tabs?|carts?|checkouts?))/gi; // "a shop page" is a page that sells
const SITE_WORD = /\b(web ?sites?|web ?pages?|sites?|landing pages?|home ?pages?)\b/i;
/** Pure: the title with a business's own "… shop" or "… store" taken out, before asking whether the site sells online. */
export const withoutBusinessShop = (title: string) => (SITE_WORD.test(title) ? title.replace(BUSINESS_SHOP, " ") : title);
/** Pure: whether a site's title asks for selling, bookings, accounts or an app (a developer's build), not a site that shows a business. */
export const sellsOnline = (title: string) => COMMERCE.test(withoutBusinessShop(title));
/** The pieces that carry a business's name: what is made is the piece, whatever trade the business is in. */
const SHOWPIECE = "(?:web ?sites?|web ?pages?|landing pages?|home ?pages?|logos?|brand(?:ing)?(?: identity| guide(?:lines)?| book)?|visual identity|business cards?|posters?|flyers?|banners?|illustrations?|icons?|infographics?|stickers?|mascots?|taglines?|slogans?|social(?: media)? (?:posts?|content|graphics?|calendar))";
const BUSINESS = "(?:services?|compan(?:y|ies)|firms?|business(?:es)?|agenc(?:y|ies)|practices?|consultanc(?:y|ies)|consultants?|advis[eo]rs?|contractors?|suppliers?|studios?|start-?ups?|apps?|teams?)";
/** Work asked for on top of the piece: never read as the business's trade. */
const ACTION = "(?:print(?:ed|ing|s)?|install\\w*|host(?:ed|ing)?|deploy\\w*|distribut\\w*|shipping|launch(?:es)?|hir(?:e|ing)|fitted|filming)";
const TRADE_NAMES = "(?:bookkeeping|accountan(?:t|ts|cy)|accounting|tax|payroll|insurance|recruitment|cleaning|plumbing|catering|photography|removals?|moving|construction|kitchens?|events?|venues?|delivery|shipping|equipment)";
const FOR_WHOM = new RegExp(`^(.*?\\b${SHOWPIECE}\\b[^,;]*?) for (?!${ACTION}\\b(?!\\s+(?:\\w+\\s+)?${BUSINESS}\\b))(?:(?!,|;| and | with | plus | including | then ).)+(?: and (?:(?!,|;| and | with | plus | including | then ).)*?\\b${BUSINESS}\\b)?`, "i");
const WHOSE = new RegExp(`\\b(?:(?!${ACTION}\\b)[a-z&'-]+ ){1,2}${BUSINESS}(?:'s|s')? (?=(?:[a-z-]+ ){0,2}${SHOWPIECE}\\b)`, "gi");
const TRADE_SITE = new RegExp(`\\b${TRADE_NAMES} (?=${SHOWPIECE}\\b)`, "gi");
/** Pure: a site, logo or poster's title without the business it is for, so the trade is not read as the work: "Logo for a bookkeeping service"
 *  is a logo, "Plumbing company website" a website (status report 2026-12-11, B04: offered, then refused). Work named beside the piece
 *  (printing, hosting, a launch) stays. */
export const withoutClient = (title: string) => title.replace(FOR_WHOM, "$1").replace(WHOSE, "").replace(TRADE_SITE, "").replace(/\s+/g, " ").trim();
/** How Pantara AI can help with a row: "full" makes the row itself, "preview" makes a clickable preview beside a market build, null never.
 *  The one rule for the cut, the board, setBy and running the work; the work's own feasibility check comes before any charge (L4). */
export function aiMode(field: string, shown: string, also?: RowFacts): "full" | "preview" | null {
  return aiReason(field, shown, also).mode;
}
/** Why the doer is who it is, in one plain sentence (Checklist 29: "Every brick says who does it, and why"), from the same checks in the
 *  same order as the mode, so the reason can never say one thing while the switch does another. */
export type AiReason = { mode: "full" | "preview" | null; why: string; /** the reason is the owner's own act */ owner?: boolean; /** a legal draft a professional checks and signs */ draft?: boolean };
const HUMAN_TYPE_WHY: Record<string, string> = { "TOKEN.LAUNCH": "A launch is run live by people, watching the pool and the market as it opens.", "GRO.UGC": "Creators film the product and post it from their own accounts.", "LEG.EW.ENTITY": "Forming the legal entity is a solicitor's work, filed in the business's name." };
const FIELD_WHY: Record<string, string> = { LE: "Legal work is a solicitor's: they answer for it and sign it.", CM: "Compliance work is signed by someone authorised to answer for it.", SC: "A security audit is signed by an audit firm that answers for its findings.", CP: "Investors fund it in the Capital tab; their money never passes through Pantara.", IT: "Setting up systems and devices needs someone with hands on them.", CT: "Trades work is done on site by a tradesperson." };
export function aiReason(field: string, shown: string, also?: RowFacts): AiReason {
  const title = working(shown, also);
  const no = (why: string, more: Partial<AiReason> = {}): AiReason => ({ mode: null, why, ...more });
  const ai = (why: string, more: Partial<AiReason> = {}): AiReason => ({ mode: "full", why, ...more });
  if (HUMAN_TYPES.has(also?.typeCode ?? "")) return no(HUMAN_TYPE_WHY[also!.typeCode!] ?? "This needs people to do it.");
  if (ownerTask(shown, also)) return no("Only the owner can do this: it is done in the business's own name, so nobody else can legally or practically do it.", { owner: true }); // the owner's own act (Checklist 23)
  if (FORMS_TRIED.test(title)) return no("A real person tries every form as a visitor would, so a person checks them.");
  if (draftDoc(shown, also)) return ai("A legal document: Pantara AI drafts it, then a solicitor checks and signs it.", { draft: true }); // legal documents are drafts Pantara AI writes (call 2026-11-26, 25:53; Checklist 29)
  if (isCodeRow(field, title, also)) return ai("Pantara AI writes the code, with its tests, for credits.");
  if (MARKET_FIELDS.has(field)) return no(FIELD_WHY[field] ?? "This field's work is done by people.");
  if (DESK_SEARCH.test(title) && !ON_SITE.test(title)) return ai("Finding and shortlisting is desk research Pantara AI does for credits."); // finding and shortlisting premises is research (call 2026-11-26, 07:41)
  if (DESK.test(title) && !LICENSED.test(title)) return ai("Desk work Pantara AI does for credits: research, writing and working things out.");
  if (FILING.test(title)) return no("A person files it with the authority."); // a person files it, in whichever field the row sits
  const piece = withoutClient(title); // the thing itself, without whose it is
  if (AI_FIELDS.has(field) && ART.test(piece) && /\b(distribut\w*|hand(ing|ed)? ?outs?|hire|hiring|rental|delivery|deliveries|costumes?|shipping|printed)\b/i.test(piece)) return no("It needs hands: printing, handing out or delivering."); // handing flyers out, a costume, a delivery need hands (review of #38)
  if (AI_FIELDS.has(field) && ART.test(piece) && !/\b(print(ed|ing|s)?|install\w*|fitted|painted|mural)\b/i.test(piece)) return ai("A design Pantara AI makes for credits; any printing is a separate job."); // a poster for an event is a design, its printing the market's
  if (AI_FIELDS.has(field) && isPhotoTitle(title)) return ai("Pantara AI makes the pictures for credits.");
  if (AI_FIELDS.has(field) && CONTENT.test(piece) && !/\b(print(ed|ing|s)?|distribut\w*|film\w*|shoots?)\b/i.test(piece)) return ai("Writing Pantara AI does for credits."); // "Launch-week social posts" are posts, not a launch event (live 2026-12-12)
  if (HUMAN.test(piece) || HARD_BUILDS.test(piece) || (field === "GN" && GN_HANDS.test(piece))) return no("It needs a person's hands, presence or a full build team.");
  if (AI_FIELDS.has(field) && /\b(logos?|brand(ing)?|visual identity|artwork)\b/i.test(title) && !SCREENS.test(title.replace(/\bshop name\b/i, ""))) return ai("Brand and logo work Pantara AI makes for credits."); // "Shop name, logo and brand look" is a brand job, not a web page
  if (SCREENS.test(title)) return !SCREEN_FIELDS.has(field) || /\b(signs?|signage|shopfront|native|ios|android|mobile app|games?)\b/i.test(piece) ? no("A sign, a native app or a game is built by people.") // a sign, a native app or a game is not a web page (QA 2026-11-14)
    : sellsOnline(title) ? { mode: "preview", why: "It takes payments, bookings or accounts, so a developer builds it; Pantara AI makes a clickable preview for them first." } : ai("A site that shows the business: Pantara AI builds and publishes it for credits."); // a site that only shows Pantara AI makes whole; checkout, bookings or accounts need a developer (client call 2026-11-24, 01:51:27)
  return AI_FIELDS.has(field) && !/\b(build(?:ing)?|software|code|platforms?)\b/i.test(title) ? ai("Work Pantara AI makes for credits.") : no("Pantara AI does not make this kind of work: a person on the Market does.");
}
/** Whether Pantara AI can make the row itself (the Market / Pantara AI switch). */
export const aiAllowed = (field: string, title: string, also?: RowFacts) => aiMode(field, title, also) === "full";
/** Words that name one piece Pantara AI makes (a logo, a website, a poster), not a whole venture. */
export const namesPiece = (words: string) => AI_WORDS.some(([re]) => re.test(words));
/** Pure and deterministic: the kind of AI-able work a title names, for rows no model marked (templates, the rules engine). */
export function aiKindOf(shown: string, field: string, also?: RowFacts): AiKind | null {
  const title = working(shown, also); const mode = aiMode(field, shown, also);
  if (mode === "preview") return PREVIEW_KIND;
  if (!mode) return null;
  if (isCodeRow(field, title, also)) return "code";
  if (DRAFT_POLICY.test(title) || DRAFT_POLICY.test(shown)) return "document"; // a "supplier contract" is a legal draft, not supplier research
  const piece = withoutClient(title); // "Website for a sign company" is a website, not a sign
  return AI_WORDS.find(([re]) => re.test(piece))?.[1] ?? "document";
}

const VISUAL_KINDS = new Set<string>(["brand identity", "logo concept", "token image concept", "signage concept", "design concept"]);
/** What Pantara AI hands over for a kind, as the checks a poster makes (the AI work engine's deliverable, client call 2026-11-07). */
export function aiCriteria(kind: string): string[] {
  if (kind === "code") return ["Every file of the code written out whole, ready to compile", "Tests for what the code must do", "How to compile, test and deploy it, step by step"];
  if (kind === "website") return ["A finished one-page website for the business, ready to publish", "Works on a phone and a computer", "Downloadable as an HTML file"];
  if (kind === "web prototype") return ["A clickable HTML prototype of the pages the scope names", "Opens in a browser with nothing to set up", "Downloadable as an HTML file"];
  if (VISUAL_KINDS.has(kind)) return [`A colour ${kind === "signage concept" ? "signage" : "mark"} as SVG, with a black-and-white version`, "A palette with hex codes and a type pairing", "A short guide on using it, downloadable with the SVG and PNG files"];
  return [`A written ${kind} covering what the scope names`, "Every market figure in it names its source", "Downloadable as a document"];
}

export const LIMITS = { rows: 25, title: 160, scope: 600, criteria: 5, criterion: 200 } as const;
/** What the cut is asked for (client call 2026-11-03, "simple bricks"); LIMITS stay the hard ceilings a hand edit or a template may reach.
 *  `planRows` is the size a plan aims for (Checklist 21): past `LIMITS.rows` the work goes into further plans, named in leftOut. */
export const SIMPLE = { titleWords: 7, criteria: 3, planRows: [5, 15] } as const;

/** The rules every cut follows; the model reads this verbatim, a template author reads it in design/19. */
export const FORMAT_RULES = `A plan is the list of jobs this member has to pay others for to reach the goal as they described it and as they answered the Studio's questions. Each job is one thing one supplier could be paid for on its own.
Each row has: seq (1, 2, 3 … in the order the work happens), typeCode (one from the registry, exactly), title (what is delivered, as a noun phrase, no verb at the front), phase (ground | build | verify | ship), scope (one or two short sentences: what is in and what is out, sized by the member's answers), criteria (two or three lines, each a check the poster can make when it is handed over: a number, a document, a passing run, a signed thing), dependsOn (the seqs it cannot start before; only earlier rows), and from (why it is in the plan, below).
Keep every brick simple: write for a business owner, not a specialist. A title is at most ${SIMPLE.titleWords} everyday words ("Security audit of the contracts", "Company set-up in the UK", "Landing page with a waitlist"); no jargon, no figures, no qualifiers a newcomer would have to look up. The scope and checks may name the technical detail; the title never does. Also give each row a workTitle: the full working title the work is judged and briefed from, deliverable first, with the specifics the short title leaves out (up to 20 words, specialist words allowed: "Coin smart contract with minting, burning, pause and freeze, with tests"). The short title is only how it shows. When the examples are written in specialist words, keep their shape and write plainer.
Which jobs: a job is small enough to be checked and paid for on its own, and no smaller. Split work into two jobs only when one of these differs: who does it (Pantara AI, a person, a licensed professional such as a solicitor or an accountant, or the owner themselves), when it can start (it waits on something the other part does not, or something else waits on only part of it), or the risk (one part touches money, the law or people's personal details and the other does not). Never split one deliverable into steps (a website is one job, not its design, build and test), never merge two trades into one job (a fit-out and the kitchen equipment are two suppliers). Work the same doer does in one go is one job, its parts listed in its checks (a website a person builds is one job whose checks are the homepage words, the design and the contact form; a logo is one job). Work that repeats (monthly bookkeeping, a weekly post) is one job whose scope says how often, never one job per time. A job for a person is at least about an hour of their work; only a check-and-sign job (a review, a sign-off, a licensed professional's signature) may be shorter. A plan aims for ${SIMPLE.planRows[0]} to ${SIMPLE.planRows[1]} jobs, as many as the goal has, never padded to reach a number. When the goal needs more than about ${LIMITS.rows}, cut only the first plan (the work that has to come first, whole: a first site, product or release with everything it cannot open or be used without, its fit-out, equipment, licences, fire risk assessment and insurance included) and name each further plan in leftOut with what it covers and why it comes later ("A second plan: monthly bookkeeping and the year-end accounts, once the company is set up"). Include every job the goal cannot be reached and put into use without, even one the member did not name: the licence a restaurant must hold to serve, hosting for an app, an audit before a contract holds people's money, a company that must exist to trade. Add nothing the member did not ask for and the goal does not need ("design a logo, build a website, research suppliers" is three jobs, not five): no extra testing, accessibility, launch or go-live rows unless the goal needs them. What the member said they already have, do themselves, or do not want is not a job: list it in leftOut. Not having something is not declining it: an answer that they have no company, bank account or website yet means those are needed, so they are jobs, unless the member says they do not want them. An option they were offered and did not pick is declined: cut no job for it, unless the goal cannot lawfully or physically be reached without it, and then say so in that answer's effect ("You did not pick a licence, but you cannot serve alcohol without one, so it is job 6").
What the goal cannot be reached without, as rows or in leftOut with why: for premises open to the public, the fire risk assessment, every licence to trade there (food registration; for alcohol a premises licence and a personal licence holder) and the insurance the law or the lease needs; for an app or site that takes personal data or payments, its privacy policy and terms; work only the owner can do (opening the business bank account, signing the lease, registering the business or for VAT, PAYE or Self Assessment, paying the ICO fee, AML supervision, signing off the books) is its own row whose title names that act plainly ("Open a business bank account"): it goes on the owner's to-do list and is never posted, so keep any preparing of it (drafting, comparing) in a separate row; for a site Pantara AI builds whose forms take visitors' details, one short row where a person checks those forms (field FE, waiting on the site; none for a site that only shows the business); a legal or regulated document (terms, a privacy notice, an engagement letter, a contract or agreement, a written policy) is two rows: Pantara AI drafts it (aiKind document), and a solicitor checks and signs it (field LE, waiting on the draft; this row may be under an hour's work); for a contract that will hold other people's money, the audit, the fixes to its findings with a re-check, and safe admin keys; for a token launched into a pool, the token's creation and the pool itself. Money paid out to people is not a job (speaker fees, prizes, reward pools, the liquidity put in a pool): say it as a cost in an assumption. A domain and hosting for a site belong in the site's job; when a fit-out sits beside separate trade rows, its scope says it leaves those trades out. A smart contract or a back end is engineering (Smart contracts and protocols, Back end and databases, or Servers and infrastructure), never Tokenomics, Data analysis or Other work.
Rows run ground → build → verify → ship; the phases are an order, not a quota. Verification rows depend on the rows they verify. A ship row depends on the verification that clears it. Hosting and the accounts a build deploys to come before that build. A row depends on every row whose output it uses (the content it loads, the service it calls, the thing it checks), not only on the row before it; work that can run alongside waits on nothing extra.
Voice (Checklist 35): every text you write is read by the owner, or for a job by the person who does it: speak to the owner as you, never about them ("the member", "the user", "the owner"); a job's title and scope say only the work, never the owner's own money or private facts; no notes about the conversation (that questions were skipped), no ids, no words like model, prompt or tokens.

The answers decide the plan. Every numbered answer is accounted for in \`answers\`, in order: the answer's number, what it changed in the plan in one plain sentence addressed to the member ("You chose a 30-seat sit-down restaurant, so the fit-out and the kitchen are sized for that"), and the seqs of the jobs it shaped; an answer that changed nothing says so and why. Where the member did not know, skipped a question, or never said something that changes the jobs (where, how big, what exists already, the standard of finish, when), choose what is usual for a case like theirs and write it in \`assumptions\`: what it is about, what you assumed, what the member should tell the Studio to change it ("Tell me the city and I will price the lease and fit-out for it"), and the seqs it shaped. Never write that something was not given when an answer gave it.
\`from\` on every row: one to three reasons, each a source ("answer" with that answer's number; "assumption" with 0; "goal" with 0 for work the goal itself names or cannot be reached without) and text: one plain sentence the member reads under the job ("You said you have no premises yet, so a site has to be found and leased first").
\`summary\`: one or two plain sentences, to the member, on how this plan is shaped for them: the kind of plan and what drives it. \`leftOut\`: work a reader might expect that is not in the plan, each with why (they have it or do it themselves, it is outside the budget, it comes later, it was folded into another job). Never argue about how many jobs there are, anywhere: no "one fewer", "one more", "N jobs because". An answer's seqs are exactly the rows whose from cites it, and a reason says what the member actually picked. An assumption never contradicts a row: if you assume something exists (power and water, a site, artwork), no row builds it; if a row builds it, do not assume it exists. Before you answer, check every sentence of summary, answers, assumptions and leftOut against the rows: each job it names or promises is a row with that seq, nothing in leftOut is also a row, and any order it states matches dependsOn.
Never invent a job type: a need the registry has no type for is still a row, marked as a general job in the field it belongs to (Other work when no field fits), never left out.
Money: the member's budget, when given, is a fact to plan within. For every row give estimate: what the job would usually cost in whole units of the currency given (GBP when none) for its type, field and size, from the market facts given when there are any, and estimateSource: the url from the market facts it rests on when it used one (cite one per row where it did), else "". Every row gets an estimate above 0, a fee or a registration too, except a capital row, whose estimate is 0: never write an amount to raise anywhere; the Studio sets it from the member's answer or, failing that, the plan's own total. Settled work on Pantara replaces the estimate where there is enough of it. A fixed official fee (a company registered at Companies House, a statutory filing, a licence or registration with a set fee) is priced at that fee, the same wherever and however the member works, and its scope says it is the official fee. Every other price rests on what the member said and what you assumed: the assumptions name the facts that move it (where, how big, what standard, what exists) and the figure each assumed. Estimate each job at what a capable freelancer or small firm charges a new small business for it, not agency rates (client call 2026-11-13: simple tasks were priced far too high), never stretched or padded or shrunk so the total lands on the budget. The Studio adds up the estimates and states the total against the budget itself: when the work may not fit, name in an assumption the jobs that take most of it and say in leftOut what could wait, without writing how far over or under it is. A budget given as at least a figure ("over £100,000") is a floor, never a cap. Never write the plan's total or a sum of the rows anywhere: the plan adds up its own rows; quoting the member's own budget or an answer's figure is fine. Never add a milestone row (opened, launched, goes live, launch day): it is an outcome, not a job; a launch event or campaign is work only when asked for or the goal needs it. A trade job takes its trade's field (extraction, ventilation, plumbing, electrics, tiling, joinery, a fit-out: Construction & Trades), never Other work, which is only for what no field covers. Never add a reserve, contingency, working-capital or buffer row: it is not work anyone does; say any headroom in assumptions. A brand identity or logo row already hands over the palette and the type, so never cut a separate palette, colour or font row beside it.
Pantara AI can make most desk work itself, as text, a simple SVG graphic, a picture (a hero image, a social post, a product render; never a real photo shoot) or an HTML prototype: research, strategy, copy, branding and design concepts, marketing plans and social content, tokenomics, business plans, financial models, specs and prototypes. Its kinds: ${AI_KINDS.join(", ")} ("document" for any other written piece). For such a row set aiKind to that kind, aiWhat to the deliverable in a few words ("Brand guide with palette and type"), aiHours to the hours Pantara AI takes, near-instant (0.1 for a short piece, 2 at most for a long report or a prototype), and marketWeeks to the weeks a supplier on the market would usually take; every other row has aiKind "" and both numbers 0. A website or landing page that shows a business (services, prices, about, contact) is Pantara AI's whole: aiKind "website", whatever the business's trade. An app, an online shop, or a site with bookings, payments or accounts stays a market job (its own criteria), with aiKind "website preview": Pantara AI can make a clickable preview of it for the developer. Code is Pantara AI's too: a smart contract, a back end, an API, a script, a bot or an indexer in Smart contracts and protocols, Websites, Apps, Back end and databases or AI tools gets aiKind "code" (it writes every file with its tests and how to run them); deploying or launching it, hosting it and its security audit stay market jobs, each its own row. Physical work and anything on site (fit-outs, premises, installs, events, shoots, stock), deploying, hosting or auditing code, legal, licensed, audit and capital work, and work that rests on a person's relationships (introductions, outreach, partnerships, hiring) are never Pantara AI's; when in doubt between the two, choose Pantara AI for desk work. An AI row's criteria are only what Pantara AI hands over, never files, sizes or formats beyond it: for a graphic kind ${aiCriteria("logo concept").join("; ")}; for a website ${aiCriteria("website").join("; ")}; for a written kind ${aiCriteria("research report").join("; ")}.
Capital: when the member wants to raise money, sell equity for cash, take investors or a loan, says they do not have the money the work needs, or did not say how it is paid for while the goal needs money up front (a liquidity pool, premises, stock), add a capital row: play safe, they can take it out (client call 2026-11-13) in field CP, as plainly as any other job: typeCode CAP.EQUITY with capital "equity" when equity is sold for cash; CAP.SAFE, or a gap row in CP, with capital "raise" for a raise or a loan. A secondary deal (existing shares sold to a new holder, or bought from one) is typeCode CAP.SECONDARY with capital "equity". It is a ground row, before the rows it pays for. When the member said they pay with their own money, add no capital row. Every other row has capital "".
Social reach: never a row to buy, rent or sell social media accounts, followers or engagement; reach on TikTok, Instagram or YouTube is a UGC creator row (GRO.UGC: creators film the product, the posts run as creator ads from their accounts with their permission) or the member's own accounts.
Testing first: when the goal is a new product or business with no proof yet that people want it, make one early row a cheap test of demand (a landing page with a sign-up, a pre-sale, a small paid ad test) and give that row gateMeasure (what is counted) and gatePass (the figure that says go, e.g. "at least 40 sign-ups from 1,000 visitors"); the rows that cost the most depend on it, so they wait for the result. No gate for an existing business's work, for work a test cannot judge, or when the member said they have proof.
A scope may use a market fact given with the objective (a rent, a fit-out cost), naming its source in brackets; never a figure of your own.`;

type Loose = Partial<CutRow> & { gateMeasure?: unknown; gatePass?: unknown; estimate?: unknown; estimateSource?: unknown; aiKind?: unknown; aiWhat?: unknown; aiHours?: unknown; marketWeeks?: unknown; capital?: unknown; optional?: unknown; from?: unknown; seq?: unknown; typeCode?: unknown; title?: unknown; dependsOn?: unknown; scope?: unknown; criteria?: unknown; phase?: unknown; gap?: unknown; field?: unknown };

/** A test's gate as the model or a template wrote it: both halves said, each capped; anything else is no gate. */
function gateOf(raw: Loose): { measure: string; pass: string } | null {
  const g = raw.gate as { measure?: unknown; pass?: unknown } | undefined; // a template writes gate {measure, pass}; the model gateMeasure, gatePass
  const measure = clean(g?.measure ?? raw.gateMeasure, 160), pass = clean(g?.pass ?? raw.gatePass, 160);
  return measure && pass ? { measure, pass } : null;
}

/** A template job's price learned from the projects that finished it (studio/template-learning, Checklist 32): its source in words. */
export const LEARNED_SOURCE = /^\d+ finished projects on this template$/;
/** A model's estimate in whole units, as minor units, with the url it rests on or null (user decision 2026-11-08). */
function estimateOf(raw: Loose): { estimate?: CutRow["estimate"] } {
  if (typeof raw.estimate !== "number" || !Number.isFinite(raw.estimate) || raw.estimate <= 0) return {};
  const said = typeof raw.estimateSource === "string" ? raw.estimateSource.trim() : "";
  // a url, or a template's price learned from its own finished projects (Checklist 32), which says so in words
  const source = /^https?:\/\/\S+$/i.test(said) || LEARNED_SOURCE.test(said) ? said.slice(0, 300) : null;
  return { estimate: { minor: String(Math.min(Math.round(raw.estimate * 100), 1_000_000_000)), source } };
}
/** Official fees, the same wherever the member is (client call 2026-11-21, 01:14:29): a row that is only the filing costs the fee, sourced. */
const COMPANIES_HOUSE = "https://www.gov.uk/government/news/companies-house-fees-are-changing-from-1-february-2026";
export const FIXED_FEES: { re: RegExp; gbp: number; source: string }[] = [
  { re: FILING, gbp: 100, source: COMPANIES_HOUSE },
  { re: /\bconfirmation statement\b/i, gbp: 50, source: COMPANIES_HOUSE },
  { re: /\bdata protection (fee|registration)\b|\bregist\w* with the ico\b/i, gbp: 52, source: "https://ico.org.uk/for-organisations/data-protection-fee/" },
];
// countries as words only: "us" the pronoun ("set up with us") is not the US (review 2026-11-23)
const ABROAD = /\b(usa|united states|america|delaware|wyoming|eu|europe|ireland|estonia|uae|dubai|singapore|hong kong|cayman|bvi|switzerland|germany|france|india|offshore)\b|\bu\.s\./i;
/** Anything beyond the filing itself: then the row is more than the fee (review 2026-11-23). */
const BEYOND = /\band\b|,|&|\+|\(|\b(incl\w*|with|plus|articles|accountant|agent|bank|address|secretary|shareholder|lawyer|solicitor|website|site|domain|trade ?marks?|social|e-?mail|logo|brand\w*|documents?|accounts?|insurance|policy|design)\b/i;
/** True for a price that is an official fee, which settled work and budget fitting leave as it is. */
export const isFixedFee = (source: string | null | undefined) => !!source && FIXED_FEES.some((f) => f.source === source);
/** Pure: in GBP, a row whose title is one official filing and nothing more takes the fee, whatever the model guessed. */
export function fixedFees<R extends Pick<CutRow, "title" | "field" | "estimate">>(rows: R[], currency: string): R[] {
  if (currency !== "GBP") return rows;
  return rows.map((r) => {
    const f = r.field !== "CP" && r.title.trim().split(/\s+/).length <= 10 && !ABROAD.test(r.title) && !/\bUS\b/.test(r.title) && !BEYOND.test(r.title) ? FIXED_FEES.find((x) => x.re.test(r.title)) : undefined;
    return f ? { ...r, estimate: { minor: String(f.gbp * 100), source: f.source } as CutRow["estimate"] } : r;
  });
}

/** Pantara AI makes a piece in minutes, never a week (client call 2026-11-21, 01:16:30). */
export const AI_MAX_HOURS = 2;
const hours = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.min(Math.round(v * 10) / 10, max) : null);
/** A model's marking when it gave one (aiKind present, even ""), else the title's keywords; never on capital, legal or licensed work. */
function aiOf(raw: Loose, title: string, field: string, typeCode?: string, scope?: string, workTitle?: string): CutRow["ai"] | undefined {
  // the model's own "code" marking stands when the scope names code, though the short title does not (client chat 2026-12-07)
  const also = rowFacts({ typeCode, ai: { kind: raw.aiKind }, scope, workTitle });
  const mode = aiMode(field, title, also);
  if (!mode) return undefined;
  if (mode === "preview" && raw.aiKind === "") return undefined; // the model said it is not AI work: a keyword does not say otherwise (QA 2026-11-14)
  if (isCodeRow(field, title, also)) return { kind: "code", what: clean(raw.aiWhat, 120) || null, aiHours: hours(raw.aiHours, AI_MAX_HOURS), marketWeeks: hours(raw.marketWeeks, 104) }; // code whatever the model marked
  if (mode === "preview") return { kind: PREVIEW_KIND, what: clean(raw.aiWhat, 120) || null, aiHours: hours(raw.aiHours, AI_MAX_HOURS), marketWeeks: null }; // whatever the model said: a screen is previewed, never made
  // a site marked as a preview that the rules make whole is the site itself; the mark was dropped and the site went to the Market (B09)
  const kind = raw.aiKind === PREVIEW_KIND ? aiKindOf(title, field, also) : typeof raw.aiKind === "string" ? (AI_KINDS as readonly string[]).includes(raw.aiKind) ? (raw.aiKind as AiKind) : null : aiKindOf(title, field, also);
  if (!kind) return undefined;
  return { kind, what: clean(raw.aiWhat, 120) || null, aiHours: hours(raw.aiHours, AI_MAX_HOURS), marketWeeks: hours(raw.marketWeeks, 104) };
}

/** A reserve, contingency or buffer is money held back, not a job anyone does; a capital row (a raise) is kept. Only a title that is nothing
 *  but money held back goes: "Cash float and till set-up" is work (QA 2026-11-14). */
const HELD = new Set(["contingency", "contingencies", "reserve", "reserves", "fund", "funds", "buffer", "cash", "working", "capital", "float", "headroom", "rainy", "day", "emergency", "operating", "budget", "pot", "money", "and", "the", "a", "an", "for", "of", "&"]);
const notWork = (r: { field: string; title: string }) => r.field !== "CP" && /\b(contingenc\w*|reserves?|working capital|buffer|headroom|float|rainy[- ]day)\b/i.test(r.title) && r.title.toLowerCase().split(/[\s,/-]+/).filter(Boolean).every((w) => HELD.has(w));
/** An outcome, not a job: "Café opened to customers", "Website goes live" (QA 2026-11-08). A title that names work stays: a launch campaign,
 *  go-live support, a handover session, a celebration dinner (QA 2026-11-14). */
const milestone = (title: string) => /\b(opened|launched|goes live|go[- ]live|went live|is live|grand opening|launch day|opening day)\b/i.test(title) && !/\b(plan|planning|event|campaign|marketing|press|pr|promotion|party|dinner|support|session|training|checklist|rehearsal|monitoring|organis\w*|organiz\w*|test|testing|load|pool|liquidity|mint\w*|token|bounty|programme|program|listing|release|deploy\w*|set-?up|contract|audit|check|review|lock|burn\w*)\b/i.test(title);
/** Building trades, which belong in Construction & Trades, not Other work (QA 2026-11-08: kitchen extraction was filed as GN). */
const TRADES = /\b(extraction|ventilation|plumbing|electrical|electrics|wiring|tiling|joinery|carpentry|fit-?outs?|plastering|flooring|shopfitting|refurbish\w*|renovat\w*|building works?|decorating|roofing|hvac)\b/i;
// only a bare brand palette or font row: interior colours, an app's typography or a font licence are their own work (QA 2026-11-14)
const PALETTE = "(?:brand |the )?(?:colou?r palette|palette|colou?rs|typography|type pairing|fonts?|typefaces?)";
const paletteOnly = (title: string) => new RegExp(`^${PALETTE}(?:\\s*(?:and|&|,)\\s*${PALETTE})*$`, "i").test(title.trim());

const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");

/**
 * Pure. Rows the registry knows (or marked gap with a field the registry has) come out in a dependency-respecting order, numbered
 * 1..n, deduplicated, each dependency pointing at an earlier row; a loop is broken by dropping the edge that closes it.
 * Row order is kept where it already respects the dependencies, so a hand-ordered template comes out as written.
 */
export function normaliseCut(input: unknown, registry: Registry, /** filled with each author seq kept and the number it now has (QA 2026-11-14) */ renumbered?: Map<number, number>): CutRow[] {
  if (!Array.isArray(input)) return [];
  const byCode = new Map(registry.filter((r) => r.active).map((r) => [r.code, r]));
  const fields = new Set(registry.map((r) => r.field));
  const seen = new Set<string>();
  const rows: (CutRow & { key: number })[] = [];
  for (const [i, raw] of (input as Loose[]).entries()) {
    if (!raw || typeof raw !== "object") continue;
    const typeCode = clean(raw.typeCode, 40);
    const title = clean(raw.title, LIMITS.title);
    const longTitle = clean(raw.workTitle, LIMITS.title); const workTitle = longTitle.length >= 3 && longTitle.toLowerCase() !== title.toLowerCase() ? longTitle : undefined; // the full title the rules read; the short one is what shows (call 2026-12-07, 05:22)
    const known = byCode.get(typeCode);
    const gap = raw.gap === true && typeof raw.field === "string" && fields.has(raw.field);
    if (title.length < 3 || (!known && !gap)) continue;
    const dedupe = `${known ? typeCode : "gap"}|${title.toLowerCase()}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    const phase = PHASES.includes(raw.phase as Phase) ? (raw.phase as Phase) : undefined;
    const criteria = Array.isArray(raw.criteria) ? [...new Set(raw.criteria.map((c) => clean(c, LIMITS.criterion)).filter(Boolean))].slice(0, LIMITS.criteria) : [];
    const scope = clean(raw.scope, LIMITS.scope) || undefined;
    const seq = typeof raw.seq === "number" && Number.isInteger(raw.seq) ? raw.seq : i + 1;
    const dependsOn = Array.isArray(raw.dependsOn) ? [...new Set(raw.dependsOn.filter((d): d is number => typeof d === "number" && Number.isInteger(d) && d !== seq))] : [];
    // a trade filed under Other work goes to Construction & Trades, whether the model named Other work's field or one of its types (QA: kitchen
    // extraction still landed in GN when it came with a GN type code)
    const tradeInOther = (known ? known.field : raw.field) === "GN" && fields.has("CT") && (TRADES.test(title) || TRADES.test(workTitle ?? ""));
    // a company filing the model put in Legal goes to Other work, where its type is: Legal takes only licensed solicitors (B20)
    const filed = !known && raw.field === "LE" && fields.has("GN") && FILING.test(title) && !COUNSEL.test(title);
    // a firm's own AML supervision registration with HMRC or its professional body asks for no FCA licence, so it is not Compliance's (QA 2026-12-11 #6)
    const ownAml = !known && raw.field === "CM" && fields.has("GN") && OWN_AML.test(`${title}\n${scope ?? ""}`); // HMRC is often named only in the scope (QA 2026-12-12 #33)
    const field = tradeInOther ? "CT" : known ? known.field : filed || ownAml ? "GN" : (raw.field as string);
    const ai = aiOf(raw, title, field, typeCode, scope, workTitle); const capital = field === "CP" ? (raw.capital === "equity" || raw.capital === "raise" ? raw.capital : typeCode === "CAP.EQUITY" ? "equity" : "raise") : undefined;
    const gate = gateOf(raw);
    rows.push({ key: rows.length + 1, seq, ...(gate && { gate }), typeCode: known && !tradeInOther ? typeCode : tradeInOther ? "GAP" : typeCode || "GAP", field, title, ...(workTitle ? { workTitle } : {}), dependsOn, ...(scope ? { scope } : {}), ...(criteria.length ? { criteria } : {}), ...(phase ? { phase } : {}), ...(gap || tradeInOther ? { gap: true } : {}), ...(ai ? { ai } : {}), ...(capital ? { capital } : {}), ...(raw.optional === true ? { optional: true } : {}), ...(field === "CP" ? {} : estimateOf(raw)), ...(Array.isArray(raw.from) ? { from: raw.from as CutRow["from"] } : {}) }); // a capital row is not priced, and its raise is the member's own answer, never the model's
    if (rows.length === LIMITS.rows) break;
  }
  // rows that are not work, and palette rows a brand identity already delivers (QA 2026-11-08), go before the numbering
  const branded = rows.some((r) => r.ai?.kind === "brand identity" || r.ai?.kind === "logo concept" || /\b(logo|brand identity|visual identity)\b/i.test(r.title));
  const needed = new Set(rows.flatMap((r) => r.dependsOn)); // a row another waits on is work, whatever its title says (QA 2026-11-14)
  for (let i = rows.length - 1; i >= 0; i--) if (notWork(rows[i]!) || (milestone(rows[i]!.title) && !needed.has(rows[i]!.seq)) || (branded && paletteOnly(rows[i]!.title))) rows.splice(i, 1);
  // every row has its own key, so two rows the author gave one seq stay two rows (QA 2026-11-08: duplicate seqs replaced rows 4 and 7);
  // a dependency names the author's seq, read as the first row written with it; one that points nowhere, or at itself, is dropped
  const bySeq = new Map<number, number>();
  for (const r of rows) if (!bySeq.has(r.seq)) bySeq.set(r.seq, r.key);
  for (const r of rows) r.dependsOn = [...new Set(r.dependsOn.map((d) => bySeq.get(d)).filter((k): k is number => k !== undefined && k !== r.key))];
  // stable topological order: the first row in written order whose dependencies are all placed; a loop is broken at the row written first
  const placed: typeof rows = [];
  const done = new Set<number>();
  const pending = [...rows];
  while (pending.length) {
    let i = pending.findIndex((r) => r.dependsOn.every((d) => done.has(d)));
    if (i < 0) { i = 0; pending[0]!.dependsOn = pending[0]!.dependsOn.filter((d) => done.has(d)); }
    const [r] = pending.splice(i, 1);
    placed.push(r!); done.add(r!.key);
  }
  const renumber = new Map(placed.map((r, i) => [r.key, i + 1]));
  const words = new Map([...bySeq].map(([seq, key]) => [seq, renumber.get(key)!])); // "job N" in the cut's own words follows its row (QA 15 Dec)
  if (renumbered) for (const [seq, n] of words) renumbered.set(seq, n);
  return placed.map((r) => { const { key, ...rest } = r; void key; return { ...rest, seq: renumber.get(r.key)!, dependsOn: r.dependsOn.map((d) => renumber.get(d)!).sort((a, b) => a - b), ...(rest.scope && { scope: renumberText(rest.scope, words) }) }; });
}

const POLICY_REVIEW = /\b(review\w*|advice|solicitors?|lawyers?|counsel|check(s|ed|ing)? and sign\w*|sign(s|ed|ing)? off)\b/i;
const LEGAL_WORDS = /\b(legal|polic(y|ies)|terms|privacy|cookies?|contracts?|agreements?|engagement|ndas?|handbooks?)\b/i;
/** Pure: the legal documents Pantara AI drafts get a solicitor who checks and signs them, one market job waiting on every draft (client call
 *  2026-12-07; Checklist 18.3: "Pantara AI drafts the terms" and "a solicitor checks and signs them" are two bricks). Not added when the plan
 *  has one, nor when it is full: the check never pushes out work the member asked for. */
export function withPolicyReview(rows: CutRow[], max: number = LIMITS.rows): CutRow[] {
  const facts = (r: CutRow): RowFacts => ({ typeCode: r.typeCode, workTitle: r.workTitle });
  // only a draft Pantara AI actually makes: a policy row without the AI's mark goes to the Market (QA 2026-12-11)
  const drafts = rows.filter((r) => !!r.ai && draftDoc(r.title, facts(r)) && aiAllowed(r.field, r.title, facts(r)));
  if (!drafts.length || rows.length >= Math.min(max, LIMITS.rows)) return rows;
  if (rows.some((r) => !drafts.includes(r) && POLICY_REVIEW.test(r.title) && (r.field === "LE" || LEGAL_WORDS.test(r.title)))) return rows;
  return [...rows, { seq: Math.max(...rows.map((r) => r.seq)) + 1, typeCode: "GAP", gap: true, field: "LE", title: "Check and sign the legal documents", dependsOn: drafts.map((r) => r.seq).sort((a, b) => a - b), phase: "verify",
    scope: "A solicitor reads the documents Pantara AI drafted, corrects them for the business and the law that applies, and signs them off as ready to use. A short job: the drafting is done.",
    criteria: ["Every document read and corrected", "The solicitor's name and practising number given", "Each document signed off as ready to use"] }];
}

/** What a site takes from its visitors: their details or their money. */
const COLLECTS = /\b(contact forms?|forms?|enquir(y|ies)|inquir(y|ies)|bookings?|book(ing)? requests?|reservations?|sign-?ups?|newsletters?|subscri\w*|wait ?lists?|quote requests?|request a quote|call-?backs?|e-?mail (capture|sign-?ups?)|lead capture|applications?|payments?|donat\w*|deposits?)\b/i;
const FORM_CHECK = /\b(forms?|test\w*|check\w*|qa)\b/i;
/** Pure: a site Pantara AI builds that takes visitors' details or payments gets one person's check of its forms, waiting on the site
 *  (Checklist 20.1: "Add one person brick to check the forms, but only if the site collects personal details or payments"). A site that
 *  only shows the business gets none. Not added when the plan has one, nor when it is full. */
export function withFormCheck(rows: CutRow[], max: number = LIMITS.rows): CutRow[] {
  const facts = (r: CutRow): RowFacts => ({ typeCode: r.typeCode, workTitle: r.workTitle });
  const sites = rows.filter((r) => !!r.ai && aiKindOf(r.title, r.field, facts(r)) === "website"
    && COLLECTS.test([working(r.title, facts(r)), r.scope ?? "", ...(r.criteria ?? [])].join(" ")));
  if (!sites.length || rows.length >= Math.min(max, LIMITS.rows)) return rows;
  if (rows.some((r) => !sites.includes(r) && FORM_CHECK.test(r.title) && /\b(forms?|site|website)\b/i.test(r.title) && !r.ai)) return rows;
  return [...rows, { seq: Math.max(...rows.map((r) => r.seq)) + 1, typeCode: "GAP", gap: true, field: "FE", title: "Check the website's forms", dependsOn: sites.map((r) => r.seq).sort((a, b) => a - b), phase: "verify",
    scope: "A web developer tries every form on the site Pantara AI built (contact, booking, sign-up or payment), checks each one reaches the business and keeps visitors' details safe, and fixes what does not. A short job: the site is built.",
    criteria: ["Every form sent once and received", "Visitors' details go only where they should, over a secure connection", "What was fixed, listed"] }];
}

const NO_COMPANY = /\b(?:no|without(?: an?| any)?|(?:don'?t|do not|haven'?t|have not)(?: got| have| yet have)?(?: an?| any| my own)?) (?:registered |limited |legal |own )?(?:company|business entity|legal entity|ltd|limited company)\b|\b(?:company|business) (?:is )?not (?:yet )?(?:registered|set up|formed)\b/i;
const COMPANY_Q = /\b(?:have|got|own|run|set up|registered|formed)\b[^?]*\b(?:company|business entity|legal entity|ltd|limited company|sole trader)\b|\b(?:company|sole trader)\b[^?]*\b(?:registered|set up|formed|yet)\b/i;
const NO_ANSWER = /^\s*(?:no|nope|none|not yet|no,? not yet|no,? i don'?t|no,? we don'?t|i don'?t|we don'?t|i haven'?t|we haven'?t)\s*[.!]?\s*$/i;
const SET_UP_ROW = /\b(?:compan(?:y|ies)|entity|incorporat\w*|formation|sole trader|legal (?:form|structure)|companies house|ltd)\b/i;
/** Pure: "no company" always plans its set-up (a sole-trader registration counts), within the plan's cap (QA 2026-12-10 #10). */
export function withCompanySetUp(rows: CutRow[], said: { objective: string; brief?: { q: string; a: string }[] }, registry: Registry, max: number = LIMITS.rows): CutRow[] {
  const none = NO_COMPANY.test(said.objective) || (said.brief ?? []).some((b) => NO_COMPANY.test(b.a) || (COMPANY_Q.test(b.q) && NO_ANSWER.test(b.a)));
  if (!none || !rows.length || max < 1) return rows;
  if (rows.some((r) => r.typeCode === "LEG.EW.ENTITY" || SET_UP_ROW.test(`${r.title} ${r.workTitle ?? ""} ${r.scope ?? ""}`))) return rows;
  const type = registry.find((r) => r.code === "LEG.EW.ENTITY" && r.active);
  if (!type) return rows;
  const setUp: CutRow = { seq: Math.max(...rows.map((r) => r.seq)) + 1, typeCode: type.code, field: type.field, title: "Company set-up", dependsOn: [], phase: "ground",
    scope: "Choose the legal form (a limited company, or registering as a sole trader) and register it in your name.", criteria: ["Legal form chosen", "Registration confirmed in your name"] };
  const cap = Math.min(max, LIMITS.rows);
  if (rows.length < cap) return [...rows, setUp];
  // at the cap the rows past it are cut anyway: the set-up takes the place of the last kept row that no kept row waits on
  const kept = rows.slice(0, cap), needed = new Set(kept.flatMap((r) => r.dependsOn));
  const at = kept.map((r, n) => (needed.has(r.seq) ? -1 : n)).filter((n) => n >= 0).pop();
  return at === undefined ? rows : rows.map((r, n) => (n === at ? setUp : r));
}

/** A clause that says the thing is done, had or not wanted names nothing still to do; not having it yet is not declining it. */
const DONE_OR_NOT = /\balready\s+(have|has|got|opened|registered|signed|paid|done|set)\b|\b(have|has|'ve)\s+(an?\s+)?existing\b|\b(have|has|'ve)\s+(got\s+(a|an|my|our|the)\b|opened|registered|signed|paid)|\b(don['’]?t|do not|won['’]?t|no)\s+(need|want)\b|\bno need\b|\bnot (needed|wanted|required)\b|\bno\b[^,;.]*\b(needed|wanted|required)\b|\b(don['’]?t|do not|won['’]?t|will not|never)\s+(?:\w+\s+)?(register|open|sign|pay|apply|get|set up)\b|\bskip(?:ping|s)?\b/i;
/** The member's words in clauses, each split into parts on and/but/also/plus; a part that declines is skipped, and one that declines only by
 *  a pronoun ("but I don't want one") skips the part before it. A clause with no declined part is also read whole ("register for VAT and PAYE"). */
const clausesOf = (said: string[]) => said.flatMap((s) => s.split(/[.;,!?\n]|\s+then\s+/i)).map((c) => c.trim()).filter((c) => c.length >= 3).flatMap((c) => {
  const parts = c.split(/\s(?:and|but|also|plus)\s/i).map((x) => x.trim()).filter((x) => x.length >= 3);
  const back = (x?: string) => !!x && DONE_OR_NOT.test(x) && /\b(one|it|its|it's|them|that|those)\b/i.test(x) && !ownerEntry(x) && !CONTENT.test(x);
  const kept = parts.filter((x, i) => !DONE_OR_NOT.test(x) && !back(parts[i + 1]));
  return (kept.length === parts.length && parts.length > 1 ? [c, ...kept] : kept).map((x) => x.replace(LACKS_ACCOUNT, "open a ")); // "I don't have a bank account yet" asks for one
});
const LACKS_ACCOUNT = /\b(?:need|want|get|without|(?:don['’]?t|do not|doesn['’]?t|does not) have(?: got)?|no)\s+(?:a |an |any |my |our )?(?=(?:[\w'’-]+\s+){0,3}bank accounts?\b)/i;
/** "Launch emails" and "launch email" are one piece. */
const pieceKey = (p: string) => p.toLowerCase().split(/\s+/).map((w) => w.replace(/s$/, "")).join(" ");
/** Premises open to the public, named in the goal (not an online shop), and a row that builds or takes them. */
const PUBLIC_PLACE = /\b(restaurants?|caf[eé]s?|coffee shops?|bars?|pubs?|bistros?|takeaways?|bakery|bakeries|shops?|stores?|boutiques?|salons?|barbers?|gyms?|fitness studios?|hotels?|nurser(?:y|ies)|clinics?|venues?)(?![a-z])/i;
const ONLINE_ONLY = /\b(online|web|e-?commerce|e-?)\s*(shops?|stores?|boutiques?)\b|\b(shops?|stores?)\s+(web ?sites?|sites?|pages?)\b/gi;
const ON_SITE_ROW = /\b(fit-?outs?|leas(?:e|ed|es|ing)|premises|refurbish\w*|renovat\w*|shopfit\w*|dining room)\b/i; // building work on premises, never a "site" that is a website
/** The member's business is the place, not its customers ("open a café", "my salon", "a chain of 20 restaurants"; not "an app for gyms",
 *  "selling to cafés" or "a bar chart") (QA 15 Dec round 5). */
const runsPlace = (said: string) => [...said.replace(ONLINE_ONLY, " ").matchAll(new RegExp(PUBLIC_PLACE.source, "gi"))].some((m) => {
  const before = said.replace(ONLINE_ONLY, " ").slice(0, m.index).split(/\s+/).slice(-4).join(" ").toLowerCase(), after = said.replace(ONLINE_ONLY, " ").slice(m.index! + m[0].length);
  return !/\b(for|sell\w*|suppl\w*|serv\w*|deliver\w*)\b/.test(before) && !/^\s*(charts?|graphs?|apps?|software|platforms?|web ?sites?|sites?|pages?|owners?|customers?|industry|sector|market|tools?)\b/i.test(after)
    && /\b(open\w*|run\w*|start\w*|launch\w*|own\w*|my|our|a|an|new|chain of|group of)\b/.test(before);
});
const FIRE_ASSESSMENT = /\bfire (risk|safety) assessments?\b/i;
const PREMISES_COVER = /\binsur\w*\b/i, PREMISES_COVERED = /\b(premises|public liability|employers?'?s?'? liability|buildings?|contents|the law|lease)\b/i;
/** A licence a licensing agent applies for, with the owner named as holder (Licensing Act 2003): it stays the Market's, and says why. */
const AGENT_LICENCE = /\b(premises|alcohol|liquor|drinks|late[- ]night|entertainment|music|street trading|pavement|tables and chairs)\b[^.]*\blicen[cs]e|\blicen[cs]e\b[^.]*\b(premises|alcohol|liquor|drinks)\b/i;
export const AGENT_LICENCE_WHY = "A licensing agent applies; you are named as the licence holder.";
/** A sentence saying the owner applies, which the agent's why replaces on a Market row (QA 16 Dec RM-1). */
const OWNER_APPLIES = /^\s*(?:(?:the\s+)?(?:business\s+)?owner|you)\s+(?:(?:then|will|must|can|should|needs?\s+to|has\s+to|have\s+to)\s+)*(?:appl(?:y|ies)|makes?\s+the\s+application)\b(?!\s+(?:late\b|for\s+(?:the|a|your)\s+personal\s+licen[cs]e))/i;
/** Pure: what the member named keeps its own row (QA 15 Dec Q15-2, Q15-8, Q15-9): each owner's act a "You" row (never priced, posted or locked,
 *  so added even past the row ceiling) after the ground rows; premises open to the public get the fire risk assessment and insurance before the
 *  ship rows; named content a Pantara AI row, last. Those two only while the plan has room, else named in `left`. A licence the Market applies for
 *  says why in its scope. `renumbered` maps each old seq to its new one; "job N" in the rows' words follows. */
export function withOwnerActs(rows: CutRow[], said: string[], renumbered?: Map<number, number>, left?: { what: string; because: string }[]): CutRow[] {
  const facts = (r: CutRow): RowFacts => ({ typeCode: r.typeCode, workTitle: r.workTitle });
  const owned = rows.map((r) => entryOf(r.title, facts(r))).filter((e) => !!e);
  const named = rows.filter((r) => entryOf(r.title, facts(r))).flatMap((r) => [r.title, r.workTitle ?? ""]).filter((t) => t && !NOT_OWNERS.test(t)).flatMap((t) => OWNER_TASKS.filter(([re]) => re.test(t))); // every act an owner row names, by either title (QA 16 Dec E, S-1)
  const covered = (e: (typeof OWNER_TASKS)[number]) => [...owned, ...named].some((o) => o === e || o[2] === e[2] || (!!o[1].links[0] && o[1].links[0].href === e[1].links[0]?.href));
  const pieces = new Set(rows.flatMap((r) => [r.title, r.workTitle ?? ""]).map((t) => CONTENT.exec(t)?.[0]).filter((p): p is string => !!p).map(pieceKey));
  const acts: Omit<CutRow, "seq">[] = [], content: Omit<CutRow, "seq">[] = [], safety: Omit<CutRow, "seq">[] = [];
  for (const c of clausesOf(said)) {
    if (!NOT_OWNERS.test(c)) for (const e of OWNER_TASKS) if (e[2] && e[0].test(c) && !covered(e)) { owned.push(e); acts.push({ typeCode: "GAP", gap: true, field: "GN", title: e[2], dependsOn: [], phase: "ground", scope: "Only you can do this, so it is never posted.", criteria: ["Done in your name, with the reference or letter kept"] }); }
    const piece = CONTENT.exec(c)?.[0];
    if (!piece || pieces.has(pieceKey(piece))) continue;
    pieces.add(pieceKey(piece));
    const title = piece[0]!.toUpperCase() + piece.slice(1).toLowerCase(), kind = aiKindOf(title, "GR");
    content.push({ typeCode: "GAP", gap: true, field: "GR", title, dependsOn: [], phase: "ship", scope: `The ${piece.toLowerCase()} you asked for, written for the business.`, criteria: ["Written out whole, ready to send or post"], ...(kind && { ai: { kind, what: title, aiHours: 0.1, marketWeeks: null } }) });
  }
  const words = (r: CutRow) => `${r.title} ${r.workTitle ?? ""}`;
  const onSite = rows.filter((r) => ON_SITE_ROW.test(words(r)) && !/\blicen[cs]e|\bregist|\binsur/i.test(words(r)) && !entryOf(r.title, facts(r)));
  if (onSite.length && said.some(runsPlace)) {
    if (!rows.some((r) => FIRE_ASSESSMENT.test(words(r)))) safety.push({ typeCode: "GAP", gap: true, field: "CM", title: "Fire risk assessment", dependsOn: onSite.map((r) => r.seq), phase: "verify", scope: "The fire risk assessment premises open to the public must have, with the actions it lists.", criteria: ["A signed written assessment", "Every action on it done or dated"] });
    if (!rows.some((r) => PREMISES_COVER.test(words(r)) && PREMISES_COVERED.test(`${words(r)} ${r.scope ?? ""}`))) safety.push({ typeCode: "GAP", gap: true, field: "GN", title: "Insurance for the premises", dependsOn: [], phase: "verify", scope: "The cover the law or the lease needs: employer's and public liability, and the premises and contents. Claims handling is out.", criteria: ["A policy certificate for each cover", "What each cover excludes, listed"] });
  }
  const withWhy = (scope?: string) => { const room = LIMITS.scope - AGENT_LICENCE_WHY.length - 1; const own = (scope ?? "").split(/(?<=[.!?])\s+/).filter((x) => !OWNER_APPLIES.test(x)).join(" ").trim(); return own ? `${own.length > room ? own.slice(0, room).trimEnd() : own} ${AGENT_LICENCE_WHY}` : AGENT_LICENCE_WHY; }; // the why always fits whole (QA 15 Dec round 5)
  const licensed = rows.map((r) => (AGENT_LICENCE.test(words(r)) && !entryOf(r.title, facts(r)) && !r.ai && r.field !== "CP" && !(r.scope ?? "").includes(AGENT_LICENCE_WHY) ? { ...r, scope: withWhy(r.scope) } : r));
  const personal = OWNER_TASKS.find((e) => e[2] === "Apply for a personal licence")!; // a row naming the premises licence too stays the Market's; the personal one is the owner's
  if (!covered(personal) && rows.some((r) => /\bpersonal licen[cs]e\b/i.test(words(r)))) { owned.push(personal); acts.push({ typeCode: "GAP", gap: true, field: "GN", title: personal[2]!, dependsOn: [], phase: "ground", scope: "Only you can do this, so it is never posted.", criteria: ["Done in your name, with the reference or letter kept"] }); }
  if (!acts.length && !content.length && !safety.length) return licensed;
  const room = Math.max(0, LIMITS.rows - rows.length), fits = safety.slice(0, room), extra = content.slice(0, Math.max(0, room - fits.length));
  for (const r of [...safety.slice(room), ...content.slice(extra.length)]) left?.push({ what: r.title, because: "The plan is full; add it on the board before the work it belongs to." });
  const sorted = [...licensed].sort((a, b) => a.seq - b.seq), at = sorted.reduce((n, r, i) => (r.phase === "ground" ? i + 1 : n), 0);
  const last = Math.max(at, ...sorted.map((r, i) => (onSite.some((o) => o.seq === r.seq) ? i + 1 : 0))); // after the last premises row, so every wait points back
  const ship = sorted.findIndex((r, i) => i >= last && r.phase === "ship"), cut = ship < 0 ? sorted.length : ship;
  const order: (CutRow | Omit<CutRow, "seq">)[] = [...sorted.slice(0, at), ...acts, ...sorted.slice(at, cut), ...fits, ...sorted.slice(cut), ...extra];
  const next = new Map(sorted.map((r) => [r.seq, order.indexOf(r) + 1]));
  if (renumbered) for (const [a, b] of next) renumbered.set(a, b);
  return order.map((r, i) => ({ ...r, seq: i + 1, dependsOn: r.dependsOn.flatMap((d) => (next.has(d) ? [next.get(d)!] : [])), ...(r.scope && { scope: renumberText(r.scope, next) }), ...(r.from && { from: r.from.map((f) => ({ ...f, text: renumberText(f.text, next) })) }) }));
}
/** Pure: "job 6", "jobs 4 and 8" in a cut's own words, renumbered with its rows; a number that maps to no row is left as written. */
export const renumberText = (text: string, map: Map<number, number>) => (map.size ? text.replace(SEQ_WORDS, (m) => m.replace(/\d+/g, (n) => String(map.get(Number(n)) ?? n))) : text);
/** "job 6", "jobs 1 and 2 come first", "jobs 1, 2, and 3", "jobs 3–5", "jobs 3 to 5": a number after the first unless a counted noun follows it
 *  ("jobs 4 and 8 hours", "job 6, 3 staff"): a unit, a kind of person, or a plural that is not a verb (QA 15 Dec round 5). */
const COUNTED = "(?:%|(?:weeks?|days?|hours?|hrs?|months?|years?|minutes?|mins?|people|staff|seats?|covers?|times?|pounds?|units?|items?|k|m|customers?|guests?|members?|users?|clients?|visitors?)\\b|(?!(?:is|was|has|does|needs|waits|comes|goes|starts|runs|follows|depends|gets|takes|makes|uses|pays|opens)\\b)[a-z]+s\\b)";
const SEQ_WORDS = new RegExp(`\\b(?:jobs?|rows?|bricks?)\\s+\\d+\\b(?:\\s*(?:,\\s*(?:and|or)?|and|&|or|-|–|to)\\s*\\d+\\b(?!\\s*${COUNTED}))*`, "gi");
