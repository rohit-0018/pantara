// The two lists (client checklist, Part 6 items 73-77), read the same way everywhere: industries with their official codes, and fields of
// work by bracket. Pure helpers, safe in a client component; the shared reads are in core/industry-reads. The lists are data (0166).

export const MAX_MORE_INDUSTRIES = 2; // one main sub-bracket and up to two more (item 74.3)
export const MAX_WORK_FIELDS = 5; // each worker picks up to five fields of work (item 76)
/** How many companies must write the same words before they become a proposed sub-bracket (item 74.4). */
export const PROPOSE_AFTER = 3;

export type Scheme = "sic" | "nace" | "naics";
export const SCHEMES: Scheme[] = ["sic", "nace", "naics"];
export const SCHEME_LABEL: Record<Scheme, string> = { sic: "UK SIC", nace: "EU NACE", naics: "US NAICS" };
export type CodedIndustry = { id: string; position: number; sic: string[]; nace: string[]; naics: string[] };

/** A code as its digits only: "56.10" and "5610" are the same NACE class, and a SIC code is matched by its digits. */
export const codeDigits = (code: string) => code.replace(/[^0-9]/g, "");

/** The sub-brackets a set of registered codes points at, in the order the codes came: each code goes to the sub-bracket whose code is its
 *  longest prefix (56102 → Cafés before 5610 → anything), and a tie goes to the one listed first. A code nothing covers is left out. */
export function industriesForCodes(codes: { scheme: Scheme; code: string }[], list: CodedIndustry[]): string[] {
  const out: string[] = [];
  for (const c of codes) {
    const digits = codeDigits(c.code);
    if (!digits) continue;
    let best: { id: string; len: number; position: number } | null = null;
    for (const x of list) {
      for (const p of x[c.scheme]) {
        const d = codeDigits(p);
        if (!d || !digits.startsWith(d)) continue;
        if (!best || d.length > best.len || (d.length === best.len && x.position < best.position)) best = { id: x.id, len: d.length, position: x.position };
      }
    }
    if (best && !out.includes(best.id)) out.push(best.id);
  }
  return out;
}

const STOP = new Set(["a", "an", "and", "the", "of", "for", "in", "on", "to", "with", "we", "our", "my", "i", "do", "run", "business", "company", "shop", "services", "service"]);
const stem = (w: string) => (w.length > 4 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
const tokens = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w && !STOP.has(w)).map(stem);

/** The words' key: what makes two members' "something else" the same thing (lower case, plain words, singular, in order of the alphabet). */
export function wordsKey(words: string): string {
  const t = [...new Set(tokens(words))].sort();
  return (t.length ? t.join(" ") : words.trim().toLowerCase()).slice(0, 80);
}

// Everyday words that name a sub-bracket without sharing a word with its name.
const NEAR: Record<string, string> = {
  coffee: "hospitality.cafes", bakery: "hospitality.cafes", tearoom: "hospitality.cafes", pizza: "hospitality.restaurants", bistro: "hospitality.restaurants", kitchen: "hospitality.restaurants",
  pub: "hospitality.pubs", bar: "hospitality.pubs", brewery: "manufacturing.food-drink", distillery: "manufacturing.food-drink", winery: "manufacturing.food-drink",
  hotel: "hospitality.hotels", hostel: "hospitality.hotels", airbnb: "property.landlords", letting: "property.agents",
  saas: "technology.software", app: "technology.software", software: "technology.software", ai: "technology.ai-data", data: "technology.ai-data",
  blockchain: "crypto.protocols", web3: "crypto.protocols", defi: "crypto.defi", nft: "crypto.nfts", token: "crypto.protocols", wallet: "crypto.exchanges", validator: "crypto.infrastructure",
  plumber: "construction.services", electrician: "construction.services", builder: "construction.houses", roofer: "construction.finishing", joiner: "construction.finishing", carpenter: "construction.finishing",
  hairdresser: "beauty.salons", salon: "beauty.salons", barber: "beauty.barbers", nail: "beauty.nails", gym: "beauty.gyms", yoga: "beauty.studios", pilate: "beauty.studios",
  dentist: "health.dental-optical", optician: "health.dental-optical", physio: "health.therapy", therapist: "health.therapy", vet: "health.vets", pharmacy: "health.pharmacies", care: "health.care",
  nursery: "education.childcare", tutor: "education.tutoring", course: "education.online", coach: "education.training",
  cleaner: "home.cleaning", gardener: "home.gardening", landscaper: "home.gardening", removal: "home.removals", dog: "home.pets", pet: "home.pets", handyman: "home.repairs", funeral: "home.funerals",
  courier: "transport.couriers", delivery: "transport.couriers", haulage: "transport.freight", taxi: "transport.taxis", garage: "transport.motor", mechanic: "transport.motor", travel: "transport.travel",
  accountant: "professional.accounting", bookkeeper: "professional.accounting", solicitor: "professional.legal", lawyer: "professional.legal", recruiter: "professional.recruitment", architect: "professional.architecture",
  agency: "media.agencies", podcast: "media.music-audio", music: "media.music-audio", film: "media.film-tv", video: "media.film-tv", photographer: "media.photography", designer: "media.design", influencer: "media.creators", youtube: "media.creators",
  etsy: "shops.marketplace", amazon: "shops.marketplace", ebay: "shops.marketplace", ecommerce: "shops.online", boutique: "shops.fashion", clothing: "shops.fashion", florist: "shops.high-street",
  farm: "farming.crops", dairy: "farming.livestock", fishery: "farming.fishing", solar: "energy.renewables", wind: "energy.renewables", recycling: "energy.waste",
  charity: "community.charities", church: "community.faith", council: "community.government", festival: "leisure.events", esport: "leisure.gaming", game: "leisure.gaming", club: "leisure.sports-clubs",
  insurance: "finance.insurance", insurer: "finance.insurance", mortgage: "finance.banking", lender: "finance.banking", payment: "finance.payments", fintech: "finance.payments",
};

export type Choice = { id: string; name: string; bracket: string };

/** The nearest sub-bracket to a member's own words, by rule: a known everyday word first, then the most words shared with a sub-bracket's
 *  name (its bracket's name counts half). Null when nothing is near; the words are still kept and counted. */
export function nearestIndustry(words: string, choices: Choice[]): string | null {
  const t = tokens(words);
  if (!t.length) return null;
  const ids = new Set(choices.map((c) => c.id));
  for (const w of t) { const hit = NEAR[w]; if (hit && ids.has(hit)) return hit; }
  let best: { id: string; score: number } | null = null;
  for (const c of choices) {
    const name = new Set(tokens(c.name)), bracket = new Set(tokens(c.bracket));
    const score = t.reduce((n, w) => n + (name.has(w) ? 2 : bracket.has(w) ? 1 : 0), 0);
    if (score > 0 && (!best || score > best.score)) best = { id: c.id, score };
  }
  return best?.id ?? null;
}

/** Order templates for a company: those tagged with one of its sub-brackets first, then its brackets' (the fallback, item 74.5), then the
 *  rest as they came. `rank` 0 is its own, 1 its bracket's, 2 everything else. */
export function industryRank(tags: readonly string[], mine: { subs: readonly string[]; brackets: readonly string[] }): 0 | 1 | 2 {
  if (tags.some((t) => mine.subs.includes(t))) return 0;
  // a tag is a sub-bracket ("hospitality.cafes") or a whole bracket ("hospitality"); either in one of the company's brackets is the fallback
  if (tags.some((t) => mine.brackets.includes(t.split(".")[0]!))) return 1;
  return 2;
}
