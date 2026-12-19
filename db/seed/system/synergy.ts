// The Synergy engine's data (client checklist, Part 6 items 90 and 95.8; design/59-synergy.md): the supply map written by hand for the 20
// industry brackets, the fields of work each industry needs, the complement pairs, and how much each factor counts. seed:system writes it on
// every release without overwriting what an operator changed or what receipts taught it (onConflict do nothing); the tests that need the
// real map call it too. Ids are industry brackets (`farming`) or sub-brackets (`hospitality.cafes`) and fields' two-letter ids.
import type { Kysely } from "kysely";
import type { DB } from "../../../src/core/db/types";
import { FACTORS as ENGINE_FACTORS } from "../../../src/modules/synergy/factors";

type Supply = [seller: string, buyer: string, weight: number, why: string];
type Need = [industry: string, fields: string[]];
type Pair = [a: string, b: string, weight: number, why: string];
export type FactorSeed = { key: string; label: string; weight: number; about: string };

/** Who sells to whom. The chain the client named: a farm sells to a food maker, a food maker to a wholesaler, a wholesaler to a café. */
export const SUPPLY: Supply[] = [
  ["farming.crops", "manufacturing.food-drink", 3, "a farm sells to a food maker"],
  ["farming.livestock", "manufacturing.food-drink", 3, "a farm sells to a food maker"],
  ["farming.crops", "wholesale.food-drink", 2, "a farm sells to a wholesaler"],
  ["farming.fishing", "hospitality.restaurants", 2, "fish goes to restaurants"],
  ["farming.crops", "hospitality", 1, "local produce goes to kitchens"],
  ["farming.forestry", "manufacturing.furniture", 2, "timber goes to furniture makers"],
  ["farming.forestry", "construction", 1, "timber goes to builders"],
  ["farming.services", "farming", 2, "farm services work for farms"],
  ["manufacturing.food-drink", "wholesale.food-drink", 3, "a food maker sells to a wholesaler"],
  ["manufacturing.food-drink", "shops.food", 2, "a food maker sells to food shops"],
  ["manufacturing.food-drink", "hospitality", 2, "a food maker sells to cafés and restaurants"],
  ["wholesale.food-drink", "hospitality.cafes", 3, "a wholesaler sells to a café"],
  ["wholesale.food-drink", "hospitality.restaurants", 3, "a wholesaler sells to restaurants"],
  ["wholesale.food-drink", "hospitality.pubs", 2, "a wholesaler sells to pubs"],
  ["wholesale.food-drink", "shops.food", 2, "a wholesaler sells to food shops"],
  ["wholesale.consumer", "shops", 3, "a wholesaler stocks shops"],
  ["wholesale.industrial", "construction", 2, "industrial supplies go to builders"],
  ["wholesale.industrial", "manufacturing", 2, "industrial supplies go to factories"],
  ["wholesale.import-export", "wholesale", 2, "importers sell to wholesalers"],
  ["wholesale.distribution", "shops", 2, "distributors deliver to shops"],
  ["manufacturing.printing", "hospitality", 2, "packaging and print for cafés and restaurants"],
  ["manufacturing.printing", "manufacturing.food-drink", 2, "packaging for food makers"],
  ["manufacturing.printing", "shops", 2, "packaging and print for shops"],
  ["manufacturing.clothing", "shops.fashion", 3, "clothing makers sell to fashion shops"],
  ["manufacturing.furniture", "hospitality", 2, "furniture for cafés, hotels and restaurants"],
  ["manufacturing.furniture", "shops.home", 2, "furniture makers sell to home shops"],
  ["manufacturing.chemicals", "beauty", 2, "cosmetics makers sell to salons and spas"],
  ["manufacturing.chemicals", "health.pharmacies", 2, "medicine makers sell to pharmacies"],
  ["manufacturing.metal", "construction", 2, "metal and parts go to builders"],
  ["manufacturing.metal", "manufacturing.vehicles", 2, "parts go to vehicle makers"],
  ["manufacturing.electronics", "shops.electronics", 3, "electronics makers sell to electronics shops"],
  ["manufacturing.electronics", "technology.hardware", 2, "components go to hardware makers"],
  ["energy.supply", "hospitality", 1, "energy for kitchens and rooms"],
  ["energy.supply", "manufacturing", 2, "energy for factories"],
  ["energy.renewables", "property", 2, "solar and heat pumps for buildings"],
  ["energy.renewables", "farming", 1, "solar and wind on farms"],
  ["energy.waste", "hospitality", 2, "waste collection for cafés and restaurants"],
  ["energy.waste", "construction", 2, "skips and site waste"],
  ["energy.waste", "manufacturing", 1, "waste from factories"],
  ["construction", "property", 3, "builders work for property owners"],
  ["construction.fit-out", "hospitality", 3, "fit-out for cafés, bars and restaurants"],
  ["construction.fit-out", "shops", 2, "fit-out for shops"],
  ["construction.fit-out", "beauty", 2, "fit-out for salons and gyms"],
  ["construction.fit-out", "health", 1, "fit-out for clinics"],
  ["construction.services", "property.landlords", 2, "plumbing and electrics for landlords"],
  ["property.commercial", "hospitality", 2, "premises for cafés and restaurants"],
  ["property.commercial", "shops", 2, "premises for shops"],
  ["property.commercial", "beauty", 1, "premises for salons and gyms"],
  ["property.management", "property.landlords", 3, "managers look after landlords' homes"],
  ["property.agents", "property.landlords", 2, "letting agents find tenants for landlords"],
  ["property.surveying", "finance.banking", 2, "valuations for lenders"],
  ["property.surveying", "property", 2, "surveys for buyers and owners"],
  ["transport.couriers", "shops.online", 3, "couriers deliver for online stores"],
  ["transport.couriers", "shops.marketplace", 3, "couriers deliver for marketplace sellers"],
  ["transport.couriers", "hospitality.restaurants", 2, "delivery for restaurants and takeaways"],
  ["transport.freight", "wholesale", 3, "haulage for wholesalers"],
  ["transport.freight", "manufacturing", 2, "haulage for factories"],
  ["transport.warehousing", "shops.online", 2, "storage and picking for online stores"],
  ["transport.warehousing", "wholesale", 2, "storage for wholesalers"],
  ["transport.taxis", "hospitality.hotels", 1, "transfers for hotel guests"],
  ["transport.taxis", "leisure.events", 1, "transport for events"],
  ["transport.travel", "leisure", 1, "travel for clubs and events"],
  ["technology.software", "shops.online", 2, "software for online stores"],
  ["technology.software", "finance", 2, "software for finance firms"],
  ["technology.software", "health", 2, "software for clinics"],
  ["technology.software", "education", 2, "software for schools and courses"],
  ["technology.software", "professional", 2, "software for firms"],
  ["technology.it-services", "professional", 3, "IT support for firms"],
  ["technology.it-services", "health", 2, "IT support for clinics"],
  ["technology.it-services", "education", 2, "IT support for schools"],
  ["technology.ai-data", "finance", 2, "data and AI for finance"],
  ["technology.ai-data", "shops.online", 1, "data for online stores"],
  ["technology.cybersecurity", "finance", 3, "security for finance firms"],
  ["technology.cybersecurity", "crypto", 3, "security for crypto firms"],
  ["technology.cybersecurity", "health", 2, "security for patient data"],
  ["technology.telecoms", "hospitality", 1, "phones and wifi for venues"],
  ["technology.telecoms", "shops", 1, "phones and wifi for shops"],
  ["crypto.infrastructure", "crypto.protocols", 3, "nodes and indexers for protocols"],
  ["crypto.infrastructure", "crypto.defi", 2, "nodes and indexers for DeFi"],
  ["crypto.audits", "crypto.protocols", 3, "audits for protocols"],
  ["crypto.audits", "crypto.defi", 3, "audits for DeFi"],
  ["crypto.audits", "crypto.exchanges", 2, "audits for exchanges and wallets"],
  ["crypto.protocols", "crypto.defi", 2, "protocols that DeFi builds on"],
  ["crypto.protocols", "crypto.nfts", 1, "chains that games build on"],
  ["finance.banking", "shops", 1, "lending for shops"],
  ["finance.banking", "hospitality", 1, "lending for cafés and restaurants"],
  ["finance.banking", "property", 2, "mortgages for property"],
  ["finance.payments", "shops.online", 3, "payments for online stores"],
  ["finance.payments", "hospitality", 2, "card payments for venues"],
  ["finance.payments", "shops.marketplace", 2, "payments for marketplace sellers"],
  ["finance.insurance", "transport", 2, "insurance for fleets"],
  ["finance.insurance", "construction", 2, "insurance for builders"],
  ["finance.insurance", "property", 2, "insurance for buildings"],
  ["finance.insurance", "health", 1, "cover for clinics"],
  ["finance.vc-pe", "technology", 2, "investment for technology companies"],
  ["finance.vc-pe", "crypto", 2, "investment for crypto companies"],
  ["professional.accounting", "shops", 2, "books and tax for shops"],
  ["professional.accounting", "hospitality", 2, "books and tax for cafés and restaurants"],
  ["professional.accounting", "construction", 2, "books and tax for builders"],
  ["professional.accounting", "beauty", 1, "books and tax for salons"],
  ["professional.accounting", "community", 1, "accounts for charities"],
  ["professional.legal", "property", 2, "conveyancing and leases"],
  ["professional.legal", "technology", 2, "contracts and IP for tech companies"],
  ["professional.legal", "crypto", 2, "legal work for crypto"],
  ["professional.legal", "finance", 2, "legal work for finance"],
  ["professional.recruitment", "hospitality", 2, "staff for cafés and restaurants"],
  ["professional.recruitment", "health", 2, "staff for clinics and care"],
  ["professional.recruitment", "technology", 2, "hiring for tech companies"],
  ["professional.architecture", "construction", 3, "drawings for builders"],
  ["professional.architecture", "property", 2, "drawings for owners"],
  ["professional.consulting", "manufacturing", 1, "advice for factories"],
  ["professional.admin", "professional", 1, "admin for firms"],
  ["media.agencies", "shops", 2, "marketing for shops"],
  ["media.agencies", "hospitality", 2, "marketing for cafés and restaurants"],
  ["media.agencies", "beauty", 2, "marketing for salons and gyms"],
  ["media.agencies", "leisure", 1, "marketing for venues and events"],
  ["media.agencies", "community", 1, "campaigns for charities"],
  ["media.photography", "hospitality", 2, "photos for menus and rooms"],
  ["media.photography", "shops.online", 2, "product photos"],
  ["media.photography", "property.agents", 2, "property photos"],
  ["media.photography", "leisure.events", 2, "event photos"],
  ["media.design", "shops", 2, "brands and labels for shops"],
  ["media.design", "hospitality", 2, "brands and menus for cafés and restaurants"],
  ["media.design", "manufacturing.food-drink", 2, "labels and packaging design"],
  ["media.film-tv", "media.agencies", 1, "video for agencies"],
  ["media.creators", "shops.online", 2, "creators promote online stores"],
  ["media.creators", "beauty", 2, "creators promote beauty brands"],
  ["media.music-audio", "leisure.events", 2, "music for events"],
  ["media.music-audio", "hospitality.pubs", 1, "music for pubs and bars"],
  ["hospitality.catering", "leisure.events", 3, "catering for events"],
  ["hospitality.catering", "leisure.venues", 2, "catering for venues"],
  ["hospitality.catering", "professional", 1, "catering for offices"],
  ["health.therapy", "leisure.sports-clubs", 2, "physio for sports clubs"],
  ["health.pharmacies", "health.care", 2, "medicines for care homes"],
  ["education.training", "professional", 2, "training for firms"],
  ["education.training", "hospitality", 2, "training for staff"],
  ["education.training", "health", 2, "training for care staff"],
  ["education.training", "construction", 1, "safety training for sites"],
  ["leisure.venues", "leisure.events", 3, "venues for events"],
  ["leisure.venues", "community", 1, "venues for community groups"],
  ["leisure.events", "community", 1, "fundraising events for charities"],
  ["home.cleaning", "property.landlords", 2, "cleaning between tenants"],
  ["home.cleaning", "property.management", 2, "cleaning for managed homes"],
  ["home.cleaning", "hospitality.hotels", 2, "cleaning for hotels"],
  ["home.cleaning", "health", 1, "cleaning for clinics"],
  ["home.gardening", "property", 1, "gardens for owners"],
  ["home.gardening", "hospitality.hotels", 1, "grounds for hotels"],
  ["home.removals", "property.agents", 2, "moves for agents' clients"],
  ["home.security", "shops", 1, "security for shops"],
  ["home.security", "leisure.events", 2, "security for events"],
  ["home.security", "construction", 1, "security for sites"],
  ["home.repairs", "property.landlords", 2, "repairs for landlords"],
];

/** The fields of work each industry needs, by bracket. */
export const NEEDS: Need[] = [
  ["farming", ["BK", "LG", "SO", "MR", "SM", "FE"]],
  ["energy", ["CM", "LE", "BK", "CT", "FM"]],
  ["manufacturing", ["PK", "SO", "LG", "BK", "OP", "RC"]],
  ["construction", ["CT", "IS", "BK", "LE", "RC", "PM"]],
  ["property", ["PH", "VD", "LE", "SM", "BK", "FE"]],
  ["wholesale", ["LG", "SO", "BK", "LL", "PS"]],
  ["shops", ["FE", "SM", "GR", "PH", "BK", "CU", "EM"]],
  ["hospitality", ["SM", "PH", "BK", "ES", "RC", "DS", "PK", "FE"]],
  ["transport", ["DR", "LG", "BK", "CU", "AP"]],
  ["technology", ["FE", "BE", "AP", "QA", "DS", "WD", "CS", "IN", "GR", "OR"]],
  ["crypto", ["PR", "SC", "TK", "CR", "CY", "OD", "IN", "FE"]],
  ["finance", ["CM", "LE", "CS", "FM", "RS", "BE"]],
  ["professional", ["FE", "SA", "BK", "VA", "EM", "WR"]],
  ["media", ["VD", "PH", "WR", "AU", "DS", "SM"]],
  ["health", ["FE", "BK", "HR", "RC", "CU", "SA"]],
  ["beauty", ["SM", "PH", "FE", "BK", "SA", "DS"]],
  ["education", ["WR", "VD", "FE", "TR", "SM"]],
  ["leisure", ["ES", "SM", "PH", "VD", "FE", "DS"]],
  ["home", ["FE", "SA", "SM", "BK", "DR"]],
  ["community", ["WR", "SM", "BK", "FM", "CY", "VA"]],
];

/** Same customers, different products: partners who can send each other customers. */
export const COMPLEMENTS: Pair[] = [
  ["beauty.gyms", "health.therapy", 3, "a gym and a physio see the same people"],
  ["hospitality.catering", "leisure.venues", 3, "a venue and a caterer serve the same weddings and parties"],
  ["leisure.events", "media.photography", 2, "events need photos"],
  ["beauty.salons", "media.photography", 1, "weddings need both"],
  ["home.removals", "property.agents", 2, "people who move need both"],
  ["professional.legal", "property.agents", 2, "a sale needs an agent and a conveyancer"],
  ["construction.finishing", "construction.services", 2, "the same jobs need both trades"],
  ["hospitality.hotels", "transport.travel", 2, "travellers need both"],
  ["hospitality.cafes", "leisure.attractions", 1, "visitors want a coffee"],
  ["professional.accounting", "professional.legal", 2, "small businesses need both"],
  ["finance.advice", "professional.accounting", 2, "the same clients need both"],
  ["media.design", "technology.software", 2, "a design studio and a developer build the same products"],
  ["media.agencies", "technology.software", 1, "the same clients need a site and its marketing"],
  ["beauty.studios", "health.mental", 1, "the same people look after body and mind"],
  ["education.childcare", "education.tutoring", 1, "the same families need both"],
  ["home.cleaning", "property.management", 2, "managed homes need cleaning"],
  ["construction.finishing", "home.gardening", 1, "the same homes need both"],
  ["crypto.audits", "crypto.infrastructure", 2, "the same protocols need both"],
  ["beauty.spas", "hospitality.hotels", 2, "hotel guests book spa days"],
  ["health.therapy", "leisure.sports-clubs", 2, "players need a physio"],
  ["health.vets", "home.pets", 2, "pet owners need both"],
];

/** How much each factor counts: the engine's own list (modules/synergy/factors), so the seed and the code never drift apart. */
export const FACTORS: readonly FactorSeed[] = ENGINE_FACTORS;

/** Writes the map and the factors once; a later run adds what is new and leaves every changed row as it is. */
export async function seedSynergy(d: Kysely<DB>): Promise<{ supply: number; needs: number; complements: number; factors: number }> {
  for (const f of FACTORS) {
    await d.insertInto("synergy_factors").values({ key: f.key, label: f.label, weight: String(f.weight), about: f.about }).onConflict((oc) => oc.column("key").doNothing()).execute();
  }
  for (const [seller, buyer, weight, why] of SUPPLY) {
    await d.insertInto("supply_map").values({ seller, buyer, weight: String(weight), hand_weight: String(weight), why, source: "hand" }).onConflict((oc) => oc.columns(["seller", "buyer"]).doNothing()).execute();
  }
  let needs = 0;
  for (const [industry, fields] of NEEDS) {
    for (const [i, field_id] of fields.entries()) {
      needs++;
      const weight = String(Math.max(1, 3 - Math.floor(i / 2)));
      await d.insertInto("industry_field_needs").values({ industry, field_id, weight, hand_weight: weight, why: "" }).onConflict((oc) => oc.columns(["industry", "field_id"]).doNothing()).execute();
    }
  }
  for (const [x, y, weight, why] of COMPLEMENTS) {
    const [a, b] = x < y ? [x, y] : [y, x];
    await d.insertInto("complement_pairs").values({ a, b, weight: String(weight), why }).onConflict((oc) => oc.columns(["a", "b"]).doNothing()).execute();
  }
  return { supply: SUPPLY.length, needs, complements: COMPLEMENTS.length, factors: FACTORS.length };
}
