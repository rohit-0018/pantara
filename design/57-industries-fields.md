# 57 · Industries, fields of work and the new sign-up

The client checklist, Part 6, items 73 to 77 and 80 to 81. Migration `0166_industries_fields`.

## What the client asked

- **Industries (73, 74).** 20 brackets, each with sub-brackets, exactly as listed. Each sub-bracket is matched to UK SIC 2007, EU NACE
  Rev.2 and US NAICS 2022 codes, so a company's registered codes fill in its industry. A business picks one main sub-bracket and up to two
  more. "Something else" takes a few words; Pantara AI files them under the nearest sub-bracket, and when enough members write the same
  thing it becomes a new sub-bracket. Studio templates and example cards are tagged by sub-bracket, falling back to the bracket; UK first.
  One list for the Studio, Market filters, the Directory, societies and (later) Synergy.
- **Fields of work (75, 76, 77).** 13 brackets of sub-brackets, as data. Each job has one field; each worker picks up to five. Today's
  fields move into the brackets; Capital moves to the Capital tab and Introductions to Synergy, without breaking anything that points at
  them. Sub-brackets that need a licence are flagged.
- **Sign-up (80, 81).** (1) you or a company; (2) what brings you, with "Start or grow a business", "I'm looking for people" (Pantara
  Life) and the investor line "I invest: back companies raising in Capital markets (by application)"; (3) industry for owners, fields for
  workers; (4) the smallest job for workers, cheque size and stage for investors, a monthly budget for owners; (5) links: website, X,
  GitHub, Instagram, and LinkedIn's sign-in for the name and photo. Pantara AI reads the public pages and drafts the work card; it never
  copies LinkedIn. Imported lines say "Said by them", with who could confirm them. Owners go straight on to the free business check.

## The data

All in `db/seed/system/`, written by `seedTaxonomy()` (`taxonomy.ts`) on every release and by the tests that need the real lists.

| Table | What it holds |
|---|---|
| `industry_brackets` | the 20 brackets, in the client's order |
| `industries` | 121 sub-brackets: `id` is `bracket.slug` (`hospitality.cafes`), `sic`, `nace`, `naics` as text arrays, `licence_kind` where the trade itself is regulated (surveying, financial advice, accounting, legal, clinics, pharmacies, vets, childcare, security), `proposed` for one an operator added |
| `company_industries` | a company's picks: `main` (one, a partial unique index), `source` picked, register or filed; a deferred trigger holds it to three |
| `company_activity_codes` | the codes a company is registered under (`register`) or typed (`said`), by scheme |
| `industry_notes` | a company's "Something else": the words, their key, where they were filed and by whom (rules or Pantara AI) |
| `industry_proposals` | words several companies wrote, by key: how many, the nearest sub-bracket, waiting, accepted or declined |
| `field_brackets` | the 13 field brackets |
| `fields` | as before, plus `bracket_id`, `retired_to` (capital or synergy) and `retired_at` |

**Fields keep their ids.** A job's code carries its field (`J-PR7F3KQ`), and jobs, prices, alerts, societies, records and saved searches
all point at a field id, so every sub-bracket has a two-letter id and the old ones stay. The old fields became the nearest sub-bracket of
the bracket the checklist names: PR Smart contracts and protocols and FE Websites (Websites and software); SC Security and code audits and IN Servers
and infrastructure, including nodes (IT and security); TK Tokenomics (Finance); RS Data analysis (Research); LE Legal agreements and CM Licences
and regulatory filings (Legal); GR Ads (Marketing); CT Building and repairs (Trades); DS Brand and logo (Design). The rest are new. GN
"Other work" stays outside the brackets, as the one place for what none covers.

**Capital and Introductions** (`CP`, `IT`) keep their rows with `retired_to` set. No picker offers them (the job form keeps one a job is
already in), a worker cannot pick them, the API's field list leaves them out, posting refuses Introductions, and the Studio's cut never sees Introductions. CP stays open for posting because a raise is still
posted as a job in it; the Capital tab reads it as before.

**Licences.** `requires_licence_kind` was already how a field needs a licence to accept work (jobs/acts/accept.ts); the legal sub-brackets
need `sra`, CM `fca`, SC `audit-firm`. An industry's `licence_kind` says only that the trade is regulated; nothing refuses on it yet.

## Codes fill in the industry

`industriesForCodes()` (`core/industries.ts`) gives each code the sub-bracket whose code is its longest prefix (56102 → Cafés before 56 →
anything in food service), a tie to the one listed first. `companies.fillIndustryFromCodes` either reads Companies House
(`core/ports/registry.ts`, the public data API with `COMPANIES_HOUSE_API_KEY`, only for a company registered in the UK with a company
number) or takes codes the company types; the register is read in the act's `prepare`, before the transaction opens. Mode `fill` leaves
an industry the company picked itself alone. Without the key it says so in plain words and offers typing the codes.

## "Something else"

`companies.setIndustries` with `other`: the words are filed under the nearest sub-bracket by rule (`nearestIndustry`: a short list of
everyday words first, then shared words with the sub-bracket's and bracket's names) and kept with their key (`wordsKey`: lower case,
singular, sorted). A background job (`companies.fileIndustryNote`) asks Pantara AI for the nearest one when a model is on and moves the
company if it differs. When three companies (`PROPOSE_AFTER`) have the same key, a proposal waits on **/ops/industries**; an operator
adds it to a bracket under a name (`companies.decideIndustryProposal`), which creates the sub-bracket with its nearest's codes and moves
the writers to it, or declines it.

## One list everywhere

- `core/industry-reads.ts`: `industryTree()` and `fieldTree()` (retired fields left out, grouped by bracket) for every picker, and
  `inIndustrySql()` for filters.
- **Studio:** each template carries `industry_tags` (`cut_templates`, from `template-industries.ts`) and a `country` (GB). The template bar
  and the starter cards rank the company's own sub-bracket first, then its bracket, then the rest (`industryRank`). The member's industry
  is in what the Studio knows about them. The plan's field list names each field with its bracket.
- **Market:** an Industry filter (bracket or sub-bracket, on the poster's industry) beside the field filter, whose menu groups by bracket.
- **Directory:** Industry chips and Field of work chips grouped by bracket.
- **Societies:** the field door's list is grouped by bracket, retired fields left out.
- **Settings:** an Industry panel (main, two more, Something else, Companies House, typed codes) and a Fields of work panel (up to five).
- **Ops:** /ops/industries for the proposals.

## Sign-up

| Step | Who | What |
|---|---|---|
| who | everyone | you or a company (unchanged) |
| intent | everyone | need, **grow** (Start or grow a business), do, fund (the investor line), **people** (Pantara Life), other |
| sectors | owners | the industry picker; saved on the company when the person may edit it |
| | workers | up to five fields of work, by bracket; saved on the company too |
| | investors | the industry brackets they back |
| prefs | workers | the smallest job and what else they accept |
| | investors | cheque size and stage |
| | owners | a monthly budget, "not sure yet" included |
| **links** | everyone | website, X, GitHub, Instagram, LinkedIn's address; Sign in with LinkedIn for the name and photo |
| done | | the count; owners are sent on to the free business check (/seo/check), people to Pantara Life |

**Links and the work card.** `accounts.saveLinks` keeps the links (`person_links`), at most 20 saves a day a person (gate `seo.scan`, as each save reads pages and may ask the model). The step's server action reads each public page
(`seo.fetchSite`, the guarded fetch), takes its title, description and words (`pageFacts`), and `draftCardFrom()` drafts a headline and a
bio: Pantara AI (`engine.draftCard`) when a model is on, the rules (`draftByRules`) otherwise. LinkedIn is never read (`READABLE`), and
`accounts.draftWorkCard` drops any line said to come from it or from a link the person does not have. Each line is an `imported_lines`
row, `said_by_them`, with `confirm_hint` naming who could confirm it. Nothing reaches the card until the person keeps it
(`accounts.decideImportedLine`), and a kept line keeps its source (`persons.headline_said_by`, `bio_said_by`): the person page shows
**Said by them** beside it. Rewriting it in Settings clears the mark.

**LinkedIn.** The sign-in already exists (`core/ports/login.ts`); its claims now carry the picture. With intent `link` from the links
step, the callback connects the login and calls `accounts.takeProviderProfile`, which sets the name and the photo only. The page's rules
allow no outside picture, so the photo is stored as `photo:/api/photo?u=…&s=…` and served by `/api/photo`, which fetches only a signed
address and only an image.

## Not done, and why

- **Companies House and LinkedIn need the client's keys.** `COMPANIES_HOUSE_API_KEY` and the LinkedIn app are the client's to apply for;
  both degrade to plain words until they are set.
- **Introductions** is retired to Synergy (design/59), which reads the same one list of industries and fields.
- **Old job types are not re-filed** under the new sub-brackets: each keeps its field, so a job type under PR is still under Smart
  contracts and protocols.
- **The public landing page's sample cards** still show the old field names; they are drawings, not data.
