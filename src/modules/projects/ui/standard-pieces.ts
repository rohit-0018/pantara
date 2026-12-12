// The standard pieces of a business and the tests on them, pure and server-safe: the page's map (MapSection, a server component) calls isSetUp
// while it renders, and a function exported from a "use client" file cannot be called on the server (every owner's project page answered 500
// on live, 2026-12-12). StandardPieces.tsx renders the panel from these.
/** Jamie's exact list is still to come (OPEN-ASKS); these are the Studio's standard pieces (agent/loop.ts STANDARD_LINE). */
export const STANDARD_PIECES = [
  { key: "company", title: "Company set-up: incorporation and registration", fieldId: "GN", match: /\b(incorporat\w*|company (set-?up|registration|formation)|(register|form|set ?up|start)(ing|ed)? (the |a |an |your |my |our )?((uk|us|new|private|limited) )*(company|ltd|llc|corporation)(?! (trade ?marks?|bank|logo))|company (is )?(registered|formed)|formation|companies house|sole trader|legal (form|structure)|(ltd|llc) (set-?up|registration))\b/i, label: "Company set-up" },
  { key: "legal", title: "Legal and compliance: terms, privacy policy and contracts", fieldId: "LE", match: /\b(legal|terms of (service|use)|terms and conditions|privacy|compliance|lawyer|solicitor)\b/i, label: "Legal and compliance" },
  { key: "brand", title: "Branding: name, logo and brand guide", fieldId: "DS", match: /\b(brand|logo|identity)\b/i, label: "Branding" },
  { key: "website", title: "Website: the site people find you on", fieldId: "FE", match: /\b(website|landing page|web ?site|site)\b/i, label: "Website" },
  { key: "money", title: "Accounts and taking payments: bookkeeping, bank and checkout", fieldId: "GN", match: /\b(accounts?|bookkeep|payments?|checkout|stripe|invoic)\b/i, label: "Accounts and payments" },
  { key: "security", title: "Security: a review of what holds customers' data or money", fieldId: "SC", match: /\b(security|audit|pen ?test|penetration)\b/i, label: "Security" },
] as const;

/** The standard pieces a project does not have yet, by its bricks' titles; `has` names those known another way (a brick of the company
 *  set-up type whose short title says neither "company" nor "incorporation", tester 2026-12-12). */
export const missingPieces = (titles: string[], has: readonly string[] = []) => STANDARD_PIECES.filter((p) => !has.includes(p.key) && !titles.some((t) => p.match.test(t)));
/** The job type the Studio's cut plans a company set-up as (core/engine/cut.ts withCompanySetUp). */
export const SET_UP_TYPE = "LEG.EW.ENTITY";
/** Pure: whether a brick is the company set-up, by its type or by what its title or scope says: the same test the panel reads, so a set-up
 *  the cut planned as "Register as a sole trader" or "Choose your legal structure" is not offered again. */
export const isSetUp = (b: { title: string; scope?: string | null; typeCode?: string | null }) => b.typeCode === SET_UP_TYPE || STANDARD_PIECES[0].match.test(b.title) || (!!b.scope && STANDARD_PIECES[0].match.test(b.scope));
