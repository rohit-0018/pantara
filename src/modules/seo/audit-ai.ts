// The site audit's AI-readiness checks (GEO spec §19.2-19.5): which search and AI crawlers robots.txt lets read the site, the JSON-LD types
// the page actually carries, and whether an llms.txt exists (recorded, never scored: §19.5). Pure functions over fetched text; a file that
// could not be fetched is "not tested", never a fail (§4.3).

/** Crawlers by role (§19.2: training crawlers and search crawlers are different things). From each provider's published documentation. */
export const CRAWLERS = [
  { agent: "Googlebot", provider: "Google", role: "search" }, { agent: "Bingbot", provider: "Microsoft", role: "search" },
  { agent: "OAI-SearchBot", provider: "OpenAI", role: "ai_search" }, { agent: "ChatGPT-User", provider: "OpenAI", role: "ai_user" },
  { agent: "PerplexityBot", provider: "Perplexity", role: "ai_search" }, { agent: "Claude-SearchBot", provider: "Anthropic", role: "ai_search" },
  { agent: "GPTBot", provider: "OpenAI", role: "training" }, { agent: "Google-Extended", provider: "Google", role: "training" },
  { agent: "ClaudeBot", provider: "Anthropic", role: "training" }, { agent: "CCBot", provider: "Common Crawl", role: "training" },
] as const;

type Group = { agents: string[]; rules: { allow: boolean; path: string }[] };
function groups(robots: string): Group[] {
  const out: Group[] = []; let cur: Group | null = null; let lastWasAgent = false;
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1]!.toLowerCase(), val = m[2]!.trim();
    if (key === "user-agent") { if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; out.push(cur); } cur.agents.push(val.toLowerCase()); lastWasAgent = true; continue; }
    lastWasAgent = false;
    if (cur && (key === "allow" || key === "disallow")) cur.rules.push({ allow: key === "allow", path: val });
  }
  return out;
}

/** Whether `agent` may read `path` under robots.txt (RFC 9309): its own group, else the * group; the longest matching rule wins, allow on a tie. */
export function allowedBy(robots: string, agent: string, path = "/"): boolean {
  const gs = groups(robots);
  const g = gs.find((x) => x.agents.includes(agent.toLowerCase())) ?? gs.find((x) => x.agents.includes("*"));
  if (!g) return true;
  const hits = g.rules.filter((r) => r.path !== "" && path.startsWith(r.path.replace(/\*$/, "")));
  if (!hits.length) return true;
  const best = Math.max(...hits.map((r) => r.path.length));
  return hits.filter((r) => r.path.length === best).some((r) => r.allow);
}

export type CrawlerCheck = { agent: string; provider: string; role: string; status: "pass" | "fail" | "not_tested" };
/** Each named crawler's access to the home page. `robots` null: robots.txt could not be read, so every crawler is "not tested". A 404 means
 *  no rules (everyone may read): pass empty string. */
export function crawlerAccess(robots: string | null): CrawlerCheck[] {
  return CRAWLERS.map((c) => ({ ...c, status: robots === null ? "not_tested" : allowedBy(robots, c.agent) ? "pass" : "fail" }));
}

/** The schema.org types in the page's JSON-LD blocks; a block that does not parse is reported, not guessed (§19.3). */
export function jsonLdTypes(html: string): { types: string[]; broken: number } {
  const types = new Set<string>(); let broken = 0;
  for (const m of html.slice(0, 1_000_000).matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const walk = (n: unknown): void => {
        if (Array.isArray(n)) { n.forEach(walk); return; }
        if (n && typeof n === "object") {
          const t = (n as Record<string, unknown>)["@type"];
          for (const x of Array.isArray(t) ? t : [t]) if (typeof x === "string") types.add(x);
          const g = (n as Record<string, unknown>)["@graph"]; if (g) walk(g);
        }
      };
      walk(JSON.parse(m[1]!.trim()));
    } catch { broken++; }
  }
  return { types: [...types].sort(), broken };
}
