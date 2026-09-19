# Pantara: Functionality Specification

---

# Section 1: The Core Business


## The Market

The Market is where anyone states what they want and anyone states what they will supply. A request and an offer are one kind of listing, compared field against field. An ask can be work, an introduction, capital, advice or access, and payment can be cash, equity, tokens, revenue share or a mixture.

A member takes work confirmed by someone other than themselves, building a track record they can show off the platform. Pantara sees what each category pays and how fast it fills, and shows both before anything is posted. Taken jobs appear in My Work, and what is owed in Money.

1. **Brick primitive.** Defines one piece of work as a single record carrying a code, a price, a state, an owner, a venture, a deadline and a named counterparty. The same object expresses both a need and an offer.

2. **Brick taxonomy and registry.** Maintains a central vocabulary of category codes and work types with the attributes each type must carry, and admits new types through a governed route rather than at posting time.

3. **Venture container.** Groups bricks under a named venture, holds their dependency order and completion states, and presents a wall showing progress against the whole.

4. **Multi asset consideration.** Holds payment as structured data covering cash, equity, tokens, convertibles, revenue share, introductions, shelf space and guarantees in any combination, each component typed separately and settled independently.

5. **Deliverable and acceptance criteria.** Records what completion means before the brick is claimed, so acceptance is tested against a condition fixed in advance. Milestone release and dispute resolution both read this field.

6. **Visibility scoping.** Sets the audience of each brick independently, from a closed room of named parties through to full publication. The object and the record are the same either way, so closed work accrues standing.

7. **Matching engine.** Matches bricks on consideration structure, standing, category, counterparty history and shared connections. Each user sets autonomy across manual browsing, assisted shortlisting and automatic execution.

8. **Trust ledger.** Builds standing from executed bricks accepted by the party that received them, carries completion, dispute and settlement history, and starts every account at zero.

9. **Mutual approval, and gated escalation.** Closes a job only when both parties tick it: the holder that the work was handed over as agreed, and the issuer that it works against what was agreed. Neither side may tick for the other and neither closes a job alone; there is no third party. Where they disagree, either may escalate to Pantara only if BOTH conditions hold — the escalating member is on Operator or above, and a Clerk contract was signed on that job. Without both there is no arbitration: there is a report, which is recorded and read by a person, can restrict or remove a member on a pattern, and will not move money.

10. **Portable record.** Exports verified history as a credential presentable outside the platform, with selective disclosure of individual entries rather than the whole record.

11. **Deferred verification.** Places identity and entity checks at first execution or first earning rather than at registration, and completes a check in about two minutes.

12. **Credential verification.** Confirms entity registration, licensure and prior engagement where a category requires it, and holds the result as a condition of access to that category.

12a. **The company account.** Opens a second kind of account for a startup or an established company, and the two are not one case with a label: a startup's argument is the records of the people in it, so its tree leads; an established firm's argument is what it has settled, so its wall leads and the tree sits behind it. Every person in the tree is a real Pantara profile and a node's second line is their confirmed deliveries — never a job title, because a title is a claim nobody checked.

12b. **A bar to view.** Lets an issuer set a track record a reader must clear before they may SEE a job at all. A barred job is drawn, locked, with the field, the money band and exactly how far short the reader falls; it is never silently removed, because the market prints a count at the top of itself and a count that quietly excludes rows teaches every member that what they see is everything there is.

12c. **Swipe, as a format.** Offers a second way to read whatever set of jobs you are already in — the filters and lenses are what the deck is dealt from. A format is how you read a list, not a different list; filing it as a tenth lens would mean you could not swipe through Marked down.

13. **Splitting and assembly.** Divides one brick between two parties with both names written to the record, and combines several bricks into one engagement with split consideration and a single acceptance path.

14. **Consent and participation terms.** Governs every act involving another party. A person sets who may introduce them, to whom, on what terms and for what compensation, and the same settings cover tagging into work, naming on a venture and listing as a reference.

15. **Capital bricks.** Treats investment as a brick type settled through the same object as work, with venture record inspection, counterparty history and proof of funds shown without exposing balances.

16. **Demand signal.** Publishes open counts, watch counts and fill velocity by category before a brick is posted.

17. **Price reference.** Shows comparables drawn from settled bricks in the same category before a brick is posted.

18. **Bounded launch.** Restricts opening brick types to categories where deliverables are objectively verifiable and demand already exists, with a staged expansion path to every other category. Crypto protocol construction is among the first, covering development, launch contracts and front end design.

19. **Non custodial escrow.** Locks consideration in contracts the platform cannot reach, bound to brick state, releasing on acceptance and returning on cancellation or expiry.

20. **Milestone acceptance.** Binds release to the criteria in item 5, with review windows, automatic release where the reviewer does not act within the window, partial acceptance against individual criteria and explicit rejection.

21. **Dispute resolution.** Accepts structured evidence tested against the criteria in item 5, routes it to a defined arbitrator and binds the outcome to escrow release.

22. **Cash rails.** Routes fiat through licensed third party processors, with the platform outside the flow of funds and holding no client money at any point.

23. **Token and equity settlement.** Settles tokens through non custodial contracts and equity through instrument generation with execution off platform, applying vesting, cliffs and milestone release to deferred consideration.

24. **Split settlement.** Distributes the consideration of one engagement across several parties, each with independent milestones and release conditions.

25. **Failure and cancellation.** Unwinds abandoned engagements, expires stale escrows, returns deferred consideration to the party that committed it and writes the outcome to the record of each party involved.

26. **Reporting export.** Produces per party records of settled consideration broken down by asset type.

27. **Block: a project of bricks.** Holds a set of bricks together as one bounded piece of work with an objective, an owner, a target date and a state that is the sum of its parts. A brick remains one individual task; a block is the thing an ask becomes when it is decomposed. A block is not a venture: a venture is who the work is for and it outlives everything, while a block closes.

28. **Interdependency between bricks.** Records, for each brick, the bricks that must close before it may be taken. A brick is READY when every brick it depends on has closed and WAITING when one has not, and both are computed from the edges rather than stored. Every edge is wired from the furthest-along brick towards the least, so a brick can never depend on something less finished than itself. The graph is drawable, and the longest path through it is the fastest the block can close.

29. **Solo bricks beside project bricks.** Carries both kinds of listing on one market. A brick may belong to no block at all, and looking at any job a member can see whether it stands alone, what it belongs to, what must finish before it, and what cannot start until it closes.

30. **Payment shape, not a single price.** Gives every component of a price an amount, a kind and a TIMING — on signing, on delivery, on confirmation, or on a schedule. A job paying half on signing and a job paying everything at the end are different jobs at the same price, and the surface states both figures without a paragraph. Held, released and outstanding are three different quantities on the same job, and the ledger carries all three.

31. **A block limit per plan.** Caps how many blocks a member may run at once by tier — one on the free plan, six on Operator, uncapped on House — and refuses at the point of action, naming the block currently using the slot. A brick stays free to post at every tier, because a block is a standing claim on other people's time and a brick is not.

---

# Section 2: The System

## Pantara Analyst

The Analyst is the conversation through which most of Pantara is used. Ask it anything about the platform and it answers from entries of work finished, checked and paid for, showing which ones it used. Instruct it, and it takes an objective of any kind, splits it into separate priced jobs, and posts them.

A member turns an intention into posted work without naming the parts, and gets results ranked on confirmed work rather than profile text. Pantara gets a plain statement of demand, including requests no existing job type fits. Nothing it drafts reaches the Market until the member authorises it.

1. **Decomposition.** It turns a stated objective into an ordered set of draft bricks carrying registry codes, opening prices, dependencies and sequence, revised through discussion until the member accepts them.

2. **Taxonomy binding.** It maps a request onto the type registry and writes a flagged gap row where no existing type fits the request.

3. **Pricing.** It sets each brick's opening price from settled comparables of the same type, adjusted for scope, jurisdiction, urgency and standing, and shows those comparables.

4. **Search on intent.** It finds members, companies, bricks, ventures and societies from a description of what is wanted, ranking on completion and approval rows rather than profile text.

5. **Match explanation.** It names the completed work, approvals and connections that placed each result at its rank, and identifies the rows they came from.

6. **Open generation.** It produces briefs, specifications, documents, tokenomics, artwork and other material on request, with relevant rows supplied as context. Such material is model output and is marked as such rather than as a claim from the record.

7. **Vertical detection.** It reads both sides of the record to find members and ventures whose work fits although neither has searched for the other, and notifies each subject to consent.

8. **Market reading.** It reports movements in demand, settled pricing and fill velocity by category, aggregating posting, settlement and fill time rows by type and period.

9. **Assessment.** It summarises a venture, a counterparty or a society from its bricks, approvals, membership and settlements, answering in four fixed parts: what is proven, what is open, who is attached, and what the record does not hold. The fourth part is never empty — where the record holds everything it says so in those words — because a summary that reports only what it found reads as completeness, and the gaps are what somebody about to commit money needs. Every figure is a read of the rows with their ids attached, and nothing in it is generated prose.

10. **Communications.** It works across the channels a member has linked, summarising and prioritising what arrives and drafting replies. It sends nothing without authorisation.

11. **Delegated action.** It carries out multi step work on instruction, including posting, filtering, claiming, tagging, splitting and preparing settlement, writing the rows a member's own actions write and recording the authorising instruction.

12. **Open interrogation.** It answers questions about the record without a fixed query set, and reports what is absent where the record holds no answer.

13. **Constraint enforcement.** It reads permission rows before every retrieval, so that consent settings, visibility rules, category access and the autonomy setting hold, and stays usable around private societies without disclosing their contents.

14. **Provenance.** It attributes every factual claim to the rows behind it, with identifiers that can be followed to the source row.

## The Clerk

The Clerk writes the contract for a piece of work two members have agreed on, and both sign it there. Nobody types the terms in. The document is filled from what the two sides already settled on Pantara: the work itself, what counts as finished, and the payment agreed, which need not be cash.

A member gets the terms fixed before work starts, so a later disagreement has something to point at. Pantara gets each term as a line it can test, so another member can confirm delivery and release the money held. The room sits in the Inbox, the work in My Work.

1. **The acceptance event.** Records an offer as a row and gives the issuer one terminal decision. Acceptance moves the brick into a hand, writes the money hold and starts the delivery clock in one transaction.

2. **The room.** Opens a two party room on acceptance holding the brick, its thread, the document and the Clerk. It sits in the Inbox and opens on the specification rather than the thread.

3. **Acceptance criteria.** Holds ordered lines on the brick stating what completion means, written by the issuer and then agreed or countered line by line in the room. Each line is a separate row.

4. **The two paths.** Offers two routes chosen at issuance, and neither is the default. The fast path pre answers the terms at posting; the agreed path opens the room, and a signature on one version does not bind the next.

5. **The form library.** Holds whole documents rather than loose clauses, each signed by a named solicitor with firm, date, jurisdiction, scope and review expiry. A form unreviewed or past its expiry is unreachable by assembly.

6. **Typed slots.** Restricts every variable to a fixed list of allowed values or to a byte for byte copy of a named database column. No free string reaches the operative terms.

7. **Assembly from the record.** Fills the document from the brick's own rows and puts the members' own wording into a schedule under a reviewed clause, so unreviewed language never sits among the operative terms.

8. **The checks.** Runs five checks in deterministic code outside the model: weekend and bank holiday deadlines, terms defined but unused or used but undefined, date arithmetic, orphaned cross references, and agreement between every figure and the record. The last is blocking.

9. **The differences panel.** Reports, across termination, payment, intellectual property, liability, change control and governing law, whether a right given to one party has a matching clause available to the other. It describes the library, not the deal, and computes no score.

10. **Explanation on demand.** States what a clause does, where it came from and what changed since the previous version, and writes that reasoning into the playbook as a rule.

11. **Tracked changes.** Turns a tag into a change on one clause carrying the current text, the proposed text and the originating rule, for the other party to accept or reject. It never rewrites text in place.

12. **Intake disqualifiers.** Asks the routing questions first. The refusing facts are personal data, subcontracting, a foreign party, a consumer counterparty, land and litigation. Scope is England and Wales, and German law is excluded.

13. **The refusal names its door.** Where the intake refuses, it posts the deal as a brick that a qualified solicitor can take.

14. **Signature and version binding.** Records a logged click carrying identity, timestamp and the hash of the exact version signed. The second signature is the acceptance itself, so no separate countersigning step exists.

15. **The disclaimer and the stop.** Shows fixed wording in the room, on page one, in the metadata and above the sign button: the members must read the contract before signing, it is machine generated, no solicitor has read the deal, Pantara is not a law firm, and where to report a fault. A switch silences the Clerk while leaving the thread, document and signatures usable.

16. **Provenance.** Maps every character of a rendered document to a signed form by hash, clause and offset, or to a slot with its source table and column, on every real render.

17. **What the record keeps.** Keeps the document, its hash and the signature record permanently, while the negotiation thread carries a stated retention period and a member deletion path. None of it writes standing, evidence grade or gate input.

## Trust and Safety

Trust and Safety is how a member reports somebody, blocks them, and is restricted or removed, and how a disagreement over whether work was delivered is settled. What is owed on a disputed job stays unpaid until the disagreement ends, and work that was finished and confirmed survives the removal of whoever did it.

A member gets a counterparty who can be held to the job, and keeps finished work when the other party is removed. Pantara gets confirmations worth reading, since nobody may confirm their own. Money holds a disputed payment until a person decides, and societies read the same removals.

1. **Reporting.** Writes a report row against a member, message, room, brick or approval, carrying the reporter, the subject, a reason from a fixed list and free text held separately from that reason, so that reports are countable by kind.

2. **Blocking.** Prevents two members from messaging, calling or approving each other's work once either blocks the other. A block does not dissolve an existing obligation, which moves to the dispute path instead.

3. **Approval independence.** Refuses an approval made by one party on the other's behalf, and flags reciprocal pairs who only ever close jobs with each other, since a closed job is worth nothing if the same two people can manufacture them.

4. **Restriction before removal.** Allows a member to be barred from taking new bricks while still completing the ones they hold, because removing somebody mid obligation transfers the loss to their counterparty.

5. **Removal.** Ends a member's ability to act, closes their open asks and returns their unstarted bricks to the market, while their completed and verified rows remain in place and marked, since deleting them would rewrite the records of everybody who dealt with them.

6. **The delivery dispute.** Opens when an issuer states that work was not delivered. The held settlement does not release, the acceptance criteria on the brick are the subject of the dispute, and the outcome is written as a row on the brick rather than as a message.

7. **Appeal.** Permits one appeal against a restriction, removal or dispute outcome, within a stated window, decided by a different reviewer.

8. **Undeletable administrative events.** Writes every admission, removal, restriction and dispute decision as an event that cannot be deleted or edited, in the platform and inside a society alike.

9. **Removal of content leaves a mark.** Replaces a removed message or post with a tombstone showing that removal occurred and by whom, because silent deletion inside a two party room cannot be told apart from tampering.

10. **Rate limits.** Caps posting, messaging, claiming and report filing per member per period, and records the cap that fired, so that abuse of a mechanism is visible as a row.

11. **What is never decided automatically.** Removal of a member and release of held money are decided by a person. Automated checks may restrict, flag and queue, and may not conclude either of those two.

---

# Section 3: The Places

## Onboarding

Onboarding runs from arriving to taking a first piece of work. It asks for a handle, whether the member is a person or an organisation, the fields they work in and the capital behind them. None of it is for display. Every answer is a field that decides what a member is shown and what they may join.

A member arrives in a Market filtered to what they declared, and in societies whose admission rules they meet. Their track record starts blank rather than low. Pantara gets the fields its filters and admission tests run on, and an explicit answer about who may see them and make contact.

1. **Handle and account.** Creates one handle per member, used as the key of every row the member later appears on. A handle is claimed once and cannot be transferred, since standing, approvals and settlements all point at it.

2. **Entity kind.** Records whether the member is a person or an organisation at the point of joining, because settlement, entity verification and the organisation object record a counterparty differently in each case.

3. **Declared domains.** Takes domains from the fixed taxonomy the Market filters on rather than from a text box, so that a declaration is comparable with a brick's own domain field.

4. **Capital band.** Records a declared band rather than a balance, and exposes only the band, since society admission and capital filters test against it.

5. **Identity and entity verification.** Required before a member can settle, not before they can browse, post or claim, and recorded as a state on the member row rather than as a document store.

6. **The first screen is populated.** Opens the Market filtered to the declared domains and society suggestions drawn from admission rules the member already satisfies, so that the first view holds real rows.

7. **Consent set explicitly.** Requires a visibility choice for the record, the business card and contactability during onboarding, with no permissive default, and writes those choices into the consent state other elements read.

8. **An empty record reads as empty.** Displays a member with no verified deliveries as having no record yet rather than as a low score, because an absent history and a poor history are different facts.

9. **The completing act.** Treats onboarding as finished when the member takes a brick or posts an ask, and records which of the two it was.

10. **Resumable state.** Persists each step, so that a member who leaves returns to the step they stopped at rather than to the beginning.

## The Wire

The Wire is a public feed in the shape people know from Twitter: members post under their own name, reply, quote, like and follow. It is free to use. A post can carry a job, a price or a deadline as data rather than text alone, and every name in the feed carries its owner's track record of confirmed work.

A member reaches an audience with work that somebody else has confirmed. Pantara sees demand at its earliest point, before any job is posted. The Market reads that demand, and a job cut out of a conversation here keeps a link back to the messages that produced it.

1. **Post primitive.** One row carries an author, a kind, a body, a deferred second half, a reference and a parent, so a statement, an ask, a reply and a quote are one object.

2. **The composer as an act picker.** Six acts are declared: to say, to ask, to cut a brick, to quote a brick, to offer to fill and to verify. Four are bound to an object and reachable wherever it appears.

3. **Pantara attachments.** A post carries a brick, a venture, a person, a price or a deadline as structured data alongside images and files. Only the brick attachment is passed data.

4. **Three lenses: Following, Trending, Global.** One feed is read three ways. Trending ranks by likes alone and never by likes combined with recency, so no rank contains time.

5. **The like as a row.** A like is persisted with a member, a name and a time, keyed on the pair of member and post, so one member counts once.

6. **The house voice.** Pantara posts as itself and wears its signature colour where it speaks and nowhere else. That colour is spent in society rooms only.

7. **A member speaks first, always.** The institution may never open the feed, sit adjacent to another house post, or take more than a third of what a visitor sees above the fold. The thresholds are measured above the fold.

8. **Chart first institutional posts.** Where a chart carries the figure the sentence must not repeat it, and each chart declares what it draws. A rate is a line, a blocking relation is a flow with a stone, and a count split by kind is a stacked bar.

9. **The deferred channel and the fold ceiling.** A post has three registers, at rest, on demand and refused, and it must be whole without its deferred half. No paragraph above the fold runs past twenty words.

10. **Cutting a brick out of a conversation.** A thread that arrives at a piece of work terminates in a brick, written in one transaction with the message that produced it and holding a link back.

11. **Bricks in the feed, in small form.** A brick appears in the feed as a compact object differentiated by domain and state, with the expanded form reserved for the brick's own page.

12. **Quoting a brick.** A quote is a priced statement about work the reader can see. The post stores the brick's code and never a copy, so the post reports the brick's state as it moves.

13. **Outside events joined to what a member holds.** Publisher and regulator items are matched against the closed set of instruments that existing bricks already name, so the join is exact and fails silently rather than guessing. Keyword classification is refused.

14. **Notifications that name their event.** A notification names the row that caused it and stops, so nothing on a member's screen is manufactured to bring them back. The reply kind is never constructed, and like notices hard code a name.

15. **Tagging the Analyst in the feed.** A member tags Pantara Analyst in a post or a reply and it answers in place, from the record, under the consent and visibility rules it obeys elsewhere.

16. **The identity square.** A member's hue and face appear wherever their name is mentioned, and the square is mounted at sixteen call sites. The picker discards its result at the call site.

17. **The flank as a live reading of the market.** Hot and relevant bricks, a rotating chart, people worth following and the price ticker sit beside the feed. Hot is the top tenth of the live distribution of opens, and an open is a row.

18. **Public and private scoping.** A post's audience is set on the post, from a named society through to everybody, with the same object and the same record in either case.

## My Work

My Work holds every job a member has taken and owes to someone outside their own company, ordered by which deadline arrives first. A member claimed each one, so each row carries the date it returns to the open market if nothing is done, and the member can hand it back or pass it to someone else.

For the member it answers which obligation bites first and what it costs to ignore it. For Pantara it produces the evidence of delivery that everything else is decided on. Money shows the same jobs as amounts owed, and finished work becomes the confirmed entries on My Record.

1. **Consequence banding.** Groups the bricks a member holds by deadline into overdue, this week and later, with a heading at each band change and filter chips counting each band. Grouping by domain or by price is refused. The banding is built.

2. **The committed future.** States on every row what happens if the member does nothing and how long remains, reading the brick state and its deadline. It prints in full on the nearest row, sits behind a handle reading "if you do nothing" on the rest, and defaults to fourteen days where agreed terms are absent.

3. **The issuer's half.** Shows the same rows from the issuing side, stating that nobody has taken a brick, or that a named member holds it and it returns to the Market on a stated date if the issuer does nothing. It renders only for a member who has issued something, and the issuer's decision on an offer exists only on a prototype route.

4. **The exits, on the row.** Puts three verbs on the row, so a member can hand the brick back, hand it on, or declare it done. The hand on is an offer the named recipient must accept, and it appears only where the issuer marked the brick transferable at issuance.

5. **Custody made visible.** Names the next hand and why it is not the member's — whose tick the job is waiting on, or the person the brick was passed to.

6. **Capacity limits for newcomers.** Caps the open holds an unproven member may carry. This is absent, since the holds table carries no per member constraint and the claim verb counts nothing.

## My Record

My Record is a member's professional history that they cannot write. Every line is a job the platform watched being finished and confirmed by somebody other than the person who did it, dated and signed by the party who checked it. It also shows how the member and whoever is looking are connected.

For the member it makes past work count with somebody who has never met them, so a second job need not start from nothing. For Pantara it is what matching and entry to a society run on. The Race ranks what it holds, and My Work writes it.

1. **The wall.** Lists verified work, each row carrying the brick, its code, its price and the names of whoever checked it. A member's own wall is derived from the record, while another member's falls back to a hand written map where the record holds no rows.

2. **Standing with its denominator.** Gives a score from 1 to 100 that can fall, shown beside the delivered and failed counts and the number of different people who have accepted the member's work. It is computed as a Beta posterior over an append only event log in which the k-th delivery to the same counterparty is worth 1/k, and completions and failures are its only inputs today.

3. **Bands read alone.** Marks a member New, Established or Proven, as properties of one member readable without comparison, ranking being left to the Race. A new member is labelled by their denominator, such as zero verified deliveries. The bands are built.

4. **Someone else's record.** Presents the same object as a stranger sees it, plus how many counterparties the viewer and the subject share and the path between them, every node on that path being a door into another record. The path and the mutuals come from a hand written map.

5. **The personal card.** Adds a second page, visible separately from the business one, for what no record can observe, such as hobbies, interests and causes, with its own visibility settings and its own matching bars. It is absent here and specified in full under Pantara Life.

6. **The portable credential.** Exports verified history as a signed credential readable outside the platform, with selective disclosure, so one delivery can be proven without publishing the whole wall. It is absent, and no route produces one.

7. **The sealed record.** Leaves a redacted line for a confidential engagement whose counterparty class, price band and verification survive while its subject does not. It is absent, and the nearest behaviour withholds a whole row from anyone outside the society a brick belongs to rather than publishing a redacted one.

8. **The profile is split in two, and the split is an object.** Names both halves at the top of both pages — the work profile and Pantara Life — so the route between them is a thing on the screen rather than a link somebody has to know about. The half a reader is NOT in carries the ground, because that is the one being looked for. Pressing it grows the card into the head of the page it opens.

9. **Earlier work.** Carries a member's own account of what they did before Pantara, added only if they wish it. It shares no drawing with a confirmed row: no code, no counterparty, no money, no confirm-green rule, and a date that is the member's own sentence rather than one the product could sort by. A record nobody verified must not be able to look like one somebody did.

10. **Attachments, with a reach per item.** Lets any profile attach documents or pictures and set who may open each one individually — anyone, people they have worked with, a room you are both in, only them, or anybody over a numeric bar. A bar is a door with a number on it rather than a name, and anybody who clears it walks through without asking. A file a reader may not open keeps its place and its kind and loses its name: withheld is shown, never omitted.

## Money

Money is where a member sees what they are owed, what they owe, what has been paid and what is held until somebody other than the two parties confirms the work, with one figure across all four. Payment need not be cash. Equity, tokens, a share of what the work earns and introductions all settle here.

A member knows whether finished work has been paid for and can hold a position that is not cash. Pantara gets a settlement history written as each job closes, so a track record shows payment alongside delivery. The figures follow work taken in the Market and done in My Work.

1. **The four figures and the total.** Owed, owing, settled and held render with a net, computed from the settlement rows at read time. The figures come from a fixture array.

2. **Held and released as events.** Consideration committed against a brick is written as a row on acceptance and released as a second row when both parties have ticked. Each row carries a frozen price, and one hold and one release per brick are enforced by the database.

3. **The cascade.** Draws where a single settlement went, to the doer, the holder of any sub brick and the platform, each segment linking to the record behind that share. Its shares are constants. There is no verifier share, because there is no verifier.

4. **Multi asset positions.** Holds each component of a price as structured data with its own release conditions, and applies vesting, cliffs and milestone release to the deferred part. The price is free form text.

5. **Failure and unwinding.** Returns held consideration when a brick is cancelled, expires or is abandoned, without anyone intervening, and writes the outcome to both parties' records. No code writes a refund.

6. **Disputes.** Provides a structured evidence route against the acceptance criteria stated on the brick, bound to the release of held consideration. Nothing produces the event for a rejection upheld at dispute.

7. **The export.** Produces per party records of settled consideration by asset type, in an accounting form, drawn from the hold and release rows of objective 2. There is no export route.

## The Inbox

The Inbox is private messaging, one to one and in groups, in the shape people know from Slack. Nobody sets a group room up: its members are whoever holds the jobs cut from one piece of work. An agreement made in a thread becomes a priced job, a booked call or a signed contract without leaving it.

A member settles terms and comes away with work that exists, not an email chain that leaves nothing behind. Pantara keeps the agreement inside the platform, so the job it produces can be confirmed and paid in Money. An agreed time goes to the Workroom.

1. **Direct messages.** Two members talk privately in a persisted thread, with unread state read from the record rather than held in the client, and a notification that opens the thread it refers to.

2. **The derived room.** A conversation exists per venture and its membership is computed at the resolver from who holds its bricks, never stored as a list. A room appears once an ask has more than one holder.

3. **The two filters, with counts.** One lens divides one thread list into direct messages and societies, at the top of the surface, with an unread count rendered only where something is unread.

4. **Requests above the conversations.** Invitations, hand on offers, society applications and call requests arrive as answerable rows through one card. A verification request, a dispute and the issuer's decision on an offer are missing.

5. **A brick cut from a thread.** Turns what two members agreed into a coded and priced brick with acceptance criteria, deadline and counterparty. A two field form inside the room mints it, writes the message carrying it and links both in one transaction, refusing anybody outside.

6. **The call, from a sentence.** Reads a proposed time from a sentence that tags the Analyst, renders it in both members' zones and writes a request the other member approves, after which it leaves for the Workroom. Nothing is written until the member confirms.

7. **The contract room.** A thread in which both sides of a negotiation sit with the drafting system, tag it to change terms and leave with an executed instrument. The acceptance event that creates the room, the contract object and revisions are missing.

8. **Consent over reach.** Governs who may message a member, on what terms and at what price, held as settings the member controls. It is absent from the product.

## The Workroom

Every call here is attached to the piece of work it is about. A member asks for a time, the other side accepts or proposes another, and both meet in a room in the browser. What gets settled while they talk, a price or a change of scope, is written onto that job rather than left in conversation.

A member gets a meeting whose outcome does not have to be retyped, and a diary where accepted calls and deadlines sit in one list. Pantara gets decisions it would otherwise never see. Calls start from the Inbox, and a price agreed in one is what Money shows as owed.

1. **Call as a row, addressing a thing.** A call row carries requester, recipient, start, end and one of seven states, and points at a brick, a venture or a society without copying it. A member cannot call themselves, and any surface showing such an object can open a call carrying its identifier.

2. **The relation precondition.** A call may be requested only where the record shows a prior dealing: a shared society, an invitation or a message in either direction, bricks held by both in one venture, or a standing transfer offer. The refusal names all five, and the house account is not callable.

3. **Accept, decline, propose, and two clocks.** Only the person asked may answer, and they may accept, decline or propose another time. Proposing moves the start and end on the existing row and leaves the request open, and times render in both parties' timezones.

4. **Scheduling from a sentence.** A member tags the Analyst with a sentence requesting a call with a named person, and a parser fills an editable card holding the other party, the date and the time. The member confirms, the other party approves, and the Analyst writes no call row.

5. **The prompt before the ask.** A match produced by the Analyst offers a call as its next step, making the introduction and the meeting one act.

6. **The call in the terminal, with a ceiling that is an architecture.** Video and audio pass directly between browsers, negotiated over signalling rows the database forwards without polling. Each participant encodes a stream for every other, so four is the ceiling and a fifth is refused by a trigger on the participant row.

7. **Device control that matches the device.** Mute stops audio leaving and camera off stops frames leaving, both by writing to the media track, and each control reports the track's state rather than the state requested. Camera off affects only that member's outgoing video, a refused camera leaves an audio-only way in, and leaving is always available.

8. **Screen sharing, and the object on the table.** Screen sharing shows a picture of work. A shared brick is the brick itself, drawn live for both parties and editable by whoever holds it, so a scope or price changed in the room changes the record.

9. **One list in time order, and the committed future.** Accepted calls and brick deadlines interleave in one list ordered by time and banded by nearness. One line above it names the next thing to happen, who it is with, when it starts and the control that joins it.

10. **Notes onto the schedule.** A note carries its author and time and attaches to the call's subject, the brick, venture or society, rather than to the call. One table holds typed notes, transcripts and summaries.

11. **A call that is running says so.** A verb moves a call into the live state at the point of joining, so notes, transcripts and decisions attach to a call the record agrees took place.

12. **External calendars, read and written.** Busy time is imported from Google, Microsoft and Apple calendars so a proposed slot can be tested against commitments elsewhere, and an accepted call is written back to the member's calendar.

13. **Decisions written as acts, not minutes.** A price agreed, a scope changed, a brick split or an acceptance given during a call is written through the product's own verbs, and each row carries the call it was taken in.

14. **Transcript and summary.** The call is transcribed only on consent recorded from both parties. The transcript is reduced to what was decided, what was promised and by when, then stored against the call's subject in the note table of objective 10.

15. **A call writes no standing.** Attendance, punctuality and whether somebody answered produce nothing on the trust ledger, and the database enforces this so no handler can write standing from a call verb.

16. **The tools shelf and the tier boundary.** The diary, scheduling and calls are available to every member, while transcripts, summaries and the Analyst's preparation require a subscribed account.

17. **The Scribe in the room.** Places a note-taker in the call itself, bottom left, carrying the mark, openable, and visibly writing while the call runs rather than filling only when somebody opens it. It is named apart from the Clerk, which is the contract document: a member who believes the note-taker is the contract will believe a call has committed them to something. Nobody is asked for permission and the other side is told, in the room, while it runs, and may leave. Notes are not the contract and nothing reaches the job until somebody writes it there.

## The Consensus

The Consensus is the whole market on one screen: what work of each kind costs, how fast it fills and what is blocked, by field and by country, in the shape of the price pages on a Bloomberg terminal. Every figure is computed from work finished and confirmed here, and the screen prints the questions it cannot answer.

A member naming a price sees the spread behind it, and is told when a field holds too few examples to judge. Pantara gains prices formed from work it has watched finish rather than from what people say they charge. The Market reads its price reference from this computation.

1. **Demand temperature by domain.** Reports open bricks against fills for each domain with its sample size, pulling each ratio toward the market mean by a weight that falls as the sample grows. A domain under three bricks reads as too thin. This is built.

2. **Price reference by domain.** Reports the median settled price for each domain with its sample size. This is built, and the Consensus surface is its only consumer.

3. **Regulatory reach.** Draws a choropleth of unclaimed work across the jurisdictions each brick's code implies. This is built, and its 180 country shapes do not yet open onto the work they represent.

4. **The refusal fold.** Prints every question the record cannot answer, naming the conflict data the platform does not hold, the policy events absent from the record and the member location it refuses to infer. This is built.

5. **Fill velocity.** Reports how long a brick of each type waits before it is taken and whether that wait is lengthening, read from the dates carried on every brick. This is a proposal.

6. **Policy and event overlay.** Places dated external events against the demand series so that a category's movement can be read beside them. This is a proposal requiring an events table that does not exist.

7. **One computation, and charts that declare what they draw.** Derives every figure from a single module so that a drawing and the sentence beside it cannot disagree, and requires each chart to declare its own figure in the markup for the redundancy check.

8. **Saved views and thresholds.** Lets a member follow a domain and notifies them when its price band or its fill rate passes a level they set, triggered by a movement in the record. This is a proposal.

## The Network

The Network is a map of who has worked with whom, drawn as people and the lines between them. A line exists only where a job between two parties was finished and confirmed by somebody else, so every line opens onto the work behind it. No professional graph can say that about its own connections.

A member can see who within reach of their finished work could take a job that is holding something up, and who would introduce them. Where nobody can, the missing skill is named. Pantara learns where work is stuck, and the map fills only from jobs settled through the Market.

1. **Event edges.** Carries on every edge the code, date, price, category and state of the brick that created it, and opens onto that work when followed. An edge exists only where both parties ticked the job.

2. **Route rather than degree.** Returns, for any two members, the chain of bricks and people standing between them, with the work, dates and prices named at each step, in place of a hop count.

3. **Edge weight from settlement.** Sizes and orders relationships by verified volume, recency, category overlap and dispute history, never by message frequency or profile activity.

4. **Redraw on addition.** Recomputes the map when a new party enters it and updates a member's reach immediately.

5. **Consent bound rendering.** Renders only what each party has agreed to expose. Where a counterparty has consented to the work but not to attribution the edge appears unnamed, and without consent it does not appear.

6. **Society overlay.** Marks which parts of the map sit inside a society the member belongs to.

7. **Two sided fit detection.** Reads one member's open bricks and stated objective against another member's verified categories, capacity and consideration preferences, and presents the pair to both as a vertical with the evidence stated on each side.

8. **Structural hole ranking.** Prioritises fits that bridge clusters with no existing path between them.

9. **Reason with provenance.** States why a vertical appeared, naming the bricks, verifications and shared counterparties behind it.

10. **Refusal and tuning.** Lets a member dismiss a vertical with a reason, and applies that reason to all future detection rather than to the dismissed pair alone.

11. **Consent gate.** Shows nothing about a member who has not opted into being shown, and honours each member's introduction terms, which state who may introduce them and to whom.

12. **Capability inventory.** Reports what a member's network can collectively do, naming which categories are covered, to what verified depth and in which jurisdictions.

13. **Reach by degree.** Separates what a member can obtain directly from what requires one introduction, and names who would have to make it.

14. **Capital and permission reach.** Reports which classes of capital and which regulatory permissions are reachable through the network.

15. **Concentration warning.** Flags where a member's reach depends on a single counterparty.

16. **Blocked venture reading.** Takes every venture a member holds, identifies the bricks blocking completion and reports what each is waiting on.

17. **Unblocking route.** Names, for each blocked brick, who in the extended network could fill it, at what distance they sit and what the route to them is.

18. **Absence naming.** States where nothing in the network can unblock a venture and names the category that would be needed, instead of returning the nearest weak match.

19. **Demand publication.** Publishes a member's gap as a signal where that member consents, so that whoever could fill it can find them.

20. **Scale handling.** Renders a graph of any size by neighbourhood.

21. **Time.** Replays how a member's network formed over time.

22. **Export.** Produces the map, or any subgraph of it, as data the member owns, consistent with the portable record described in the Market.

## Premium

Premium is where a member chooses a plan. There are three, one free and two paid, and the free one is whole. Posting an ask, taking a job, being paid and building a track record of confirmed work never sit behind the paywall. Money buys capacity and the platform's own work, never a higher place in what anyone sees.

A member buys time and capacity without buying an advantage over anyone, and one who stops paying keeps everything already earned and loses only the extra capacity. Pantara gets one answer to what each member holds. The Workroom's recording and summaries and the Network's reach both read that answer.

1. **Three tiers, one screen.** The tab shows the free Standard tier beside the two paid tiers, each stated as a set of numeric limits rather than as named features.

2. **Standard is complete.** A free member can post, claim, fill, verify, settle, hold standing, join societies and be found. Nothing that establishes a record sits behind the paywall.

3. **Capacity limits.** Tiers differ in how many bricks may be open, how many ventures may run in parallel and how many societies may be held, each limit tested against the member's open rows at the moment of the action.

4. **Analyst allowance.** Tiers differ in the depth of decomposition, the breadth of search across the record and how much delegated action runs without fresh instruction, and the allowance is spent against the metering rows.

5. **Reach limits.** Tiers differ in how far the Network's map, verticals and reach extend, and in how many routes may be requested.

6. **The Workroom's second half.** Recording, transcription, summary and the Analyst's preparation are paid, while the diary, scheduling and the calls stay free. The paid half ends in drafted bricks with acceptance criteria.

7. **Rate benchmarks from settled rows.** A member setting a rate reads a distribution drawn from settled rows rather than a single comparable, suppressed where the sample is too small to describe.

8. **The contract room.** Once both sides have accepted, the two members negotiate the contract in a shared room. It is chosen per brick and never required before work begins.

9. **Priority in time, never in rank.** Tier may enter a queue order, so a paid member may be answered, verified or supported sooner. Tier never enters a score and never changes position in a match, a search result or a leaderboard.

10. **Category access.** Certain categories require credential verification whatever the tier. The check reads the credential record rather than the entitlement record, and a tier never substitutes for a credential.

11. **The entitlement check.** One place answers whether a member holds a given thing and every surface reads it.

12. **Metering.** Each Analyst question writes a metering row against the member who asked it, and the tier's allowance is measured against those rows.

13. **Visible upgrade reason.** Where a member reaches a limit, the tab names the limit reached and what the next tier changes, at the point of the limit and never as an interruption.

14. **Downgrade without loss.** A member who stops paying keeps their record, standing, history and societies, and loses only capacity. A lapse changes entitlement state alone and alters no row in the record.

15. **Team and entity billing.** One payment covers several named members under a company, and the record stays attached to those members and never to the entity.

16. **The Engine, above the tiers.** The Engine analyses a company from inside the platform against search and generative discovery, creates bricks from that analysis, sends them onto the market and adapts the returned solutions. Reading a company is free and the resulting work is paid, with modules scoped by company size rather than by brick count.

---

## The Workshop

The Workshop is where work is made, as distinct from the Market where it is found and My Work where it is done. A member describes what they need; the Analyst cuts it into jobs, prices each one from what the same registry type has settled at, and orders them. The member edits and posts. It is also where a member declares what work they will accept, so jobs arrive designated to them rather than found by searching.

1. **Three cuts of one objective.** Presents the same objective cut three ways — as one brick carried by one person, as a block run strictly in sequence, and as a block with only the dependencies that are real — and states what each cut costs: how long it takes, how many people must be free at once, and what it comes to. The decision is how the work is cut, not how many jobs it becomes.

2. **Every price from settled rows.** Prices each drafted job at the median of the same registry type's settlements. Where a type has settled under three times the row carries NO price at all, the total excludes it, and the surface says how many rows are unpriced rather than quietly including a figure nobody can stand behind.

3. **Payment timing per row.** Sets, for each drafted brick, what share of its price is paid on signing and when the rest arrives, before the brick is posted.

4. **Ordering carried into the draft.** Keeps the dependency order between drafted bricks, so posting them together posts a block and posting some of them posts solo bricks. The order is the part nobody can reconstruct afterwards.

5. **The block limit refused at the point of action.** Refuses to post a block when the member's plan is already running its allowance, names the block using the slot, and states that the same jobs can still go up one at a time as solo bricks.

6. **Reachable from the profile.** Opens from a member's own record as well as from the tab, because a record is where a person arrives to look at themselves and the two things they can do about what it says are to make more work and to change what is designated to them.

7. **A standing declaration of what you accept.** Holds fields, registry types, a size floor and ceiling, the instruments a member will take, the payment timings they will carry, whether they will take work inside somebody else's block, whether they will take a job still waiting on another, a delivery window and a jurisdiction list. Every clause is a refusal as much as a preference.

8. **Designated work.** Matches open jobs against the declaration and delivers each with the clauses it satisfied named, so a job arrives with its reasons attached rather than as a recommendation. A live count of what the declaration catches is shown beside the form.

9. **Seeded from the record, held in the browser.** Opens the declaration on what the member has actually delivered rather than on a blank form, and stores it locally: what work somebody wants is a preference, not a record, and nothing in it is a claim anybody else must verify.

---

# Section 4: SocialFi

## Pantara Life

Pantara Life is the personal side of a member: interests, causes, background, nationality, industry and the people they have worked with. The member sets who may see each field and who may reach them at all. Every typed line carries a visible mark saying nobody checked it, so what a member declares stays apart from work other people confirmed.

A member gets a reason for someone to meet them that finished work cannot supply, and control over who learns it. Pantara learns what a member wants rather than what they have delivered, which lets the Market price an introduction as a job the person being introduced has agreed to.

1. **The two cards.** One member row resolves a business page assembled from the record that no member can edit and a personal page the member composes. Only the business half is built.

2. **The declared mark.** Every field on the personal card carries a visible mark stating that a member typed it and nothing checked it. A declared value never contributes to standing.

3. **The personal fields.** The card holds hobbies, interests, causes, nationality, age, industry and people worked with, none of which exists today. The last is derived from settled bricks, and nationality and age feed jurisdictional routing.

4. **Visibility per card and per field.** Each field takes one of four levels, private, visible to a named society, visible to mutuals, and open. No column holds a level today.

5. **Matching bars.** A member sets who may reach them, expressed in brick rungs, capital bands, entity kind, domains and standing. The bar binds to the member record and is evaluated on contact.

6. **Banded answers.** Any question about how many people clear a bar returns a band rather than a figure, and the endpoint is rate limited. The banding is built for societies.

7. **Consent is opt in and silence is refusal.** Being introduced, tagged into work, named on a venture or listed as a reference are settings the member holds, each defaulting to off. Silence is refusal.

8. **Introductions as a priced brick.** An introduction becomes a work type with a consenting subject, priced by the person introduced as a share of the brick, a flat sum, equity or nothing. The price attaches to the introduction rather than its outcome.

9. **Mutuals as the trust path.** The card shows the count of people holding verified work on both walls and opens to the names behind it. It is built but reads a hard coded array rather than the graph.

10. **Verticals.** The Analyst reads both cards for two members and names a collaboration neither party would have searched for, which requires declared fields and the verified record to be queryable together. It does not exist.

11. **The reason line.** A member attaches their own sentence to a verified brick or a personal entry, and it travels with the fact wherever the fact is shown.

12. **The introduction ends in a room.** An accepted introduction opens a conversation and schedules a call inside the terminal. Both halves are built and exist only in the Inbox composer, which the introduction flow reaches.

13. **Withdrawal without loss.** Closing the personal card removes declared material and touches nothing derived.

14. **What is refused.** The card carries no follower leaderboard, no ranking of people by personal fields, no paid placement in introductions and no mirroring of another member's positions.

15. **Two formats, one set.** Presents the same matches either as a browse list or as a swipe deck, the deck dealt from the identical rows rather than from a second query. Browse is what a reader arrives on, because browse is complete in the served page and a deck is one card behind a gesture. It carries this product's functionality rather than a dating app's: passing is free and reversible with the count of what was passed on screen, the two verdicts are named for what they do here rather than yes and no, and the arrow keys do what the pointer does. Swiping right makes an ask and states the whole chain it starts — the notification on the other side, their accept, a time, and the room it ends in — rather than pretending the other party has already agreed.

## The Race

The Race is a leaderboard. Four boards run at once, ranking members on how much work they have finished, how many different fields they have worked across, how much money has actually settled, and how many whole projects they carried a job inside. A position moves only when somebody other than the member confirms the work, never because they posted, replied or showed up.

A member who finishes work stops reading like one who starts a great deal of it. Pantara gets a return visit that only somebody else's confirmation can cause. A counterparty checks a rank before handing over a job in the Market, and the Societies rank their own members by it.

1. **Verified only ranking.** Height is measured on bricks in the verified state and nothing else. The ranking is built.

2. **The distinct accepter column.** The count of separate people who accepted the work sits beside the rank and breaks ties. One client accepting eleven jobs counts once.

3. **Nothing self granted.** No board reads a login, post, follow, reply, message, like or day present. A board ranks only on inputs the ranked member cannot produce alone.

4. **Four boards for four quantities.** Bricks completed measures height, distinct domains measures breadth, settled cash measures flow, and projects carried measures chain. They are four shapes rather than one table with four filters — a podium of columns, a coverage matrix, a river and a rung ladder. All four are built.

   Chain exists because eleven bricks delivered into eleven unrelated asks and eleven delivered inside one project that finished are not the same record, and no other board can tell them apart. It counts projects a member closed at least one brick inside, and how many of those projects closed entirely. Like the other three it ranks only on inputs the ranked member cannot produce alone: every underlying brick still needs the other party's tick.

5. **Derived bands.** Below the top of the board the field is cut at the largest real gaps in the distribution rather than at fixed positions. The banding is built.

6. **No position without a record.** A member with zero verified deliveries has no rank and is never shown a near miss. The rule is built.

7. **Repetition priced at the source.** The k-th delivery with the same counterparty contributes 1/k rather than 1. The weighting governs the standing score and not board height, and carrying it into the ranking function remains a proposal.

8. **Standing over time.** Rank, band and settled value are plotted as a dated series. The series is a proposal, computable from the append only event log.

9. **Rank uncertainty.** Each position carries the width of its own evidence, so thin and thick records do not read alike. The standing number is a Beta(2,2) posterior, and the column is a proposal.

10. **Earned faces.** Three tiers are earned at 75, 125 and 200 deliveries verified by other people. Each changes the ink on the member's name to one of three authored colours outside the reach of the trust signature, and animates a face.

---

# Section 5: The Societies

## The Societies

A society is a closed group with its own roster, and it decides which members can see and take which work. Everything private on Pantara is private because a society holds it. An owner and admins run admission, by invitation, by application, or by a stated bar drawn from what members have already delivered.

A member can put an ask in front of a chosen audience instead of the platform, and keep the terms inside the room. Pantara learns who admits whom, the first step of the route an ask travels. The Market narrows to one society, and the Inbox carries its room.

1. **Roles, and three of them.** The roles are member, admin and owner, fixed by a check constraint on the membership row. This is built.

2. **Admission by declared rule.** A society sets its bar from columns the product already writes: bricks delivered, capital band, entity kind, domains and standing. A freeform field is refused, and a refusal names the failed clause.

3. **Three ways in, chosen per society.** An applicant may wait for an admin, clear a numeric bar, or arrive on an invitation, including a private code resolving to one room. Each failure names its reason, and only the first exists.

4. **The membership probe.** A builder asks how many members clear a proposed bar and is answered in bands: under 5, 5 to 9, 10 to 19, 20 to 49, and 50 or more. Ten questions are allowed per window.

5. **Earned discovery, and a cap.** At launch only Pantara's own rooms appear in search. A member made society stays invitation only until it holds ten members and one filled brick, may then enter the directory, and is capped at fifty members.

6. **The two walls, independent, and enforced at the query.** A society may hide its membership, and separately hide its content at public, members only or admins only. Both walls are conditions on the read, and an outsider receives a null member count rather than zero.

7. **The wall a society may not build.** A society may hide its conversation, membership and deal flow, and may never hide a verified delivery, which lands on both parties' public records. No column can mark a standing event private.

8. **Talk, and what a thread needs.** A thread needs messages, mentions of members, a roster showing roles and standing, applications at their stage, and a brick attached by its code and rendered live. Only messages work.

9. **Cutting a brick from a conversation.** A message becomes a brick in one act, writing the brick, the message carrying it and the link back in one transaction. The thread holds no copy and renders live state; a member outside the room is refused.

10. **Tagging the Analyst in the room.** The Analyst answers a mention from the record, draws a chart where a chart is the right form, and refuses to judge a counterparty. It must read only the society it was tagged in.

11. **The society lens on the market.** Selecting one of a member's rooms scopes the market to the bricks issued inside it, under the same filters and sorting. The facet is declared and nothing sets it.

12. **The append only admin trail, and the named refusal.** Every post, invitation, removal, promotion and archival records actor and subject with no delete path. A removed member is told of the removal and its date, and no vouch exists.

13. **Escalation in one act.** A brick that finds no taker inside a society is re scoped outward carrying its history, rather than reposted as a new object. No verb in the action route changes a brick's audience.

14. **Making a society at all.** The composer exists, with name, bio, image and five record derived filters showing the live band beside each, and has no submit control, create verb or write path.

---

# Section 7: Motion

Motion in Pantara is a property of the record, not a layer over it. An animation is permitted when something in the record moved and the movement is the thing being shown; it is refused when it exists to make a still surface look alive. Every mechanism names where it came from, and both rules are machine-checked rather than asserted.

1. **Complete at rest, before anything.** Every surface is legible and correct in the served HTML, before any scroll, hover, click or observer fires. No element renders an animation start value: a figure's resting text is its real value, a bar's resting width is its real width, a graph's edges are fully drawn. Motion is added to a readable page and never gates one. `npm run walk` drives every route at two widths and fails anything that is not.

2. **One feel, tuned in one file.** `motion.theme.ts` holds five named transitions, a stagger scale, a travel scale, a viewport-entry default and a reduced-motion strategy. Components resolve tokens by name and never by literal value, so retuning how the product feels is a single-file edit. The theme is mounted once at the app root and also emitted as CSS custom properties, so a stylesheet hover and a JavaScript spring share one compiled spring rather than two hand-matched approximations.

3. **Every animation names its source.** A Motion example or documentation URI, a Motion UI section, a MotionScore-rated pattern, or a reference for its composition — in a comment, in the file. Where a mechanism is hand-rolled it says so and names what supersedes it. `npm run walk` rule 14 scans the source and fails any keyframe, Motion element or animation call with no provenance above it, because an unattributed mechanism is a fault in the file whether or not a route renders it today.

4. **Take the movement, never the identity.** Installed sections keep their motion and lose everything else: their utility classes, their token names, their palette, their radii and their type are replaced with this product's before the section ships. A reference decides how a thing moves and never what colour it is.

5. **Reduced motion is answered, not ignored.** Every mechanism either stops entirely or drops its travel and keeps its fade, according to the theme's strategy. Somebody who asks for less motion still sees that a thing arrived.

6. **Direction means something.** A route change slides the way the member moved through the rail's order; a step into a job, a block or a member scales inward instead. A pulse on the network map travels from whoever delivered the work to whoever confirmed it. A payment lays itself along the timeline in the order it arrives. Motion that could run in either direction without changing meaning is decoration and is not shipped.

7. **No line could appear on any other product.** Captions, helper lines, empty states, tooltips and labels are specific to this record or they are deleted. `npm run walk` rule 15 tests every shipped string against the phrases that belong to any product, and the question the list cannot ask is still read by a person.

8. **One type scale.** Nine sizes with a minimum gap between rungs, and every declaration in the product sits on one of them. `npm run walk` fails any value off the scale, including a component prop that only looks like a font size.

9. **One voice, derived rather than chosen.** The register comes from the founder's own writing, not from taste, and the gate tests sentence SHAPES a word list cannot see — including the inverted negation, X not Y — as well as a heading that loses a word boundary when it renders.

10. **No mechanism counted twice.** The register of how this product moves is generated from the source rather than written by hand, and a mechanism is a way of moving rather than a file: the same primitive on twenty surfaces is one entry. A floor of distinct mechanisms is enforced, so the count cannot be met by repetition.

11. **Subtraction is measured before and after.** A surface is not finished until its words and its clutter fell and its whitespace rose, each measured on the rendered page rather than judged. A ground on every member of a set distinguishes nothing and is paint; only the item a reader is scanning for keeps one.

12. **One loading language, and its amplitude is measured.** Everywhere a route suspends, the same mark and the same cut as the door's arrival, at a fraction of its travel. Every duration is derived from how long a route ACTUALLY suspends, driven and recorded, rather than chosen — and the cut and the mark run in CSS, because a loading boundary is the one surface routinely painted before its script arrives.

13. **The chrome survives a navigation.** The rail, the counts, the credit meter and the way out are rendered once by the layout and never remount; only the breadcrumb, which is computed from the page's own data, is re-rendered with the page. It is proven by identity — the same DOM node surviving a click — rather than by two screenshots that look alike.

---

# Section 6: How It Holds Together

This section states the dependencies between the elements specified above. For each element it names what that element writes, the elements that read those writes, and what is missing from the product when the element is absent. Every element either writes to the record, reads from it, or does both. A settlement conducted outside the platform is written to the record at a lower evidence grade than one conducted through it.

### The loop

1. **The record makes matching possible.** A brick carries a code, price, state, holder, deadline and named counterparty on both sides, so a need and an offer are compared by machine.
2. **Matching produces work.** A match becomes a hold, which binds one member to a dated obligation that both parties read on the same object.
3. **Work produces settlement.** Both parties tick the obligation against the stated acceptance criteria, and the settlement row moves from held to released on the second tick.
4. **Settlement produces standing.** Verification writes a weighted event to an append-only log. The k-th delivery to one counterparty is worth 1/k, and the figure carries its own denominator.
5. **Standing makes the next match better.** The Market ranks on it, a society's door tests against it, the Race positions on it, and a counterparty checks it before a hand-on.
6. **The loop closes on price.** Every settled brick adds a comparable, which the Consensus computes into a distribution, the Analyst spends and the Market shows to a member before posting.

### What breaks without each element

Four elements write nothing, so they carry no write path to game.

| element | what it writes | read by | absent |
|---|---|---|---|
| **The Market** | brick rows, and the match that becomes a hold | Clerk, Money, My Work, Consensus | nothing has a subject, and the platform is a chat product |
| **The Clerk** | acceptance criteria, escrow conditions, dispute records | Money, Workroom, Market | verification has no checklist, and escrow has no condition |
| **Money** | settlement rows moving from held to released | My Work, My Record, Consensus | the record says who worked and not whether anybody paid |
| **My Work** | state changes on the holds a member carries | Market, Inbox, Money | no surface says which deadline bites first |
| **The Inbox** | messages, and the contract room where acceptance is drafted | Clerk, Market, Workroom | agreement happens in email, where no brick can be written |
| **The Workroom** | delivery activity against an open hold | Clerk, My Record, Wire | the relationship completes unseen, and standing stops accruing |
| **The Societies** | membership rows, and the scope a private market runs in | Market, Network, Wire | a private market has nothing to scope against |
| **The Wire** | published verification and standing events | Network, Analyst, Pantara Life | verification is unseen, and demand is a private dashboard |
| **Pantara Life** | stated interests, and the reason attached to an introduction | Market, Network, Societies | matching runs on work history alone |
| **The Analyst** | nothing; reads bricks, prices and standing | members directly | only those who already know the taxonomy, the prices and the people can navigate |
| **My Record** | nothing; reads verification and settlement | none | nothing accumulates, and the second engagement is priced like the first |
| **The Race** | nothing; reads the standing log | none | standing is read alone, and finishing looks identical to starting |
| **The Consensus** | nothing; computes a distribution from settled prices | Analyst, Market | a price is set from one comparable, not a distribution |
| **The Network** | nothing; reads edges from verified settlements | none | no surface rewards a visit made out of curiosity |
