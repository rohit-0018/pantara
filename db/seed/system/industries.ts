// The industries every business on Pantara sits in (client checklist, Part 6 items 73-75): 20 brackets, each with its sub-brackets, in the
// client's words and order. Each sub-bracket names the official activity codes it covers, so a company's registered codes fill its industry
// in (UK SIC 2007, five digits; EU NACE Rev. 2, with its dot; US NAICS 2022). A code here is a prefix: "5610" covers 56101, 56102 and 56103,
// and the longest prefix wins when two sub-brackets claim the same registered code. Some sub-brackets have no code of their own in a scheme
// (crypto has none anywhere; NAICS 2022 folded online selling into retail by what is sold): they carry the nearest real code, and a code
// two sub-brackets share files under the first one listed. `licence`: the sub-bracket's regulated work needs a licence Pantara checks
// (records: licences), the kind as Pantara stores it. Data, not code (ADR-006): seed:system writes it, an operator can add to it.
export type IndustrySeed = { id: string; name: string; sic: string[]; nace: string[]; naics: string[]; licence?: string };
export type IndustryBracketSeed = { id: string; name: string; subs: IndustrySeed[] };

const s = (id: string, name: string, sic: string[], nace: string[], naics: string[], licence?: string): IndustrySeed => ({ id, name, sic, nace, naics, ...(licence ? { licence } : {}) });

export const INDUSTRY_BRACKETS: IndustryBracketSeed[] = [
  { id: "farming", name: "Farming, fishing and forestry", subs: [
    s("farming.crops", "Crops and growing", ["011", "012", "013"], ["01.1", "01.2", "01.3"], ["111"]),
    s("farming.livestock", "Livestock and dairy", ["014", "015"], ["01.4", "01.5"], ["112"]),
    s("farming.fishing", "Fishing and fish farming", ["03"], ["03"], ["1141", "1125"]),
    s("farming.forestry", "Forestry and timber", ["02"], ["02"], ["113", "1153"]),
    s("farming.services", "Farm services and equipment", ["016", "4661", "7731"], ["01.6", "46.61", "77.31"], ["1151", "1152", "333111", "423820"]),
  ] },
  { id: "energy", name: "Energy, mining and utilities", subs: [
    s("energy.oil-gas", "Oil and gas", ["06", "091", "19"], ["06", "09.1", "19"], ["211", "213111", "213112", "324"]),
    s("energy.renewables", "Solar, wind and other renewables", ["3511"], ["35.11"], ["221114", "221115", "221116", "221117", "221118"]),
    s("energy.supply", "Electricity and gas supply", ["3512", "3513", "3514", "352", "353"], ["35.12", "35.13", "35.14", "35.2", "35.3"], ["221111", "221112", "221113", "22112", "2212", "221330"]),
    s("energy.water", "Water", ["36", "37"], ["36", "37"], ["22131", "22132"]),
    s("energy.waste", "Waste and recycling", ["38", "39"], ["38", "39"], ["562"]),
    s("energy.mining", "Mining and quarrying", ["05", "07", "08", "099"], ["05", "07", "08", "09.9"], ["2121", "2122", "2123", "213113", "213114", "213115"]),
  ] },
  { id: "manufacturing", name: "Manufacturing", subs: [
    s("manufacturing.food-drink", "Food and drink", ["10", "11"], ["10", "11"], ["311", "312"]),
    s("manufacturing.clothing", "Clothing, textiles and footwear", ["13", "14", "15"], ["13", "14", "15"], ["313", "314", "315", "316"]),
    s("manufacturing.furniture", "Furniture and wood", ["16", "31"], ["16", "31"], ["321", "337"]),
    s("manufacturing.chemicals", "Cosmetics, chemicals and medicines", ["20", "21"], ["20", "21"], ["325"]),
    s("manufacturing.metal", "Metal, machinery and parts", ["22", "23", "24", "25", "28", "32", "33"], ["22", "23", "24", "25", "28", "32", "33"], ["326", "327", "331", "332", "333", "339"]),
    s("manufacturing.electronics", "Electronics", ["26", "27"], ["26", "27"], ["334", "335"]),
    s("manufacturing.vehicles", "Vehicles and aircraft", ["29", "30"], ["29", "30"], ["336"]),
    s("manufacturing.printing", "Printing and packaging", ["17", "18"], ["17", "18"], ["322", "323"]),
  ] },
  { id: "construction", name: "Construction and trades", subs: [
    s("construction.houses", "House building", ["4110", "41202"], ["41.10", "41.20"], ["236115", "236116", "236117", "236118"]),
    s("construction.commercial", "Commercial building", ["41201"], ["41.20"], ["2362"]),
    s("construction.civil", "Roads and civil engineering", ["42", "431"], ["42", "43.1"], ["237", "238910"]),
    s("construction.services", "Plumbing, electrics and heating", ["4321", "4322"], ["43.21", "43.22"], ["238210", "238220"]),
    s("construction.finishing", "Roofing, joinery and finishing", ["4391", "4331", "4332", "4333", "4334", "4339"], ["43.91", "43.31", "43.32", "43.33", "43.34", "43.39"], ["238130", "238160", "238310", "238320", "238330", "238340", "238350", "238390"]),
    s("construction.fit-out", "Interiors and fit-out", ["4329", "4399"], ["43.29", "43.99"], ["238290", "238990"]),
  ] },
  { id: "property", name: "Property", subs: [
    s("property.agents", "Estate and letting agents", ["6831"], ["68.31"], ["531210"]),
    s("property.management", "Property management", ["6832"], ["68.32"], ["531311", "531312"]),
    s("property.landlords", "Landlords and short lets", ["68201", "68209", "5520"], ["68.20", "55.20"], ["531110", "531190", "721199"]),
    s("property.commercial", "Commercial property", ["6810", "68202"], ["68.10"], ["531120", "531130"]),
    s("property.surveying", "Surveying and valuation", ["71129"], ["71.12"], ["541370", "531320"], "rics"),
  ] },
  { id: "wholesale", name: "Wholesale, import and export", subs: [
    s("wholesale.food-drink", "Food and drink", ["462", "463"], ["46.2", "46.3"], ["4244", "4245", "4248"]),
    s("wholesale.consumer", "Consumer goods", ["464"], ["46.4"], ["4241", "4242", "4243", "4249"]),
    s("wholesale.industrial", "Industrial supplies", ["465", "466", "467"], ["46.5", "46.6", "46.7"], ["4231", "4233", "4235", "4236", "4237", "4238", "4246", "4247"]),
    s("wholesale.import-export", "Import and export", ["461", "469"], ["46.1", "46.9"], ["425"]),
    s("wholesale.distribution", "Distribution", ["5229"], ["52.29"], ["488510"]),
  ] },
  { id: "shops", name: "Shops and online stores", subs: [
    s("shops.high-street", "High-street shops", ["4719", "4778"], ["47.19", "47.78"], ["455", "459"]),
    s("shops.online", "Online stores", ["4791"], ["47.91"], ["45"]),
    s("shops.marketplace", "Marketplace sellers (Amazon, Etsy, eBay)", ["4791", "4799"], ["47.91", "47.99"], ["45"]),
    s("shops.fashion", "Fashion and accessories", ["4771", "4772", "4777"], ["47.71", "47.72", "47.77"], ["458"]),
    s("shops.food", "Food and convenience", ["4711", "472"], ["47.11", "47.2"], ["445"]),
    s("shops.home", "Home, garden and DIY", ["4752", "4753", "4759", "4776"], ["47.52", "47.53", "47.59", "47.76"], ["444", "449110", "449121", "449122", "449129"]),
    s("shops.electronics", "Electronics", ["4741", "4742", "4743", "4754"], ["47.4", "47.54"], ["449210"]),
  ] },
  { id: "hospitality", name: "Hospitality and food service", subs: [
    s("hospitality.cafes", "Cafés and coffee shops", ["56102"], ["56.10"], ["722515"]),
    s("hospitality.restaurants", "Restaurants and takeaways", ["56101", "56103"], ["56.10"], ["722511", "722513"]),
    s("hospitality.pubs", "Pubs and bars", ["5630"], ["56.30"], ["722410"]),
    s("hospitality.hotels", "Hotels and B&Bs", ["5510", "5590"], ["55.10", "55.90"], ["721110", "721191"]),
    s("hospitality.catering", "Catering and event food", ["5621", "5629"], ["56.21", "56.29"], ["722310", "722320"]),
    s("hospitality.street-food", "Street food", ["56103"], ["56.10"], ["722330"]),
  ] },
  { id: "transport", name: "Transport, travel and motor", subs: [
    s("transport.couriers", "Couriers and delivery", ["53"], ["53"], ["492"]),
    s("transport.freight", "Freight and haulage", ["4920", "4941", "4942", "502", "504", "5121"], ["49.20", "49.41", "49.42", "50.2", "50.4", "51.21"], ["482", "484", "4831", "481112"]),
    s("transport.warehousing", "Warehousing", ["521"], ["52.1"], ["493"]),
    s("transport.taxis", "Taxis and private hire", ["4932", "4939"], ["49.32", "49.39"], ["4853", "4854", "4855"]),
    s("transport.motor", "Car sales, garages and repairs", ["451", "452", "453", "454", "473"], ["45", "47.30"], ["441", "8111", "457"]),
    s("transport.travel", "Travel agents and tours", ["79"], ["79"], ["5615"]),
  ] },
  { id: "technology", name: "Technology and software", subs: [
    s("technology.software", "Software and apps", ["5821", "5829", "62011", "62012"], ["58.2", "62.01"], ["5132", "541511"]),
    s("technology.it-services", "IT services and support", ["6202", "6203", "6209", "9511"], ["62.02", "62.03", "62.09", "95.11"], ["541512", "541513", "541519", "811210"]),
    s("technology.ai-data", "AI and data", ["6311", "6399"], ["63.11", "63.99"], ["518210", "519290"]),
    s("technology.cybersecurity", "Cybersecurity", ["6202", "6209", "8020"], ["62.02", "62.09", "80.20"], ["541512", "541519", "561621"]),
    s("technology.hardware", "Hardware and devices", ["261", "262", "263", "264", "4651"], ["26.1", "26.2", "26.3", "26.4", "46.51"], ["3341", "3342", "3343", "423430"]),
    s("technology.telecoms", "Telecoms", ["61"], ["61"], ["517"]),
  ] },
  { id: "crypto", name: "Crypto and digital assets", subs: [
    s("crypto.protocols", "Blockchains and protocols", ["62012"], ["62.01"], ["541511"]),
    s("crypto.defi", "DeFi", ["64999", "6619"], ["64.99", "66.19"], ["523999"]),
    s("crypto.exchanges", "Exchanges and wallets", ["6612", "6619"], ["66.12", "66.19"], ["523160", "523210"]),
    s("crypto.nfts", "NFTs and on-chain games", ["5821", "62012"], ["58.21", "62.01"], ["513210"]),
    s("crypto.infrastructure", "Infrastructure such as nodes and indexers", ["6311"], ["63.11"], ["518210"]),
    s("crypto.audits", "Audits and security", ["6202"], ["62.02"], ["541512"]),
  ] },
  { id: "finance", name: "Finance and insurance", subs: [
    s("finance.banking", "Banking and lending", ["641", "6491", "6492"], ["64.1", "64.91", "64.92"], ["5221", "5222"], "fca"),
    s("finance.payments", "Payments", ["6619"], ["66.19"], ["522320"], "fca"),
    s("finance.investing", "Investing and asset management", ["663", "6430", "6612"], ["66.3", "64.30", "66.12"], ["5239", "5259", "523150"], "fca"),
    s("finance.vc-pe", "Venture capital and private equity", ["64303"], ["64.99", "64.30"], ["523910"]),
    s("finance.insurance", "Insurance", ["65", "6621", "6622", "6629"], ["65", "66.2"], ["524"], "fca"),
    s("finance.advice", "Financial advice", ["6619"], ["66.19"], ["523940"], "fca"),
  ] },
  { id: "professional", name: "Professional services", subs: [
    s("professional.accounting", "Accounting and bookkeeping", ["692"], ["69.20"], ["5412"], "accountancy"),
    s("professional.legal", "Legal", ["691"], ["69.10"], ["5411"], "sra"),
    s("professional.consulting", "Consulting", ["7021", "7022"], ["70.21", "70.22"], ["5416"]),
    s("professional.recruitment", "Recruitment and HR", ["78"], ["78"], ["5613"]),
    s("professional.architecture", "Architecture and engineering", ["7111", "71121", "71122", "712"], ["71.11", "71.12", "71.2"], ["54131", "54132", "54133", "54138"]),
    s("professional.admin", "Admin and business support", ["82"], ["82"], ["5611", "5614"]),
  ] },
  { id: "media", name: "Marketing, media and creative", subs: [
    s("media.agencies", "Marketing and PR agencies", ["731", "7021", "732"], ["73.1", "70.21", "73.2"], ["5418", "54182", "54191"]),
    s("media.publishing", "Publishing and news", ["581", "639"], ["58.1", "63.9"], ["5131", "516210", "519110"]),
    s("media.film-tv", "Film, TV and video", ["591", "60"], ["59.1", "60"], ["5121", "516120"]),
    s("media.music-audio", "Music and audio", ["592", "601"], ["59.2", "60.1"], ["5122", "516110"]),
    s("media.photography", "Photography", ["742"], ["74.20"], ["54192"]),
    s("media.design", "Design studios", ["741"], ["74.10"], ["5414"]),
    s("media.creators", "Creators and influencers", ["9003"], ["90.03"], ["711510"]),
  ] },
  { id: "health", name: "Health and care", subs: [
    s("health.clinics", "Clinics and GPs", ["8621", "8622", "861"], ["86.21", "86.22", "86.1"], ["6211", "6214", "622"], "cqc"),
    s("health.dental-optical", "Dentists and opticians", ["8623", "4778"], ["86.23", "47.78"], ["6212", "62132", "456130"], "cqc"),
    s("health.pharmacies", "Pharmacies", ["4773"], ["47.73"], ["456110"], "gphc"),
    s("health.therapy", "Physio and therapy", ["8690"], ["86.90"], ["62134", "62133", "62139"]),
    s("health.mental", "Mental health", ["8720", "8690"], ["87.20", "86.90"], ["62133", "62142", "623220"]),
    s("health.care", "Care homes and home care", ["871", "873", "8810", "879"], ["87.1", "87.3", "88.10", "87.9"], ["623", "6216", "62412"], "cqc"),
    s("health.vets", "Vets", ["75"], ["75"], ["541940"], "rcvs"),
  ] },
  { id: "beauty", name: "Beauty, fitness and wellbeing", subs: [
    s("beauty.salons", "Hair and beauty salons", ["96020"], ["96.02"], ["812112"]),
    s("beauty.barbers", "Barbers", ["96020"], ["96.02"], ["812111"]),
    s("beauty.nails", "Nails and aesthetics", ["96020", "9609"], ["96.02", "96.09"], ["812113", "812199"]),
    s("beauty.spas", "Spas", ["9604"], ["96.04"], ["812199"]),
    s("beauty.gyms", "Gyms and personal training", ["9313"], ["93.13"], ["713940"]),
    s("beauty.studios", "Yoga, pilates and other studios", ["8551", "9313"], ["85.51", "93.13"], ["611620", "713940"]),
  ] },
  { id: "education", name: "Education and childcare", subs: [
    s("education.childcare", "Nurseries and childcare", ["851", "8891"], ["85.1", "88.91"], ["6244"], "ofsted"),
    s("education.schools", "Schools", ["852", "853"], ["85.2", "85.3"], ["6111"], "ofsted"),
    s("education.tutoring", "Tutoring", ["8559"], ["85.59"], ["611691"]),
    s("education.universities", "Universities and colleges", ["854"], ["85.4"], ["6112", "6113"]),
    s("education.online", "Online courses", ["8559", "8560"], ["85.59", "85.60"], ["611710", "611699"]),
    s("education.training", "Training and coaching", ["8559", "8553", "8552"], ["85.59", "85.53", "85.52"], ["6114", "6115", "611430"]),
  ] },
  { id: "leisure", name: "Sport, arts and leisure", subs: [
    s("leisure.sports-clubs", "Sports clubs", ["9312", "9311"], ["93.12", "93.11"], ["711211", "713990"]),
    s("leisure.events", "Events and festivals", ["8230", "9001", "9002"], ["82.30", "90.01", "90.02"], ["561920", "711310", "711320"]),
    s("leisure.venues", "Venues", ["9004", "9329"], ["90.04", "93.29"], ["71131", "7139"]),
    s("leisure.attractions", "Museums, galleries and attractions", ["910", "9321"], ["91.0", "93.21"], ["712", "7131"]),
    s("leisure.gaming", "Gaming and esports", ["5821", "9200", "9319"], ["58.21", "92.00", "93.19"], ["513210", "7132"]),
  ] },
  { id: "home", name: "Home and personal services", subs: [
    s("home.cleaning", "Cleaning", ["812"], ["81.2"], ["56172", "56174"]),
    s("home.gardening", "Gardening and landscaping", ["8130"], ["81.30"], ["56173"]),
    s("home.removals", "Removals and storage", ["4942", "5210"], ["49.42", "52.10"], ["484210", "493190"]),
    s("home.pets", "Pet care and grooming", ["9609"], ["96.09"], ["812910"]),
    s("home.repairs", "Repairs and handyman work", ["952", "4399"], ["95.2", "43.99"], ["8114", "811490"]),
    s("home.security", "Security", ["801", "802", "803"], ["80.1", "80.2", "80.3"], ["56161", "56162"], "sia"),
    s("home.funerals", "Funeral services", ["9603"], ["96.03"], ["8122"]),
  ] },
  { id: "community", name: "Charities, community and public sector", subs: [
    s("community.charities", "Charities", ["8899", "9499"], ["88.99", "94.99"], ["8132", "813219"]),
    s("community.social-enterprises", "Social enterprises", ["8899", "8810"], ["88.99", "88.10"], ["624190"]),
    s("community.groups", "Community groups and clubs", ["9499", "9412"], ["94.99", "94.12"], ["8134", "8139"]),
    s("community.faith", "Faith organisations", ["9491"], ["94.91"], ["8131"]),
    s("community.government", "Local and central government", ["841", "842", "843"], ["84.1", "84.2", "84.3"], ["921", "922", "923", "924", "925", "926", "928"]),
  ] },
];

export const INDUSTRIES = INDUSTRY_BRACKETS.flatMap((b, bi) => b.subs.map((x, i) => ({ ...x, bracket: b.id, position: bi * 100 + i })));
