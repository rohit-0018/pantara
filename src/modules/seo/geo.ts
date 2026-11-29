// GEO: is the site there for the markets the member named? (client call 2026-10-19, item 35: "lack of visibility in Brazil, for
// example, right? That's an objective distribution template.") A market is found by country or language; the site serves it when its
// own language is the market's, or it points to a version that is (hreflang). What fails becomes a distribution template: the pages
// written in the market's language, served at their own address, and the market's visibility measured before and after. Deterministic:
// nothing is guessed, and a market Pantara cannot place is said so and proposes nothing.
import type { Facts, Finding, Proposed } from "./analyse";

const LANG_NAME: Record<string, string> = { en: "English", pt: "Portuguese", es: "Spanish", fr: "French", de: "German", it: "Italian", nl: "Dutch", pl: "Polish", sv: "Swedish", no: "Norwegian", da: "Danish", fi: "Finnish",
  ja: "Japanese", ko: "Korean", zh: "Chinese", hi: "Hindi", ar: "Arabic", tr: "Turkish", id: "Indonesian", vi: "Vietnamese", th: "Thai", ru: "Russian", uk: "Ukrainian", cs: "Czech", el: "Greek", he: "Hebrew", ro: "Romanian", hu: "Hungarian", ms: "Malay" };

// a market's name and the language a site must speak to be found there; the first alias is how the market is named back
const MARKETS: [string[], string][] = [
  [["UK", "United Kingdom", "Britain", "Great Britain", "England", "Scotland", "Wales", "GB"], "en"], [["US", "USA", "United States", "America"], "en"], [["Ireland"], "en"], [["Canada"], "en"],
  [["Australia"], "en"], [["New Zealand"], "en"], [["Singapore"], "en"], [["India"], "en"], [["Nigeria"], "en"], [["South Africa"], "en"], [["Kenya"], "en"], [["Philippines"], "en"],
  [["Brazil", "Brasil"], "pt"], [["Portugal"], "pt"], [["Spain", "España"], "es"], [["Mexico", "México"], "es"], [["Argentina"], "es"], [["Colombia"], "es"], [["Chile"], "es"],
  [["France"], "fr"], [["Belgium"], "fr"], [["Germany", "Deutschland"], "de"], [["Austria"], "de"], [["Switzerland"], "de"], [["Italy", "Italia"], "it"], [["Netherlands", "Holland"], "nl"],
  [["Poland"], "pl"], [["Sweden"], "sv"], [["Norway"], "no"], [["Denmark"], "da"], [["Finland"], "fi"], [["Czechia", "Czech Republic"], "cs"], [["Greece"], "el"], [["Romania"], "ro"], [["Hungary"], "hu"],
  [["Japan"], "ja"], [["Korea", "South Korea"], "ko"], [["China"], "zh"], [["Taiwan"], "zh"], [["Hong Kong"], "zh"], [["UAE", "United Arab Emirates", "Dubai"], "ar"], [["Saudi Arabia"], "ar"],
  [["Turkey", "Türkiye"], "tr"], [["Indonesia"], "id"], [["Vietnam"], "vi"], [["Thailand"], "th"], [["Malaysia"], "ms"], [["Israel"], "he"], [["Ukraine"], "uk"],
];

export type Market = { name: string; lang: string };

/** Every place Pantara can check, countries first then languages, for the pick list (client call 2026-11-24, 30:41: "Why is it only
 *  this 4? There is a lot more necessary", and no typing to guess what is accepted). */
export const MARKET_NAMES: string[] = [...MARKETS.map(([n]) => n[0]!), ...Object.values(LANG_NAME)];
/** "All the site's markets" (30:41): each language the site itself declares (its own and its hreflang versions) is checked. */
export const ALL_MARKETS = "*";

/** A country or a language as the member typed it, placed; null when Pantara cannot say which language it is found in. */
export function marketOf(typed: string): Market | null {
  const t = typed.trim().toLowerCase();
  const m = MARKETS.find(([names]) => names.some((n) => n.toLowerCase() === t));
  if (m) return { name: m[0][0]!, lang: m[1] };
  const byLang = Object.entries(LANG_NAME).find(([code, name]) => code === t || name.toLowerCase() === t);
  return byLang ? { name: byLang[1], lang: byLang[0] } : null;
}

/** A language code's name as the findings say it ("pt" → "Portuguese"); an unknown code comes back as given. */
export const langName = (code: string): string => LANG_NAME[code] ?? code;

const primary = (tag: string) => tag.toLowerCase().split("-")[0]!;

/** One finding a market: served when the site's language or one of its hreflang versions is the market's. */
export function geoFindings(f: Facts, asked: string[]): Finding[] {
  // "All": the languages the site declares, each checked as a market; a site that declares none says so once
  let markets = asked;
  if (asked.includes(ALL_MARKETS)) {
    const declared = [...new Set([...(f.lang ? [primary(f.lang)] : []), ...(f.hreflang ?? []).filter((h) => h !== "x-default").map(primary)])].filter((l) => LANG_NAME[l]).slice(0, 12);
    if (!declared.length) return [{ key: "geo:all", ok: true, note: true, says: "All the site's markets: the site declares no language and no other language versions, so there is nothing to check. Pick the countries you sell to instead.", fix: null, field: null }];
    markets = [...asked.filter((m) => m !== ALL_MARKETS), ...declared.map((l) => LANG_NAME[l]!)];
  }
  // one finding a market, however it was typed ("Brazil", "brazil", "Brasil")
  const seen = new Set<string>();
  const once = markets.map((m) => m.trim()).filter(Boolean).filter((t) => { const k = marketOf(t)?.name ?? t.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  return once.map((typed): Finding => {
    const m = marketOf(typed);
    if (!m) return { key: `geo:?:${typed}`, ok: true, note: true, says: `"${typed}" is not a country or language Pantara can place, so it was not checked. Name a country (Brazil) or a language (Portuguese).`, fix: null, field: null };
    const lang = LANG_NAME[m.lang]!;
    const site = f.lang ? primary(f.lang) : null;
    const versions = (f.hreflang ?? []).filter((h) => h !== "x-default" && primary(h) === m.lang);
    // a site that does not say its language cannot be judged for a market: said, not scored, and the language finding is the fix
    if (!site && !versions.length) return { key: `geo:${m.name}`, ok: true, note: true, says: `${m.name}: the site does not say what language it is in, so whether people searching in ${lang} find it cannot be told. Declaring the language (above) comes first.`, fix: null, field: null };
    const ok = site === m.lang || versions.length > 0;
    const says = ok
      ? `${m.name}: the site is there in ${lang}${versions.length ? ` (${versions.join(", ")})` : ""}.`
      : `${m.name}: nothing in ${lang}. The site is in ${LANG_NAME[site!] ?? f.lang} and points to no ${lang} version, so it has nothing for people reading in ${lang}.`;
    return { key: `geo:${m.name}`, ok, says, fix: ok ? null : `Pages in ${lang} for ${m.name}, linked to the others with hreflang.`, field: "DS", market: m.name, lang: m.lang };
  });
}

/** The distribution template for a market the site does not reach: three jobs, each a real job type in an open field. */
export function distribution(market: string, langCode: string, from: string): Omit<Proposed, "seq">[] {
  const lang = LANG_NAME[langCode] ?? langCode;
  const path = `/${langCode}/`;
  return [
    { field: "DS", typeCode: "DES.DOC", title: `The core pages written in ${lang}, for ${market}`, from: [from],
      criteria: [`The home, services and contact pages in ${lang}, written by a native speaker, not machine-translated alone`, `Prices, contact details and ways to pay that work for ${market}`, `Read through by a second ${lang} speaker, with their notes answered`] },
    { field: "FE", typeCode: "FE.APP.SURFACE", title: `The ${lang} pages served for ${market}, with hreflang`, from: [from],
      criteria: [`Each ${lang} page at its own address (for example ${path})`, "hreflang links both ways between every language version, and an x-default", `A new scan here finds the ${lang} version for ${market}`] },
    { field: "RS", typeCode: "RES.MEASURE", title: `Visibility in ${market}, measured before and after`, from: [from],
      criteria: [`Where the company appears for five named searches in ${market}, recorded before the pages go up`, "The same searches recorded four weeks after", "A one-page note of what changed and what to do next"] },
  ];
}
