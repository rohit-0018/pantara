// What each starter template asks before it is opened (design/32, user 2026-11-27: "templates usages should be predefined and accurate with
// set of questions to gather information from the user"). Researched per business, UK first; every answer removes the rows the member
// does not need, or adds an optional one, by the row ids of cuts-starters.ts; the first choice of each is the template as written. Where the
// business is and the budget are asked of every template by the Studio itself. Checked by template-questions.test.ts.

export type StarterAdd = { id: string; code: string; title: string; phase: "ground" | "build" | "verify" | "ship"; after: string[]; scope: string; criteria: string[]; /** whole GBP */ price: number };
export type StarterQuestion = { id: string; ask: string; why: string; multi: boolean; options: { value: string; label: string; drop?: string[]; add?: StarterAdd[] }[] };

export const STARTER_QUESTIONS: Record<string, StarterQuestion[]> = {
  "starter-meme-coin": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything already done comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company with a bank account",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A coin name, logo, picture and memes",
          "drop": [
            "brd",
            "img"
          ]
        },
        {
          "value": "website",
          "label": "A website for the coin",
          "drop": [
            "web",
            "pol"
          ]
        },
        {
          "value": "community",
          "label": "A chat group with members and moderators",
          "drop": [
            "com"
          ]
        }
      ]
    },
    {
      "id": "funding",
      "ask": "Will you raise money for the launch, or pay for it yourself?",
      "why": "Raising money from investors or a loan is a job of its own.",
      "multi": false,
      "options": [
        {
          "value": "raise",
          "label": "Raise some of it from investors or a loan"
        },
        {
          "value": "self",
          "label": "Pay for it all myself",
          "drop": [
            "cap"
          ]
        }
      ]
    },
    {
      "id": "contract",
      "ask": "Will you have your own coin contract, or use a launch site's ready-made coin?",
      "why": "Launch sites create the coin and its trading pool for you, so there is no contract to write, audit or release.",
      "multi": false,
      "options": [
        {
          "value": "own",
          "label": "Our own coin contract and trading pool"
        },
        {
          "value": "launch-site",
          "label": "A launch site's ready-made coin and pool",
          "drop": [
            "ctr",
            "aud",
            "fix",
            "pool",
            "key"
          ]
        }
      ]
    },
    {
      "id": "website",
      "ask": "Do you want a website, or just social channels?",
      "why": "Without a site there is no site to build and no site terms to write.",
      "multi": false,
      "options": [
        {
          "value": "site",
          "label": "A one-page website with how to buy"
        },
        {
          "value": "social",
          "label": "Social channels only",
          "drop": [
            "web",
            "pol"
          ]
        }
      ]
    },
    {
      "id": "promotion",
      "ask": "Who will run the launch-week promotion?",
      "why": "The plan includes a marketing plan; running the campaign for you is an extra job.",
      "multi": false,
      "options": [
        {
          "value": "myself",
          "label": "I will run it myself from the plan"
        },
        {
          "value": "hire",
          "label": "Hire someone to run it",
          "add": [
            {
              "id": "promo",
              "code": "GRO.DIST",
              "title": "Launch-week promotion campaign run for the coin",
              "phase": "ship",
              "after": [
                "mkt"
              ],
              "scope": "Running the launch-week posts, community raids and creator shout-outs from the marketing plan. Paying influencers is a cost, not part of the job.",
              "criteria": [
                "A posting calendar for launch week is agreed before launch day",
                "Every planned post and shout-out goes out on its agreed day",
                "A short report shows reach, new holders and new chat members for the week"
              ],
              "price": 2500
            }
          ]
        }
      ]
    }
  ],
  "starter-launchpad": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything already done comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company with a bank account",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A name, logo and brand look",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "designs",
          "label": "Screen designs for projects and buyers",
          "drop": [
            "spec"
          ]
        },
        {
          "value": "projects",
          "label": "Projects signed up to launch with us",
          "drop": [
            "first"
          ]
        }
      ]
    },
    {
      "id": "checks",
      "ask": "Will buyers pass identity checks before joining a sale?",
      "why": "Identity and sanctions checks are a separate build and supplier.",
      "multi": false,
      "options": [
        {
          "value": "checked",
          "label": "Yes, every buyer is checked"
        },
        {
          "value": "open",
          "label": "No, any wallet may join where the law allows",
          "drop": [
            "kyc"
          ]
        }
      ]
    },
    {
      "id": "networks",
      "ask": "Will sales run on one blockchain network or several?",
      "why": "Each extra network needs the contracts set up and tested again.",
      "multi": false,
      "options": [
        {
          "value": "one",
          "label": "One network to start"
        },
        {
          "value": "several",
          "label": "Several networks from day one",
          "add": [
            {
              "id": "net2",
              "code": "PROTO.SOL.PERIPH",
              "title": "Sale and claim contracts set up on a second network",
              "phase": "build",
              "after": [
                "ctr"
              ],
              "scope": "Deploying and testing the sale and claim contracts on a second network, with the tracking service following both. New contract features are out.",
              "criteria": [
                "The contracts run on the second network's test network with the same rules",
                "A full test sale and claim passes on the second network",
                "Sale tracking shows sales from both networks"
              ],
              "price": 6000
            }
          ]
        }
      ]
    },
    {
      "id": "platform-token",
      "ask": "Will the launchpad have its own token that buyers hold to get into sales?",
      "why": "A platform token needs its own supply and tier design.",
      "multi": false,
      "options": [
        {
          "value": "no-token",
          "label": "No, sales are open without our own token"
        },
        {
          "value": "token",
          "label": "Yes, holding our token gives buyers a place",
          "add": [
            {
              "id": "tiers",
              "code": "TOKEN.SCHED",
              "title": "Platform token supply and holder tiers",
              "phase": "ground",
              "after": [
                "fee"
              ],
              "scope": "How many platform tokens exist, who holds what and when it unlocks, and how much a buyer must hold for each tier of sale access.",
              "criteria": [
                "A supply table shows every holder group and its unlock dates",
                "Each tier states the amount to hold and the sale place it gives",
                "The tier rules are written so the contract developer can build them"
              ],
              "price": 4000
            }
          ]
        }
      ]
    },
    {
      "id": "card-payments",
      "ask": "Can buyers pay by card or bank transfer, or only in crypto?",
      "why": "Taking pounds means working with a regulated payment partner.",
      "multi": false,
      "options": [
        {
          "value": "crypto",
          "label": "Only in crypto"
        },
        {
          "value": "card",
          "label": "Card or bank transfer as well",
          "add": [
            {
              "id": "onramp",
              "code": "GEN.JOB",
              "title": "Card and bank payments through a regulated partner",
              "phase": "build",
              "after": [
                "app"
              ],
              "scope": "Choosing a regulated payment partner that turns card and bank payments into crypto and adding it to the sale screens. Getting your own licence is out.",
              "criteria": [
                "A signed agreement with a regulated payment partner",
                "A test buyer can pay by card and receive their sale place",
                "Refunds and failed payments are handled and shown to the buyer"
              ],
              "price": 4500
            }
          ]
        }
      ]
    },
    {
      "id": "busy",
      "ask": "How busy do you expect the first sales to be?",
      "why": "A rehearsal with thousands of test buyers is only needed for big sales.",
      "multi": false,
      "options": [
        {
          "value": "thousands",
          "label": "Thousands of buyers at once"
        },
        {
          "value": "hundreds",
          "label": "A few hundred buyers at most",
          "drop": [
            "load"
          ]
        }
      ]
    }
  ],
  "starter-nft-collection": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything already done comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company with a bank account",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "artwork",
          "label": "Finished artwork for every piece",
          "drop": [
            "art",
            "gen"
          ]
        },
        {
          "value": "brand",
          "label": "A collection name, logo and brand look",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "community",
          "label": "A chat group and an early buyers list",
          "drop": [
            "comm"
          ]
        }
      ]
    },
    {
      "id": "mint-where",
      "ask": "Will people mint on your own site, or on a marketplace's launch page?",
      "why": "Marketplaces offer a ready-made, already checked mint contract and page, so those jobs fall away.",
      "multi": false,
      "options": [
        {
          "value": "own-site",
          "label": "Our own mint site and contract"
        },
        {
          "value": "marketplace",
          "label": "A marketplace's ready-made launch page",
          "drop": [
            "ctr",
            "mint",
            "pol",
            "aud",
            "fix",
            "key"
          ]
        }
      ]
    },
    {
      "id": "storage",
      "ask": "Should the art be stored permanently, or is the marketplace's copy enough?",
      "why": "Permanent storage keeps pieces from vanishing if a server goes away.",
      "multi": false,
      "options": [
        {
          "value": "permanent",
          "label": "Stored permanently"
        },
        {
          "value": "marketplace",
          "label": "The marketplace's copy is enough",
          "drop": [
            "store"
          ]
        }
      ]
    },
    {
      "id": "perks",
      "ask": "Do holders get anything beyond the art?",
      "why": "Physical items or event access need sourcing and a way to check who holds a piece.",
      "multi": false,
      "options": [
        {
          "value": "art-only",
          "label": "Just the art"
        },
        {
          "value": "perks",
          "label": "Physical items or event access too",
          "add": [
            {
              "id": "perk",
              "code": "GEN.JOB",
              "title": "Holder perks: physical items or event access set up",
              "phase": "ship",
              "after": [
                "sup"
              ],
              "scope": "Sourcing the physical items or event places promised to holders and a simple way to check a wallet holds a piece before claiming. Running the event is out.",
              "criteria": [
                "Each perk has a supplier, a cost and a delivery date agreed",
                "A holder can prove they own a piece and claim a perk once only",
                "A test claim works from start to finish"
              ],
              "price": 3000
            }
          ]
        }
      ]
    },
    {
      "id": "promotion",
      "ask": "Who will run the promotion before the mint?",
      "why": "The plan includes a marketing plan; running the campaign for you is an extra job.",
      "multi": false,
      "options": [
        {
          "value": "myself",
          "label": "I will run it myself from the plan"
        },
        {
          "value": "hire",
          "label": "Hire someone to run it",
          "add": [
            {
              "id": "promo",
              "code": "GRO.DIST",
              "title": "Pre-mint promotion campaign run for the collection",
              "phase": "ship",
              "after": [
                "mkt"
              ],
              "scope": "Running the posts, artist collaborations and creator shout-outs from the marketing plan in the weeks before the mint. Paying influencers is a cost, not part of the job.",
              "criteria": [
                "A posting calendar up to mint day is agreed",
                "Every planned post and collaboration goes out on its agreed day",
                "A short report shows reach, early buyers list sign-ups and new chat members"
              ],
              "price": 2500
            }
          ]
        }
      ]
    }
  ],
  "starter-dao": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything already done comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "rules",
          "label": "Written voting and decision rules",
          "drop": [
            "gov"
          ]
        },
        {
          "value": "wrapper",
          "label": "A legal entity for the DAO",
          "drop": [
            "wrap"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A DAO name, logo and brand look",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "treasury",
          "label": "A shared treasury wallet with several signers",
          "drop": [
            "ms"
          ]
        }
      ]
    },
    {
      "id": "voting",
      "ask": "Will members vote with a token, or one vote per member?",
      "why": "Without a voting token there is no token supply to plan and no token legal view.",
      "multi": false,
      "options": [
        {
          "value": "token",
          "label": "With a voting token"
        },
        {
          "value": "one-each",
          "label": "One member, one vote, no token",
          "drop": [
            "sup",
            "law"
          ]
        }
      ]
    },
    {
      "id": "counting",
      "ask": "Should votes be counted on the blockchain, or off it with signers carrying them out?",
      "why": "Off-chain votes are free and need no contracts, but signers must act on the result.",
      "multi": false,
      "options": [
        {
          "value": "on-chain",
          "label": "On the blockchain, contracts release the money"
        },
        {
          "value": "off-chain",
          "label": "Off the blockchain, signers pay out after a vote",
          "drop": [
            "ctr",
            "aud",
            "fix",
            "key"
          ]
        }
      ]
    },
    {
      "id": "contributors",
      "ask": "Will the DAO pay anyone for their work?",
      "why": "Paid contributors need a signed agreement on pay and who owns their work.",
      "multi": false,
      "options": [
        {
          "value": "paid",
          "label": "Yes, some contributors will be paid"
        },
        {
          "value": "volunteers",
          "label": "No, everyone volunteers",
          "drop": [
            "pay"
          ]
        }
      ]
    },
    {
      "id": "treasury-raise",
      "ask": "Will you raise money from early backers to fill the treasury?",
      "why": "Raising from backers is a placement job with its own paperwork.",
      "multi": false,
      "options": [
        {
          "value": "no-raise",
          "label": "No, members fund it as we go"
        },
        {
          "value": "raise",
          "label": "Yes, raise from early backers",
          "add": [
            {
              "id": "raise",
              "code": "CAP.TOKEN",
              "title": "Treasury raise from early backers",
              "phase": "ground",
              "after": [
                "wrap"
              ],
              "scope": "Finding early backers and agreeing terms for money into the treasury in return for future voting tokens, with the paperwork signed through the DAO's legal entity.",
              "criteria": [
                "A short pitch and term sheet are agreed with the founders",
                "Each backer signs the agreed paperwork",
                "The money arrives in the treasury wallet and is recorded in the books"
              ],
              "price": 5000
            }
          ]
        }
      ]
    }
  ],
  "starter-telegram-mini-app": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything already done comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company with a bank account",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A name, logo and brand look",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "designs",
          "label": "Screen designs for the mini app",
          "drop": [
            "ux"
          ]
        },
        {
          "value": "channel",
          "label": "A Telegram bot and channel with followers",
          "drop": [
            "bot"
          ]
        }
      ]
    },
    {
      "id": "crypto",
      "ask": "Will the app hold or pay out crypto, or only points?",
      "why": "Holding or paying out crypto needs contracts, an outside audit and safe admin keys.",
      "multi": false,
      "options": [
        {
          "value": "crypto",
          "label": "Yes, through a wallet and contracts"
        },
        {
          "value": "points",
          "label": "Points only, no crypto paid out",
          "drop": [
            "ctr",
            "aud",
            "fix",
            "key"
          ]
        }
      ]
    },
    {
      "id": "stars",
      "ask": "Will users buy anything inside the app?",
      "why": "Telegram requires its own Stars currency for digital items sold in a mini app.",
      "multi": false,
      "options": [
        {
          "value": "free",
          "label": "No, the app is free to use"
        },
        {
          "value": "stars",
          "label": "Yes, digital items or upgrades",
          "add": [
            {
              "id": "stars",
              "code": "FE.APP.SURFACE",
              "title": "In-app purchases with Telegram Stars",
              "phase": "build",
              "after": [
                "app",
                "back"
              ],
              "scope": "The shop screen, payment with Telegram Stars and the server step that gives the item once payment is confirmed. Pricing the items is out.",
              "criteria": [
                "A test user can buy an item with Stars and receives it at once",
                "A failed or cancelled payment gives nothing and says why",
                "Every purchase is recorded against the user's account"
              ],
              "price": 2500
            }
          ]
        }
      ]
    },
    {
      "id": "promotion",
      "ask": "Who will run the launch promotion?",
      "why": "The plan includes a marketing plan; running the campaign for you is an extra job.",
      "multi": false,
      "options": [
        {
          "value": "myself",
          "label": "I will run it myself from the plan"
        },
        {
          "value": "hire",
          "label": "Hire someone to run it",
          "add": [
            {
              "id": "promo",
              "code": "GRO.DIST",
              "title": "Launch campaign across Telegram channels",
              "phase": "ship",
              "after": [
                "mkt"
              ],
              "scope": "Placing posts in other Telegram channels and groups and running launch-week shout-outs from the marketing plan. Paid placements are a cost, not part of the job.",
              "criteria": [
                "A list of channels and dates is agreed before launch",
                "Every planned post goes out on its agreed day",
                "A short report shows new users and channel members from each placement"
              ],
              "price": 2500
            }
          ]
        }
      ]
    }
  ],
  "starter-saas-product": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything already done comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company with a bank account",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A product name, logo and brand look",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "prototype",
          "label": "Screen designs or a clickable prototype",
          "drop": [
            "scope"
          ]
        },
        {
          "value": "website",
          "label": "A website with pricing and sign-up",
          "drop": [
            "site"
          ]
        }
      ]
    },
    {
      "id": "funding",
      "ask": "Will you raise money for the build, or pay for it yourself?",
      "why": "Raising money from investors or a loan is a job of its own.",
      "multi": false,
      "options": [
        {
          "value": "raise",
          "label": "Raise some of it from investors or a loan"
        },
        {
          "value": "self",
          "label": "Pay for it all myself",
          "drop": [
            "cap"
          ]
        }
      ]
    },
    {
      "id": "payments",
      "ask": "Do customers pay inside the product?",
      "why": "Card payments, plans and invoices are a build of their own.",
      "multi": false,
      "options": [
        {
          "value": "subscription",
          "label": "Yes, they pay a subscription by card"
        },
        {
          "value": "no-payments",
          "label": "No, it is free or we invoice by hand",
          "drop": [
            "pay"
          ]
        }
      ]
    },
    {
      "id": "buyers",
      "ask": "Will larger companies buy it and ask about your security?",
      "why": "UK companies often want Cyber Essentials (a government-backed security badge) and a data agreement before they sign.",
      "multi": false,
      "options": [
        {
          "value": "small",
          "label": "No, mainly individuals or small firms"
        },
        {
          "value": "large",
          "label": "Yes, larger companies with security questions",
          "add": [
            {
              "id": "trust",
              "code": "GEN.JOB",
              "title": "Cyber Essentials certificate and data processing agreement",
              "phase": "verify",
              "after": [
                "sec",
                "pol"
              ],
              "scope": "Getting the Cyber Essentials certificate and writing the data processing agreement and security answers larger customers ask for under UK GDPR.",
              "criteria": [
                "A Cyber Essentials certificate is issued in the company's name",
                "A data processing agreement is ready to send to customers",
                "A standard set of security answers is written for buyer questionnaires"
              ],
              "price": 1800
            }
          ]
        }
      ]
    },
    {
      "id": "phones",
      "ask": "Does it also need to be a phone app in the app stores?",
      "why": "A phone app is extra building, testing and store approval on top of the web app.",
      "multi": false,
      "options": [
        {
          "value": "web",
          "label": "No, it runs in the browser"
        },
        {
          "value": "phone",
          "label": "Yes, an iPhone and Android app too",
          "add": [
            {
              "id": "mobile",
              "code": "FE.APP.SURFACE",
              "title": "iPhone and Android app with store listings",
              "phase": "build",
              "after": [
                "app",
                "back"
              ],
              "scope": "A phone app for both phone types using the same back end, with the store accounts, listings and approval. New features beyond the web app are out.",
              "criteria": [
                "The main features of the web app work on a range of real phones",
                "Users sign in with the same account as on the web",
                "Both app stores approve the app and it can be downloaded"
              ],
              "price": 15000
            }
          ]
        }
      ]
    }
  ],
  "starter-mobile-app": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything already done comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company with a bank account",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A product name, logo and brand look",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "prototype",
          "label": "Screen designs or a clickable prototype",
          "drop": [
            "ux"
          ]
        },
        {
          "value": "website",
          "label": "A landing page or website",
          "drop": [
            "site"
          ]
        }
      ]
    },
    {
      "id": "funding",
      "ask": "Will you raise money for the build, or pay for it yourself?",
      "why": "Raising money from investors or a loan is a job of its own.",
      "multi": false,
      "options": [
        {
          "value": "raise",
          "label": "Raise some of it from investors or a loan"
        },
        {
          "value": "self",
          "label": "Pay for it all myself",
          "drop": [
            "cap"
          ]
        }
      ]
    },
    {
      "id": "accounts",
      "ask": "Do users sign in and have their data saved online?",
      "why": "Accounts and saved data need a server, a database and hosting.",
      "multi": false,
      "options": [
        {
          "value": "online",
          "label": "Yes, users sign in and data is saved online"
        },
        {
          "value": "on-phone",
          "label": "No, everything stays on the phone",
          "drop": [
            "back",
            "host"
          ]
        }
      ]
    },
    {
      "id": "purchases",
      "ask": "Do people pay inside the app?",
      "why": "Subscriptions and in-app purchases go through Apple and Google and need their own set-up.",
      "multi": false,
      "options": [
        {
          "value": "free",
          "label": "No, the app is free"
        },
        {
          "value": "pay",
          "label": "Yes, subscriptions or in-app purchases",
          "add": [
            {
              "id": "iap",
              "code": "FE.APP.SURFACE",
              "title": "Subscriptions and in-app purchases set up",
              "phase": "build",
              "after": [
                "ios"
              ],
              "scope": "The products set up in both app stores, the purchase and restore screens and the check that unlocks paid features. Setting prices is out.",
              "criteria": [
                "A test user can buy and restore a purchase on iPhone and Android",
                "Paid features unlock only after a confirmed purchase",
                "Cancelled or expired subscriptions lock the paid features again"
              ],
              "price": 3000
            }
          ]
        }
      ]
    },
    {
      "id": "waitlist",
      "ask": "Do you want a waitlist page before the app is out?",
      "why": "A landing page collects sign-ups early; skip it to go straight to the stores.",
      "multi": false,
      "options": [
        {
          "value": "waitlist",
          "label": "Yes, a landing page with a waitlist"
        },
        {
          "value": "stores",
          "label": "No, go straight to the app stores",
          "drop": [
            "site"
          ]
        }
      ]
    }
  ],
  "starter-restaurant": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything you already have comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A name, logo and brand",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "premises",
          "label": "The premises, lease signed",
          "drop": [
            "site"
          ]
        },
        {
          "value": "website",
          "label": "A website",
          "drop": [
            "web",
            "pol"
          ]
        }
      ]
    },
    {
      "id": "funding",
      "ask": "How will you pay for setting up?",
      "why": "Raising money from investors or a lender is a job of its own.",
      "multi": false,
      "options": [
        {
          "value": "raise",
          "label": "Investors or a loan for some of it"
        },
        {
          "value": "own",
          "label": "All my own money",
          "drop": [
            "cap"
          ]
        }
      ]
    },
    {
      "id": "unit",
      "ask": "What state is the unit in?",
      "why": "A unit that was already a restaurant needs far less building work.",
      "multi": false,
      "options": [
        {
          "value": "shell",
          "label": "An empty unit that needs a full fit-out"
        },
        {
          "value": "former",
          "label": "A former restaurant, kitchen and services in place",
          "drop": [
            "per",
            "plu",
            "ele",
            "kit",
            "sup"
          ]
        }
      ]
    },
    {
      "id": "service",
      "ask": "How will customers eat?",
      "why": "Seating decides the dining room work and any outside tables need a council licence.",
      "multi": false,
      "options": [
        {
          "value": "dine-in",
          "label": "Sit-down dining inside"
        },
        {
          "value": "outside",
          "label": "Sit-down dining, with tables outside on the pavement",
          "add": [
            {
              "id": "pave",
              "code": "GEN.JOB",
              "title": "Pavement licence for outside tables",
              "phase": "ground",
              "after": [
                "site"
              ],
              "scope": "Applying to the council for a pavement licence to put tables and chairs outside, with the site plan and insurance it asks for.",
              "criteria": [
                "Application sent with a plan of where the tables go",
                "Licence granted or the council's conditions written down"
              ],
              "price": 450
            }
          ]
        },
        {
          "value": "takeaway",
          "label": "Takeaway and delivery only, no dining room",
          "drop": [
            "fit"
          ]
        }
      ]
    },
    {
      "id": "delivery",
      "ask": "Will you sell through delivery apps like Deliveroo or Uber Eats?",
      "why": "Listing on the apps needs photos, a delivery menu and packaging.",
      "multi": false,
      "options": [
        {
          "value": "no",
          "label": "No, customers come to us"
        },
        {
          "value": "yes",
          "label": "Yes, on one or more delivery apps",
          "add": [
            {
              "id": "dlv",
              "code": "GEN.JOB",
              "title": "Delivery app set-up, food photos and takeaway packaging",
              "phase": "build",
              "after": [
                "brd",
                "menu"
              ],
              "scope": "Opening accounts on the delivery apps, loading the menu with photos and choosing packaging that keeps food hot and carries the brand.",
              "criteria": [
                "Restaurant live on each chosen app with every dish photographed",
                "Packaging chosen and first order placed",
                "Allergen notes shown on each dish"
              ],
              "price": 900
            }
          ]
        }
      ]
    },
    {
      "id": "team",
      "ask": "Who will work in the kitchen and on the floor?",
      "why": "Hiring and training a team is a job; a team you already have is not.",
      "multi": false,
      "options": [
        {
          "value": "hire",
          "label": "A team I still need to hire and train"
        },
        {
          "value": "have",
          "label": "Me and people I already have",
          "drop": [
            "staff"
          ]
        }
      ]
    }
  ],
  "starter-cafe": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything you already have comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A name, logo and brand",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "premises",
          "label": "The premises, lease signed",
          "drop": [
            "site"
          ]
        },
        {
          "value": "website",
          "label": "A website",
          "drop": [
            "web",
            "pol"
          ]
        }
      ]
    },
    {
      "id": "funding",
      "ask": "How will you pay for setting up?",
      "why": "Raising money from investors or a lender is a job of its own.",
      "multi": false,
      "options": [
        {
          "value": "raise",
          "label": "Investors or a loan for some of it"
        },
        {
          "value": "own",
          "label": "All my own money",
          "drop": [
            "cap"
          ]
        }
      ]
    },
    {
      "id": "unit",
      "ask": "What state is the unit in?",
      "why": "Taking over a café that is already fitted cuts out most of the building work.",
      "multi": false,
      "options": [
        {
          "value": "shell",
          "label": "An empty unit that needs a full fit-out"
        },
        {
          "value": "former",
          "label": "A former café, water, power and machine in place",
          "drop": [
            "per",
            "plu",
            "ele",
            "mach"
          ]
        }
      ]
    },
    {
      "id": "food",
      "ask": "Will you cook hot food on site?",
      "why": "Cooking needs an extractor hood and a proper cooking area; reheating does not.",
      "multi": false,
      "options": [
        {
          "value": "cold",
          "label": "No, drinks with cakes and sandwiches"
        },
        {
          "value": "hot",
          "label": "Yes, hot food cooked here",
          "add": [
            {
              "id": "cook",
              "code": "GEN.JOB",
              "title": "Kitchen extraction and cooking area",
              "phase": "build",
              "after": [
                "per"
              ],
              "scope": "Fitting an extractor hood and ducting, a cooking area and the fire safety it needs, so hot food can be cooked to the council's rules.",
              "criteria": [
                "Extractor hood fitted and ducted outside",
                "Cooking area passes the installer's gas or electrical check",
                "Filters and cleaning schedule handed over"
              ],
              "price": 6000
            }
          ]
        }
      ]
    },
    {
      "id": "outside",
      "ask": "Do you want tables outside on the pavement?",
      "why": "Tables on the pavement need a licence from the council.",
      "multi": false,
      "options": [
        {
          "value": "no",
          "label": "No, seating inside only"
        },
        {
          "value": "yes",
          "label": "Yes, some tables outside",
          "add": [
            {
              "id": "pave",
              "code": "GEN.JOB",
              "title": "Pavement licence for outside tables",
              "phase": "ground",
              "after": [
                "site"
              ],
              "scope": "Applying to the council for a pavement licence to put tables and chairs outside, with the site plan and insurance it asks for.",
              "criteria": [
                "Application sent with a plan of where the tables go",
                "Licence granted or the council's conditions written down"
              ],
              "price": 450
            }
          ]
        }
      ]
    },
    {
      "id": "team",
      "ask": "Who will make the drinks and serve?",
      "why": "Hiring and training baristas is a job; a team you already have is not.",
      "multi": false,
      "options": [
        {
          "value": "hire",
          "label": "Baristas I still need to hire and train"
        },
        {
          "value": "have",
          "label": "Me and people I already have",
          "drop": [
            "staff"
          ]
        }
      ]
    }
  ],
  "starter-bakery": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything you already have comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A name, logo and brand",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "premises",
          "label": "The premises, lease signed",
          "drop": [
            "site"
          ]
        },
        {
          "value": "recipes",
          "label": "Recipes already tested and costed",
          "drop": [
            "rec"
          ]
        }
      ]
    },
    {
      "id": "funding",
      "ask": "How will you pay for setting up?",
      "why": "Raising money from investors or a lender is a job of its own.",
      "multi": false,
      "options": [
        {
          "value": "raise",
          "label": "Investors or a loan for some of it"
        },
        {
          "value": "own",
          "label": "All my own money",
          "drop": [
            "cap"
          ]
        }
      ]
    },
    {
      "id": "unit",
      "ask": "What state is the unit in?",
      "why": "A unit that was already a bakery has the gas, drains and power ovens need.",
      "multi": false,
      "options": [
        {
          "value": "shell",
          "label": "An empty unit that needs a full fit-out"
        },
        {
          "value": "former",
          "label": "A former bakery, ovens and services in place",
          "drop": [
            "per",
            "plu",
            "ele",
            "ovn"
          ]
        }
      ]
    },
    {
      "id": "selling",
      "ask": "Who will you sell to?",
      "why": "A shop needs a counter, sign and till; selling to cafés needs a trade price list.",
      "multi": false,
      "options": [
        {
          "value": "shop",
          "label": "Customers walking into my shop"
        },
        {
          "value": "both",
          "label": "My shop, and also cafés and shops",
          "add": [
            {
              "id": "trade",
              "code": "GEN.JOB",
              "title": "Trade price list and first wholesale customers",
              "phase": "build",
              "after": [
                "rec",
                "brd"
              ],
              "scope": "A price list with minimum orders and delivery days for cafés and shops, and approaching local businesses to win the first regular orders.",
              "criteria": [
                "Trade price list with minimums and delivery days written",
                "At least ten local businesses approached",
                "First regular order agreed"
              ],
              "price": 700
            }
          ]
        },
        {
          "value": "wholesale",
          "label": "Only cafés and shops, no shop front",
          "drop": [
            "fit",
            "sign",
            "pos"
          ]
        }
      ]
    },
    {
      "id": "eat-in",
      "ask": "Will customers sit down and eat in?",
      "why": "Seating means tables, a coffee station and usually a customer toilet.",
      "multi": false,
      "options": [
        {
          "value": "takeaway",
          "label": "No, takeaway from the counter"
        },
        {
          "value": "seats",
          "label": "Yes, a few tables with coffee",
          "add": [
            {
              "id": "seat",
              "code": "CT.FINISH",
              "title": "Seating area, coffee station and customer toilet",
              "phase": "build",
              "after": [
                "per",
                "brd"
              ],
              "scope": "Fitting out a small seating area with tables, a coffee station and a customer toilet, as councils usually ask of places where people eat in.",
              "criteria": [
                "Tables and chairs fitted to the layout drawing",
                "Coffee station plumbed and working",
                "Customer toilet with hand-wash basin finished"
              ],
              "price": 4500
            }
          ]
        }
      ]
    },
    {
      "id": "team",
      "ask": "Who will bake and serve?",
      "why": "Hiring and training bakers and counter staff is a job; a team you already have is not.",
      "multi": false,
      "options": [
        {
          "value": "hire",
          "label": "Bakers and counter staff I still need to hire"
        },
        {
          "value": "have",
          "label": "Me and people I already have",
          "drop": [
            "staff"
          ]
        }
      ]
    }
  ],
  "starter-fitness-studio": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything you already have comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A name, logo and brand",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "premises",
          "label": "The premises, lease signed",
          "drop": [
            "site"
          ]
        },
        {
          "value": "booking",
          "label": "A booking and membership site or app",
          "drop": [
            "app",
            "pol"
          ]
        }
      ]
    },
    {
      "id": "funding",
      "ask": "How will you pay for setting up?",
      "why": "Raising money from investors or a lender is a job of its own.",
      "multi": false,
      "options": [
        {
          "value": "raise",
          "label": "Investors or a loan for some of it"
        },
        {
          "value": "own",
          "label": "All my own money",
          "drop": [
            "cap"
          ]
        }
      ]
    },
    {
      "id": "unit",
      "ask": "What state is the unit in?",
      "why": "A unit that was already a gym or studio needs little building work.",
      "multi": false,
      "options": [
        {
          "value": "shell",
          "label": "An empty unit that needs a full fit-out"
        },
        {
          "value": "former",
          "label": "A former gym or studio, floors and showers in place",
          "drop": [
            "per",
            "fit"
          ]
        }
      ]
    },
    {
      "id": "training",
      "ask": "What kind of training will you run?",
      "why": "Mat classes need almost no machines; a gym floor needs equipment bought and fitted.",
      "multi": false,
      "options": [
        {
          "value": "gym",
          "label": "Classes and a gym floor with equipment"
        },
        {
          "value": "mat",
          "label": "Mat classes only, like yoga or pilates",
          "drop": [
            "kit",
            "sup"
          ]
        }
      ]
    },
    {
      "id": "music",
      "ask": "Will you play music in classes?",
      "why": "Playing music in public needs a licence; quiet classes do not.",
      "multi": false,
      "options": [
        {
          "value": "yes",
          "label": "Yes, music in classes"
        },
        {
          "value": "no",
          "label": "No music",
          "drop": [
            "music"
          ]
        }
      ]
    },
    {
      "id": "coaches",
      "ask": "Who will coach the classes?",
      "why": "Hiring qualified coaches is a job; coaching yourself is not.",
      "multi": false,
      "options": [
        {
          "value": "hire",
          "label": "Coaches I still need to hire"
        },
        {
          "value": "self",
          "label": "Me, or coaches I already have",
          "drop": [
            "coach"
          ]
        }
      ]
    }
  ],
  "starter-airbnb-renovation": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything you already have comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "rules",
          "label": "Checked the council, lease and mortgage allow it",
          "drop": [
            "law"
          ]
        },
        {
          "value": "survey",
          "label": "A building survey and drawings",
          "drop": [
            "survey"
          ]
        },
        {
          "value": "cleaner",
          "label": "A cleaner and key handover arranged",
          "drop": [
            "ops"
          ]
        }
      ]
    },
    {
      "id": "funding",
      "ask": "How will you pay for the renovation?",
      "why": "Raising money from investors or a lender is a job of its own.",
      "multi": false,
      "options": [
        {
          "value": "raise",
          "label": "Investors or a loan for some of it"
        },
        {
          "value": "own",
          "label": "All my own money",
          "drop": [
            "cap"
          ]
        }
      ]
    },
    {
      "id": "works",
      "ask": "How much work does the property need?",
      "why": "Repairs, plumbing and rewiring are separate trades; a light refresh skips them.",
      "multi": false,
      "options": [
        {
          "value": "full",
          "label": "Full refurbishment: repairs, plumbing, electrics"
        },
        {
          "value": "cosmetic",
          "label": "A light refresh: paint, floors and furniture",
          "drop": [
            "ground",
            "plu",
            "ele"
          ]
        }
      ]
    },
    {
      "id": "furnish",
      "ask": "Who will design and furnish the rooms?",
      "why": "A stager does the design, buying and setting up as one job.",
      "multi": false,
      "options": [
        {
          "value": "self",
          "label": "I buy the furniture to a design plan"
        },
        {
          "value": "stager",
          "label": "A stager designs and furnishes it for me",
          "drop": [
            "design",
            "sup",
            "furn"
          ],
          "add": [
            {
              "id": "stage",
              "code": "GEN.JOB",
              "title": "Design and furnishing package by a stager",
              "phase": "build",
              "after": [
                "survey",
                "res"
              ],
              "scope": "A home stager designs each room for photos and wear, then buys, delivers and sets up the furniture, linen and kitchenware.",
              "criteria": [
                "A room-by-room design agreed before buying",
                "Every room furnished with linen and kitchenware in place",
                "Receipts and care notes handed over"
              ],
              "price": 6000
            }
          ]
        }
      ]
    },
    {
      "id": "manage",
      "ask": "Who will run the stays once it is open?",
      "why": "A management company usually handles the listing, prices and cleaning for you.",
      "multi": false,
      "options": [
        {
          "value": "self",
          "label": "I run it myself with a cleaner"
        },
        {
          "value": "agent",
          "label": "A management company runs it for me",
          "drop": [
            "ops",
            "list"
          ]
        }
      ]
    },
    {
      "id": "direct",
      "ask": "Will guests only book through sites like Airbnb?",
      "why": "Taking bookings directly needs your own booking site.",
      "multi": false,
      "options": [
        {
          "value": "platforms",
          "label": "Yes, through Airbnb and similar sites"
        },
        {
          "value": "direct",
          "label": "No, also directly through my own site",
          "add": [
            {
              "id": "book",
              "code": "GEN.JOB",
              "title": "Direct booking website",
              "phase": "ship",
              "after": [
                "photo",
                "list"
              ],
              "scope": "A site with the photos, a calendar kept in step with the listing sites and card payments, with its privacy policy and terms. Hosting and the domain are part of the job.",
              "criteria": [
                "Calendar matches the listing sites with no double bookings",
                "A test booking paid by card end to end",
                "Privacy policy and booking terms published"
              ],
              "price": 1500
            }
          ]
        }
      ]
    }
  ],
  "starter-event": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything you already have comes off the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "An event name, logo and brand",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "venue",
          "label": "A venue booked",
          "drop": [
            "venue"
          ]
        },
        {
          "value": "programme",
          "label": "The programme and speakers confirmed",
          "drop": [
            "prog"
          ]
        }
      ]
    },
    {
      "id": "format",
      "ask": "Where will the event happen?",
      "why": "An online event needs no venue, licences, safety plan or catering, but needs streaming.",
      "multi": false,
      "options": [
        {
          "value": "in-person",
          "label": "At a venue, in person"
        },
        {
          "value": "hybrid",
          "label": "At a venue, and streamed online",
          "add": [
            {
              "id": "stream",
              "code": "GEN.JOB",
              "title": "Live streaming and recording of the sessions",
              "phase": "build",
              "after": [
                "av",
                "prog"
              ],
              "scope": "Cameras, a streaming platform and a crew so people at home can watch each session live, with recordings afterwards.",
              "criteria": [
                "Test stream run at the venue before the day",
                "Every session streamed and recorded",
                "Recordings delivered within a week"
              ],
              "price": 2500
            }
          ]
        },
        {
          "value": "online",
          "label": "Online only",
          "drop": [
            "venue",
            "licence",
            "safe",
            "food",
            "av",
            "sign",
            "ins"
          ],
          "add": [
            {
              "id": "online",
              "code": "GEN.JOB",
              "title": "Online event platform and streaming set-up",
              "phase": "build",
              "after": [
                "prog"
              ],
              "scope": "Choosing and setting up the platform attendees join, with rehearsals for each speaker and a producer running it on the day.",
              "criteria": [
                "Platform set up with the programme and ticket holders' access",
                "Rehearsal held with every speaker",
                "Event run and recorded without a lost session"
              ],
              "price": 1500
            }
          ]
        }
      ]
    },
    {
      "id": "costs",
      "ask": "How will the event be paid for?",
      "why": "Sponsors need a pack and someone selling to them; your own money needs no raising.",
      "multi": false,
      "options": [
        {
          "value": "raise",
          "label": "Ticket sales, with investors or a loan upfront"
        },
        {
          "value": "sponsors",
          "label": "Ticket sales and sponsors",
          "add": [
            {
              "id": "spons",
              "code": "GEN.JOB",
              "title": "Sponsorship pack and sponsor sales",
              "phase": "build",
              "after": [
                "brd",
                "prog"
              ],
              "scope": "A sponsorship pack with packages and what each sponsor gets, and approaching companies to sign them up.",
              "criteria": [
                "Pack with at least three priced packages written",
                "At least twenty companies approached",
                "Signed agreements for each sponsor won"
              ],
              "price": 1200
            }
          ]
        },
        {
          "value": "own",
          "label": "My own money or my company's budget",
          "drop": [
            "cap"
          ]
        }
      ]
    },
    {
      "id": "catering",
      "ask": "Will you provide food and drink?",
      "why": "Catering is booked as its own job.",
      "multi": false,
      "options": [
        {
          "value": "yes",
          "label": "Yes, food and drink for everyone"
        },
        {
          "value": "no",
          "label": "No, or the venue sells its own",
          "drop": [
            "food"
          ]
        }
      ]
    },
    {
      "id": "crew",
      "ask": "Who will staff the event on the day?",
      "why": "Finding and briefing stewards and volunteers is a job unless the venue supplies them.",
      "multi": false,
      "options": [
        {
          "value": "recruit",
          "label": "Stewards and volunteers I still need to find"
        },
        {
          "value": "venue",
          "label": "The venue or my own team covers it",
          "drop": [
            "staff"
          ]
        }
      ]
    }
  ],
  "starter-clothing-brand": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything you tick is taken out of the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A name, logo and brand look",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "designs",
          "label": "Designs and tech packs ready for a factory",
          "drop": [
            "des"
          ]
        },
        {
          "value": "shop",
          "label": "An online shop already built",
          "drop": [
            "shop"
          ]
        }
      ]
    },
    {
      "id": "make",
      "ask": "How will your clothes be made?",
      "why": "Print-on-demand needs no factory, samples or production run.",
      "multi": false,
      "options": [
        {
          "value": "factory",
          "label": "A factory makes my own designs"
        },
        {
          "value": "pod",
          "label": "Print-on-demand on ready-made blank garments",
          "drop": [
            "sup",
            "samp",
            "prod",
            "pay",
            "cap"
          ],
          "add": [
            {
              "id": "pod",
              "code": "GEN.JOB",
              "title": "Print-on-demand partner and artwork files set up",
              "phase": "build",
              "after": [
                "des"
              ],
              "scope": "Choosing a print-on-demand partner, preparing print-ready artwork and linking it to the shop so orders print and post themselves.",
              "criteria": [
                "Partner chosen with price per item agreed",
                "Print-ready files approved for every design",
                "A sample of each item ordered and checked"
              ],
              "price": 350
            }
          ]
        },
        {
          "value": "myself",
          "label": "I make them myself, without a factory",
          "drop": [
            "des"
          ]
        }
      ]
    },
    {
      "id": "sell",
      "ask": "Where will you sell?",
      "why": "A marketplace takes the place of your own shop, checkout and its policies.",
      "multi": false,
      "options": [
        {
          "value": "own-site",
          "label": "On my own website"
        },
        {
          "value": "marketplace",
          "label": "Only on a marketplace like Etsy, Amazon or Depop",
          "drop": [
            "shop",
            "pol",
            "test"
          ],
          "add": [
            {
              "id": "mkp",
              "code": "GEN.JOB",
              "title": "Marketplace shop set up with listings",
              "phase": "build",
              "after": [
                "brd",
                "photo"
              ],
              "scope": "Opening the seller account on the chosen marketplace and listing every product with photos, sizes and prices.",
              "criteria": [
                "Seller account approved and linked to the bank account",
                "Every product listed with photos, price and stock",
                "One test order placed and refunded"
              ],
              "price": 300
            }
          ]
        },
        {
          "value": "both",
          "label": "On my own website and a marketplace",
          "add": [
            {
              "id": "mkp",
              "code": "GEN.JOB",
              "title": "Marketplace shop set up with listings",
              "phase": "build",
              "after": [
                "brd",
                "photo"
              ],
              "scope": "Opening the seller account on the chosen marketplace and listing every product with photos, sizes and prices.",
              "criteria": [
                "Seller account approved and linked to the bank account",
                "Every product listed with photos, price and stock",
                "One test order placed and refunded"
              ],
              "price": 300
            }
          ]
        }
      ]
    },
    {
      "id": "post",
      "ask": "Who will pack and post orders?",
      "why": "A warehouse needs setting up; packing yourself needs nothing extra.",
      "multi": false,
      "options": [
        {
          "value": "me",
          "label": "I'll pack and post them myself"
        },
        {
          "value": "warehouse",
          "label": "A fulfilment warehouse will do it",
          "add": [
            {
              "id": "ful",
              "code": "GEN.JOB",
              "title": "Fulfilment warehouse chosen and set up",
              "phase": "build",
              "after": [
                "prod",
                "shop"
              ],
              "scope": "Choosing a warehouse that stores the stock and packs and posts each order, and linking it to the shop.",
              "criteria": [
                "Warehouse contract signed with prices per order",
                "Shop orders reach the warehouse on their own",
                "First stock received and counted"
              ],
              "price": 400
            }
          ]
        }
      ]
    },
    {
      "id": "launch",
      "ask": "How do you want to open?",
      "why": "A quiet start skips the opening campaign.",
      "multi": false,
      "options": [
        {
          "value": "campaign",
          "label": "With an opening promotion campaign"
        },
        {
          "value": "quiet",
          "label": "A quiet start, word of mouth first",
          "drop": [
            "camp"
          ]
        },
        {
          "value": "influencers",
          "label": "A campaign plus free pieces sent to influencers",
          "add": [
            {
              "id": "seed",
              "code": "GRO.DIST",
              "title": "Influencer gifting and seeding",
              "phase": "ship",
              "after": [
                "prod",
                "mkt"
              ],
              "scope": "Finding creators who suit the brand, sending them pieces and tracking what they post.",
              "criteria": [
                "List of at least 20 suitable creators agreed",
                "Pieces sent to each with a short note",
                "Posts and sales from each creator recorded"
              ],
              "price": 1200
            }
          ]
        }
      ]
    },
    {
      "id": "funding",
      "ask": "Will you need to raise money for the first production run?",
      "why": "If you are paying yourself, there is no fundraising job.",
      "multi": false,
      "options": [
        {
          "value": "raise",
          "label": "Yes, I'll raise or borrow some of it"
        },
        {
          "value": "self",
          "label": "No, I'm paying for it myself",
          "drop": [
            "cap"
          ]
        }
      ]
    }
  ],
  "starter-shoe-brand": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything you tick is taken out of the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A name, logo and brand look",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "designs",
          "label": "Shoe designs and factory drawings ready",
          "drop": [
            "des"
          ]
        },
        {
          "value": "shop",
          "label": "An online shop already built",
          "drop": [
            "shop"
          ]
        }
      ]
    },
    {
      "id": "make",
      "ask": "How will your shoes be made?",
      "why": "Using a factory's own style or print-on-demand skips design or production steps.",
      "multi": false,
      "options": [
        {
          "value": "own-design",
          "label": "A factory makes my own designs"
        },
        {
          "value": "factory-style",
          "label": "A factory's existing style with my brand on it",
          "drop": [
            "des"
          ]
        },
        {
          "value": "pod",
          "label": "Print-on-demand on ready-made shoes",
          "drop": [
            "sup",
            "samp",
            "prod",
            "pay",
            "cap"
          ]
        }
      ]
    },
    {
      "id": "sell",
      "ask": "Where will you sell?",
      "why": "A marketplace takes the place of your own shop, checkout and its policies.",
      "multi": false,
      "options": [
        {
          "value": "own-site",
          "label": "On my own website"
        },
        {
          "value": "marketplace",
          "label": "Only on a marketplace like Etsy, Amazon or Depop",
          "drop": [
            "shop",
            "pol",
            "test"
          ],
          "add": [
            {
              "id": "mkp",
              "code": "GEN.JOB",
              "title": "Marketplace shop set up with listings",
              "phase": "build",
              "after": [
                "brd",
                "photo"
              ],
              "scope": "Opening the seller account on the chosen marketplace and listing every product with photos, sizes and prices.",
              "criteria": [
                "Seller account approved and linked to the bank account",
                "Every product listed with photos, price and stock",
                "One test order placed and refunded"
              ],
              "price": 300
            }
          ]
        },
        {
          "value": "both",
          "label": "On my own website and a marketplace",
          "add": [
            {
              "id": "mkp",
              "code": "GEN.JOB",
              "title": "Marketplace shop set up with listings",
              "phase": "build",
              "after": [
                "brd",
                "photo"
              ],
              "scope": "Opening the seller account on the chosen marketplace and listing every product with photos, sizes and prices.",
              "criteria": [
                "Seller account approved and linked to the bank account",
                "Every product listed with photos, price and stock",
                "One test order placed and refunded"
              ],
              "price": 300
            }
          ]
        }
      ]
    },
    {
      "id": "launch",
      "ask": "How do you want to open?",
      "why": "Pre-orders can pay for the first run before it is made.",
      "multi": false,
      "options": [
        {
          "value": "campaign",
          "label": "With a promotion campaign once stock arrives"
        },
        {
          "value": "quiet",
          "label": "A quiet start, word of mouth first",
          "drop": [
            "camp"
          ]
        },
        {
          "value": "preorder",
          "label": "Pre-orders or crowdfunding before the first run",
          "add": [
            {
              "id": "pre",
              "code": "GRO.DIST",
              "title": "Pre-order or crowdfunding campaign",
              "phase": "build",
              "after": [
                "photo",
                "copy"
              ],
              "scope": "A pre-order page or crowdfunding campaign with the prototype photos, a target and delivery dates, run until it closes.",
              "criteria": [
                "Campaign page live with target, rewards and delivery date",
                "Updates sent to backers each week",
                "Pledges or pre-orders counted against the target"
              ],
              "price": 1500
            }
          ]
        }
      ]
    },
    {
      "id": "funding",
      "ask": "Will you need to raise money for the first production run?",
      "why": "If you are paying yourself, there is no fundraising job.",
      "multi": false,
      "options": [
        {
          "value": "raise",
          "label": "Yes, I'll raise or borrow some of it"
        },
        {
          "value": "self",
          "label": "No, I'm paying for it myself",
          "drop": [
            "cap"
          ]
        }
      ]
    }
  ],
  "starter-online-shop": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything you tick is taken out of the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A name, logo and brand look",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "shop",
          "label": "An online shop already built",
          "drop": [
            "shop"
          ]
        },
        {
          "value": "supplier",
          "label": "A supplier for my products lined up",
          "drop": [
            "sup"
          ]
        }
      ]
    },
    {
      "id": "stock",
      "ask": "Will you keep your own stock?",
      "why": "Dropshipping means the supplier posts orders, so no stock to buy or store.",
      "multi": false,
      "options": [
        {
          "value": "own-stock",
          "label": "Yes, I'll buy stock and pack it myself"
        },
        {
          "value": "dropship",
          "label": "No, the supplier posts each order (dropshipping)",
          "drop": [
            "stock",
            "cap"
          ],
          "add": [
            {
              "id": "link",
              "code": "GEN.JOB",
              "title": "Supplier orders linked to the shop",
              "phase": "build",
              "after": [
                "shop",
                "sup"
              ],
              "scope": "Linking the shop to the supplier so each order is sent to them with the customer's address and the tracking comes back.",
              "criteria": [
                "Orders reach the supplier without copying them by hand",
                "Tracking numbers show in the customer's order email",
                "Out-of-stock items hide from the shop"
              ],
              "price": 350
            }
          ]
        },
        {
          "value": "warehouse",
          "label": "I'll buy stock, a warehouse packs and posts it",
          "drop": [
            "ship"
          ],
          "add": [
            {
              "id": "ful",
              "code": "GEN.JOB",
              "title": "Fulfilment warehouse chosen and set up",
              "phase": "build",
              "after": [
                "stock",
                "shop"
              ],
              "scope": "Choosing a warehouse that stores the stock and packs and posts each order, and linking it to the shop.",
              "criteria": [
                "Warehouse contract signed with prices per order",
                "Shop orders reach the warehouse on their own",
                "First stock received and counted"
              ],
              "price": 400
            }
          ]
        }
      ]
    },
    {
      "id": "sell",
      "ask": "Where will you sell?",
      "why": "A marketplace takes the place of your own shop and its policies.",
      "multi": false,
      "options": [
        {
          "value": "own-site",
          "label": "On my own website"
        },
        {
          "value": "marketplace",
          "label": "Only on a marketplace like Amazon, Etsy or eBay",
          "drop": [
            "shop",
            "pol",
            "test"
          ],
          "add": [
            {
              "id": "mkp",
              "code": "GEN.JOB",
              "title": "Marketplace shop set up with listings",
              "phase": "build",
              "after": [
                "brd",
                "sup"
              ],
              "scope": "Opening the seller account on the chosen marketplace and listing every product with photos, sizes and prices.",
              "criteria": [
                "Seller account approved and linked to the bank account",
                "Every product listed with photos, price and stock",
                "One test order placed and refunded"
              ],
              "price": 300
            }
          ]
        },
        {
          "value": "both",
          "label": "On my own website and a marketplace",
          "add": [
            {
              "id": "mkp",
              "code": "GEN.JOB",
              "title": "Marketplace shop set up with listings",
              "phase": "build",
              "after": [
                "brd",
                "sup"
              ],
              "scope": "Opening the seller account on the chosen marketplace and listing every product with photos, sizes and prices.",
              "criteria": [
                "Seller account approved and linked to the bank account",
                "Every product listed with photos, price and stock",
                "One test order placed and refunded"
              ],
              "price": 300
            }
          ]
        }
      ]
    },
    {
      "id": "photos",
      "ask": "Who will photograph the products?",
      "why": "Using the supplier's photos skips the photo shoot.",
      "multi": false,
      "options": [
        {
          "value": "shoot",
          "label": "A photographer shoots and lists them"
        },
        {
          "value": "supplier",
          "label": "I'll use the supplier's photos and list them myself",
          "drop": [
            "photo"
          ]
        }
      ]
    },
    {
      "id": "launch",
      "ask": "How do you want to open?",
      "why": "A quiet start skips the opening campaign.",
      "multi": false,
      "options": [
        {
          "value": "campaign",
          "label": "With a promotion campaign"
        },
        {
          "value": "quiet",
          "label": "A quiet start, word of mouth first",
          "drop": [
            "camp"
          ]
        }
      ]
    },
    {
      "id": "funding",
      "ask": "Will you need to raise money for the first stock?",
      "why": "If you are paying yourself, there is no fundraising job.",
      "multi": false,
      "options": [
        {
          "value": "raise",
          "label": "Yes, I'll raise or borrow some of it"
        },
        {
          "value": "self",
          "label": "No, I'm paying for it myself",
          "drop": [
            "cap"
          ]
        }
      ]
    }
  ],
  "starter-podcast-channel": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything you tick is taken out of the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A show name, logo and look",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "kit",
          "label": "Microphones and a quiet place to record",
          "drop": [
            "kit"
          ]
        },
        {
          "value": "art",
          "label": "Cover art and a channel banner",
          "drop": [
            "art"
          ]
        }
      ]
    },
    {
      "id": "format",
      "ask": "Will the show be audio, video or both?",
      "why": "Filming adds camera and lighting; audio only drops the social clips.",
      "multi": false,
      "options": [
        {
          "value": "audio-clips",
          "label": "Audio, with short clips for social media"
        },
        {
          "value": "video",
          "label": "Full video on YouTube as well",
          "add": [
            {
              "id": "cam",
              "code": "GEN.JOB",
              "title": "Cameras, lighting and filming set-up",
              "phase": "build",
              "after": [
                "kit"
              ],
              "scope": "Choosing and setting up cameras, lights and a backdrop so every episode can be filmed the same way.",
              "criteria": [
                "Cameras and lights bought or hired and tested",
                "A test episode filmed and checked for sound and picture",
                "A simple guide to setting up each time"
              ],
              "price": 1200
            }
          ]
        },
        {
          "value": "audio-only",
          "label": "Audio only, no social clips",
          "drop": [
            "clip"
          ]
        }
      ]
    },
    {
      "id": "editing",
      "ask": "Who will edit the episodes?",
      "why": "Editing yourself removes the editor hire.",
      "multi": false,
      "options": [
        {
          "value": "editor",
          "label": "An editor, so I can focus on the show"
        },
        {
          "value": "me",
          "label": "I'll edit them myself",
          "drop": [
            "edit"
          ]
        }
      ]
    },
    {
      "id": "money",
      "ask": "How will the show make money?",
      "why": "Sponsors need a sponsor pack; paid members need a members set-up.",
      "multi": false,
      "options": [
        {
          "value": "sponsors",
          "label": "Sponsors and adverts"
        },
        {
          "value": "members",
          "label": "Paid members who get extra episodes",
          "add": [
            {
              "id": "mem",
              "code": "GEN.JOB",
              "title": "Paid membership set up for listeners",
              "phase": "build",
              "after": [
                "rss",
                "company"
              ],
              "scope": "Setting up paid membership with extra episodes, price tiers and card payments on a members platform.",
              "criteria": [
                "Membership page live with at least two tiers",
                "A private feed or members-only videos working",
                "Payments reaching the business bank account"
              ],
              "price": 350
            }
          ]
        },
        {
          "value": "later",
          "label": "Not yet, growing the audience first",
          "drop": [
            "spon"
          ]
        }
      ]
    },
    {
      "id": "music",
      "ask": "Do you want your own theme music?",
      "why": "Ready-licensed music skips the custom theme.",
      "multi": false,
      "options": [
        {
          "value": "custom",
          "label": "Yes, a theme and sounds made for the show"
        },
        {
          "value": "stock",
          "label": "No, licensed ready-made music is fine",
          "drop": [
            "music"
          ]
        }
      ]
    },
    {
      "id": "site",
      "ask": "Do you want a show website?",
      "why": "Without a site, the platform pages are the show's home.",
      "multi": false,
      "options": [
        {
          "value": "yes",
          "label": "Yes, a website with episode pages"
        },
        {
          "value": "no",
          "label": "No, the podcast and video platforms are enough",
          "drop": [
            "site",
            "pol"
          ]
        }
      ]
    }
  ],
  "starter-newsletter-media": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything you tick is taken out of the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A publication name, logo and look",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "site",
          "label": "A website for the publication",
          "drop": [
            "site"
          ]
        },
        {
          "value": "list",
          "label": "An email tool and a list of readers",
          "drop": [
            "tool"
          ]
        }
      ]
    },
    {
      "id": "platform",
      "ask": "Where will the newsletter live?",
      "why": "A ready platform like Substack or Beehiiv includes the site, sending and payments.",
      "multi": false,
      "options": [
        {
          "value": "own",
          "label": "On its own website"
        },
        {
          "value": "platform",
          "label": "On a ready platform like Substack or Beehiiv",
          "drop": [
            "site",
            "tool",
            "pay"
          ]
        }
      ]
    },
    {
      "id": "pricing",
      "ask": "Will readers pay?",
      "why": "Free only drops the paid membership; paid only drops sponsors.",
      "multi": false,
      "options": [
        {
          "value": "both",
          "label": "Free and paid issues, plus sponsors"
        },
        {
          "value": "free",
          "label": "Free only, paid for by sponsors",
          "drop": [
            "pay"
          ]
        },
        {
          "value": "paid",
          "label": "Paid only, no sponsors",
          "drop": [
            "spon"
          ]
        }
      ]
    },
    {
      "id": "writers",
      "ask": "Who will write it?",
      "why": "Writing it all yourself removes lining up writers and an editor.",
      "multi": false,
      "options": [
        {
          "value": "team",
          "label": "Me, with other writers and an editor"
        },
        {
          "value": "me",
          "label": "Just me",
          "drop": [
            "edit"
          ]
        }
      ]
    },
    {
      "id": "launch",
      "ask": "How will you find the first readers?",
      "why": "Growing slowly skips the first readers campaign.",
      "multi": false,
      "options": [
        {
          "value": "campaign",
          "label": "A campaign to reach the first thousand"
        },
        {
          "value": "slow",
          "label": "Slowly, by sharing it myself",
          "drop": [
            "grow"
          ]
        }
      ]
    }
  ],
  "starter-local-agency": [
    {
      "id": "have",
      "ask": "What do you already have?",
      "why": "Anything you tick is taken out of the plan.",
      "multi": true,
      "options": [
        {
          "value": "none",
          "label": "Nothing yet, start from zero"
        },
        {
          "value": "company",
          "label": "A registered company",
          "drop": [
            "company"
          ]
        },
        {
          "value": "accountant",
          "label": "An accountant and books set up",
          "drop": [
            "acc"
          ]
        },
        {
          "value": "brand",
          "label": "A business name, logo and look",
          "drop": [
            "brd"
          ]
        },
        {
          "value": "site",
          "label": "A website",
          "drop": [
            "site"
          ]
        },
        {
          "value": "kit",
          "label": "The tools, uniform and vehicle I need",
          "drop": [
            "van"
          ]
        }
      ]
    },
    {
      "id": "team",
      "ask": "Will you work alone or with help?",
      "why": "Working alone removes the first hire.",
      "multi": false,
      "options": [
        {
          "value": "hire",
          "label": "I'll take on a helper early on"
        },
        {
          "value": "alone",
          "label": "Just me for now",
          "drop": [
            "hire"
          ]
        }
      ]
    },
    {
      "id": "where",
      "ask": "Where will the work be done?",
      "why": "Customers who come to you need a place to come to.",
      "multi": false,
      "options": [
        {
          "value": "at-customer",
          "label": "At the customer's home or business"
        },
        {
          "value": "premises",
          "label": "At my own premises",
          "add": [
            {
              "id": "prem",
              "code": "GEN.JOB",
              "title": "Premises found and set up",
              "phase": "build",
              "after": [
                "offer",
                "company"
              ],
              "scope": "Finding a small unit or room to rent, agreeing the lease and setting it up to take customers.",
              "criteria": [
                "Lease or licence signed with costs known",
                "Space fitted with what the work needs",
                "Business rates and utilities in the business name"
              ],
              "price": 800
            }
          ]
        }
      ]
    },
    {
      "id": "booking",
      "ask": "How will customers book?",
      "why": "Booking by phone and message means no website yet.",
      "multi": false,
      "options": [
        {
          "value": "online",
          "label": "Online, through a website with booking"
        },
        {
          "value": "phone",
          "label": "By phone and message, no website yet",
          "drop": [
            "site"
          ]
        }
      ]
    },
    {
      "id": "rules",
      "ask": "Does the work need a certificate or check?",
      "why": "Some trades must be registered, and work with children needs a DBS check.",
      "multi": false,
      "options": [
        {
          "value": "none",
          "label": "No, nothing special"
        },
        {
          "value": "trade",
          "label": "Yes, a trade registration like Gas Safe or NICEIC",
          "add": [
            {
              "id": "cert",
              "code": "GEN.JOB",
              "title": "Trade certification and registration",
              "phase": "ground",
              "after": [
                "company"
              ],
              "scope": "Getting the qualification assessed and registering the business with the scheme the trade requires.",
              "criteria": [
                "Assessment passed and certificate held",
                "Business listed on the scheme's register",
                "Registration number shown on the site and quotes"
              ],
              "price": 450
            }
          ]
        },
        {
          "value": "dbs",
          "label": "Yes, work with children or vulnerable adults (DBS)",
          "add": [
            {
              "id": "dbs",
              "code": "GEN.JOB",
              "title": "DBS checks and safeguarding policy",
              "phase": "ground",
              "after": [
                "company"
              ],
              "scope": "Getting the right level of DBS check for everyone doing the work and writing a short safeguarding policy.",
              "criteria": [
                "DBS certificate held for each person",
                "A written safeguarding policy",
                "A record of who was checked and when"
              ],
              "price": 150
            }
          ]
        }
      ]
    },
    {
      "id": "launch",
      "ask": "How will you find the first customers?",
      "why": "Relying on word of mouth skips the marketing plan.",
      "multi": false,
      "options": [
        {
          "value": "plan",
          "label": "A marketing plan with local adverts"
        },
        {
          "value": "referrals",
          "label": "Word of mouth and reviews only",
          "drop": [
            "mkt"
          ]
        }
      ]
    }
  ]
};
