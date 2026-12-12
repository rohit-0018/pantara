# How Upwork lets outside AI agents hire people, and what it means for Pantara

For Kirill and Jamie, from the engineering team. Research asked for on the call of 7 December ("Team to research how Upwork enables
external AI agents to hire freelancers"). Written 12 December 2026.

## What Upwork did

On 10 August 2026 Upwork opened an **MCP server**. MCP is the standard way AI assistants plug into other services. A client or freelancer
connects their own Upwork account to an assistant such as Claude, ChatGPT or Cursor, and the assistant can then work on Upwork for them.

| | |
|---|---|
| What the agent can do for someone hiring | Find and rank freelancers, write and post a job, shortlist, summarise proposals and messages, prepare an offer |
| What a person still does | Upwork's FAQ: "In the current release, a person confirms every binding action." Every write is a draft the person approves. Offers, milestone payments and accepting a contract finish on upwork.com, not inside the agent |
| How the agent gets in | The person signs in to Upwork and allows access (OAuth). The agent acts as that person's own account; access can be withdrawn at any time. Connecting grants every permission at once; there is no picking which ones |
| Cost | No extra charge, for every client and freelancer |
| Why they built it | Upwork said agents were already trying to log in to Upwork for their users to find people to hire |

Upwork also has its own in-house agent, **Uma**. It searches freelancers, shortlists them and invites the best to apply to a job, but the
client makes the choice and the hire.

Upwork has had a developer API (GraphQL) for longer. Using it needs a company account with a checked identity and an approved key. The MCP
server is the easy way in for ordinary users; the API is for companies that build their own tools.

## What this means for Pantara

1. **The safety model is the one Pantara already uses.** Inside the Studio, Pantara AI can draft freely. Anything other companies
   will see, such as posting a job, sending a message or accepting, becomes a card the member confirms. Anything with money restates the amount and
   who gets it before it is confirmed. Some things it can never do, such as signing in, paying for a plan or writing a project's
   instructions. Upwork landed on the same rule: drafts are free, binding steps need a person.
2. **What Pantara does not have is a door for outside agents.** Today only Pantara AI, inside Pantara, can act on a member's behalf. A
   member using Claude or ChatGPT elsewhere cannot ask it to "post this job on Pantara" or "find me a company that has delivered a website
   like this".
3. **Pantara could open one cheaply**, because the hard part exists. Every action Pantara AI can take is already a described tool with a
   risk level (`agent/catalogue.ts`, `agent/tiers.ts`). A Pantara MCP server would offer the same tools to outside assistants, under the
   same rules:
   - reading is open: the market, company records and scores, the member's own jobs and projects;
   - a draft is saved for the member: a job not yet posted, a plan, a message;
   - anything binding (posting, accepting, confirming delivery, paying, holding money) waits for the member to press confirm in Pantara.
     That is the same line Upwork drew.
4. **Where Pantara can go further than Upwork.** Upwork's records are reviews. Pantara's are confirmed work and a score, which an agent can read as
   facts ("delivered 12 websites, all confirmed by the buyer"). That makes Pantara a better source for an agent choosing who to hire, and
   a reason for agents to come to Pantara.

## Our suggestion

| Step | What | Size |
|---|---|---|
| 1 | A read-only Pantara MCP server: search the market and company records, read the member's own jobs and projects | Small: the queries exist |
| 2 | Drafts from outside agents: a job or a plan saved unposted, a message saved unsent, each marked "drafted by your assistant" | Medium |
| 3 | Confirmation in Pantara for every binding step, with a list of connected assistants that can be cut off | Medium |
| 4 | Later, and only if you want it: limits a member sets ahead ("my assistant may post jobs up to £500 without asking") | Waits on the standing orders and approval limits in design/46 |

## What we need from you

1. Do you want Pantara to open to outside assistants (Claude, ChatGPT and others) at all, and if so, before or after the connectors
   (WhatsApp, Telegram and the rest)?
2. Which assistants matter first: Claude and ChatGPT for people, or Cursor and coding tools for builders?
3. May an outside agent ever take a binding step without a person pressing confirm? Upwork's answer today is no; ours would be the same
   unless you decide otherwise.

## Sources

- Upwork's MCP page and FAQ, as quoted in search results and the articles below: https://www.upwork.com/ai/mcp
- Upwork's press release, 10 August 2026: https://www.globenewswire.com/news-release/2026/08/10/3342153/0/en/upwork-talent-is-now-everywhere-ai-works.html
- GBTI Network, a detailed reading of the release and FAQ: https://gbti.network/articles/upwork-mcp-server-agents-hiring-humans/
- Upwork on Uma, its hiring agent: https://www.upwork.com/blog/uma-recruiter-how-we-built-an-agentic-solution-to-talent-matching-and-hiring
- Upwork's developer API: https://www.upwork.com/developer/documentation/graphql

Upwork's own pages refused our automated reading, so the details come from search results quoting them and from GBTI's article. They agree
with each other, but they should be checked on upwork.com before anything is built against them.
