# Kirill's asks — Pantara client call, 2026-10-19

Source: `design/calls/2026-10-19-call-transcript.md` (Fireflies "Pantara", Oct 19 2026 9:32 PM, 44:30, 191 lines).
The client speaker is labelled **Kirill Povarenkin** in Fireflies (the user calls him "Kirlii").
Quotes are verbatim from the Fireflies auto-transcript, including its errors ("Pantera" = Pantara, "trust school" = Trust Score, "recent" = Resend).

---

## A. Scope and priorities

### 1. Week-one front end is a placeholder; current focus is back end and account creation
He accepted that the current landing page ("Meet Pantara" page with 12 fields) and the record/settings layouts are temporary. The current focus is the back end and account creation. The front end and landing page come later.
- Quotes:
  - [04:41] "The front end we're going to look at later. So the landing page we'll deal with later. Okay, that's fine. So fundamentally speaking right now we're focused on account creation."
  - [20:25] "So we'll focus today basically on the back end."
  - [17:28] "So that's basically not going to be the front end at the end version, is that correct?"
  - [19:45] "I'll take the assumption that the way that this is displayed is not the final version"
- Reply: Smat [03:48] "Please don't look at the front end because that should be our last focus right now." Rohit [17:33] "Yes, correct." Smat [20:09] "We'll do a full UI rerun so you don't need to worry about how it looks right now."

### 2. Explain the 12 fields under "Meet Pantara"
He asked what the 12 fields on the logged-out page are, and whether they are the brick types for the marketplace. They differ from the client's preview. **This was never answered on the call.**
- Quotes: [00:36] "And then also, what are these 12 fields in regards to?" / [01:25] "You know, are these the brick types that are going to be present in the market or, you know, like."
- Reply: none. The talk moved on to screen-sharing and "front end is not final".

### 3. Everything built now must be useful in the next stage
He does not want throwaway back-end work. He specifically mentioned the settings preferences.
- Quote: [10:36] "I want to make sure that you know, all the stuff that gets built at this stage actually becomes useful at the next."
- Related: [10:36] "I think the preferences are useful, but that's something for the, you know, for the future where we need to think about, you know, how ... that can actually be represented in the platform. So that's just something for the future for backend."

### 4. Web first; iOS not needed in parallel yet
- Quote: [30:12] "That's fine. Yeah, yeah, that's fine. Okay. The, the web is the most important anyway"
- Context: he asked [29:58] "are you guys doing this in parallel for iOS as well?" Smat: [30:09] "Not right now, just the web, right?"

### 5. Start the front end sooner rather than later, because the front end drives functionality
He stressed that navigation, tab transitions, and marketplace views (private or public) interact with back-end functionality, so front-end work should start early. He and Jamie may bring in someone to help with UI/UX later.
- Quotes:
  - [41:54] "the reason, like I said that I, I make an emphasis on front end is because front end hard has a lot of interaction with functionality and that's a very key point."
  - [42:25] "when we click on a tab, there should be, for example, for UI ux, like a transition or. I don't know, there should be like an option to like when you go on the marketplace, I don't know, maybe you're looking at private or public, whatever, doesn't matter."
  - [42:46] "That can then interact with the functionality, which is why I'm thinking, you know, it's something useful to get started sooner rather than later, you know?"
  - [20:13] "we actually may potentially bring someone in for you guys a bit later to kind of help you guys out on that."
  - [41:54] "me and Jamie may get someone to come in and help you guys a bit later."
- Reply: Smat [41:34] would start the front end "from like the middle of week three" with "a separate front end guy" who will have a separate call with Kirill. Then [42:55] "I think we can start it on week two if you want". Kirill [43:08]: "Yeah. Okay. I mean, that's good."

---

## B. Profile: layout and content

### 6. Prioritise and compress what a profile shows
Profiles (personal and corporate) are currently "very overwhelming" and need a long scroll. He wants the most important things shown first and the rest compressed or presented conveniently.
- Quotes:
  - [05:22] "The layout of stuff that should be kind of visible is, should be prioritized for what's important. ... things that are important should be there first."
  - [09:28] "I want us to think very carefully about the things that are displayed on the profile because at the moment, if you click on someone's profile, it's like very overwhelming. Whether that's a corporate profile, personal profile, they can scroll for ages and there's a lot of info. We need to think about how we can, you know, compress or present that in a manner that is kind of convenient"
- Reply: Rohit [10:08] "will basically design it a manner that it should convey good information and that information should be concise enough".

### 7. "Your record" page: concise display
The record page's display of collected data needs a concise form. He accepts that the data has to be gathered.
- Quotes: [16:34] "same thing really goes for your record." / [17:35] "This type of stuff, you know, we need, we need to think of a concise manner to how to display that. Like, I appreciate, obviously we need to gather all of this data, but you know, that is something that we kind of need to have."
- Reply: Rohit [18:04] "Yeah, simplified, definitely."
- Also: [19:45] the "we keep completed work" paragraph in privacy/settings is "not a very low friction".

### 8. Mutuals and Synergy element on other people's profiles
When you open someone's profile, there should be a key "mutuals and synergy" element. Synergy is made up of several factors, which he will send.
- Quote: [08:35] "I think that there should be, you know, perhaps a synergy kind of factor here. So when you click on someone's profile, there is a key thing that says like mutuals and synergy, like a synergy element, if you get what I mean, which can be made up of several factors that I can kind of send to you guys."
- Reply: none specific. **Waiting on Kirill for the factors.**

---

## C. Trust Score

### 9. Show your own Trust Score, its breakdown and its history in your own profile/settings
Today you can see other people's Trust Score and breakdown, but not your own. He wants your own score, what makes it up, and how it changes over time to be a key item in settings/profile. It does not have to be public.
- Quotes:
  - [05:22] "trust score, for example, is something I think should be kind of a very key thing in settings. So you can see, you know, your trust score over time and what things contributed to it or not. And that doesn't necessarily need to be made public."
  - [06:33] "currently you can see people's trust score and what affected them on foreign profiles, but for yourself in your profile, you can't even see it or what it's made up of it."
  - [07:11] "In the profile, I think they should be. You should be able to view the trust score and what it is made up of"
- Reply: Rohit [10:08] "we'll definitely, you know, place the Trust Score and details on the profile section".

### 10. Privacy toggle: public breakdown or plain score
Add a setting so that each user decides whether the public sees their Trust Score breakdown or only the plain number.
- Quotes:
  - [07:11] "you should also have a setting toggle how it's made up of whether that should be visible to the public or not."
  - [08:35] "when it comes to your profile and your settings, you should be able to see and decide whether how your Trust Score is made up, it should be displayed like that or not, or just as a plain trust school."
  - [32:57] "for example, Trust score, you should be able to decide if, you know, the way it is made is shown to the public or not."

### 11. Explain the "verified" / "people verified" component of the Trust Score
The Trust Score breakdown shows something like "people verified". He asked where this third-party verification comes from. He said it is not the identity check.
- Quotes:
  - [06:33] "for the trust score, it said like something like people verified. And I was wondering like where, you know, where is that coming from, the people verified thing."
  - [07:41] "when you guys say verified, right, On a profile for the Trust Score, what does that mean? Not like identity check"
  - [08:09] "Where, you know, where is the verification from, third party coming from?"
- Reply: Rohit [08:18] "So that part is not ready yet. But we are open to your ideas, how you expect it to be." Kirill then parked it: [08:35] "let's stick to the profiles and for now."

---

## D. Profile cards: work card and social card (Pantara Life profile)

### 12. Split the profile/settings into visual cards: a work card and a social card
Present the profile as digital cards. The **work card** shows the work profile, and the user chooses how it is displayed (completed bricks, industry expertise, etc.). The **social card** is the Pantara Life profile, which is missing today.
- Quotes:
  - [14:08] "You could display almost like cards like a digital card. ... there's also like a personal profile to settings which is key for some of the other tabs like Pantera Life. And since you guys are on the settings at the moment, I think inputting that and kind of designing it around that would also be smart. So imagine you have like a card, right? You have a card that displays your work profile, right? So you choose how that's displayed objectively, right? So completed bricks, industry expertise, abcd. And then you have your Pantera Live profile, which currently we don't really have in Settings"
  - [32:13] "another thing that I think it should be useful is basically dividing up the profile into cards, like visually like cards. And you have a work card and kind of like a social card."
  - [16:34] "Currently we don't really have your, you know, kind of, I guess social kind of social profile, but that's something worth adding."

### 13. What the social card contains
Preferences, what they like doing, hobbies, causes, charities, interests (e.g. books and authors), and social links (Twitter etc.). Companies can have a social profile too (e.g. sustainability goals). It feeds Pantara Life matching (e.g. "match with a high level art collector", selling art, non-deal networking) and later society matching and recommendations (wine, art, etc.).
- Quotes:
  - [37:51] "the social card, it contains their preferences, what they like doing, for example, their hobbies, stuff that they are, you know, they have a course for. I don't know, Maybe the user has a charity. Abcd. Right. Maybe a company has sustainability goals. Right, right. So a company can have a social profile as well. ... And then also, obviously the socials and all of this stuff"
  - [15:02] "which would be used later in the development for the Pantera Life matching processes and also for you to input other things. So for example, I don't know, I'm on Pantera Life and I want to sit here and you know, I want to match with someone that's a high level art collector."
  - [15:47] "this is also useful, by the way, for something that we will move on to later, which is the matching for the societies. ... there can be societies, like I said, around wine or art"
  - [38:36] "if I click on Bill Gates ... there's Microsoft, right. That's their work profile. And maybe, I don't know, similar to LinkedIn. ... And then after that you have social profiles, like, oh, I did this charity ... I'm a fan of, I don't know, this books, this author ... And that's useful, obviously for the matching of the social element later."
- Reply: developer [39:05] "we need to again, introduce lots of questions for, to fill up for the users."

### 14. Flip between work and social cards on someone else's profile (if public)
When you open a user, you see two cards and can flip between them, if that user has made the social card public. Detailed UI/UX comes later.
- Quote: [37:51] "you should be able to flip between kind of their work profile and social profile when you click on a user, if the user obviously has that public. So when I click on a user, I can see like visually two cards and obviously that's a bit for the UIux, but we'll deal with that later and I can flip through them."

### 15. Social card is editable, with per-item public/private control
Users edit the social card the same way as the normal profile: delete items, and choose what is public. They also decide how the social card is shown to the public.
- Quotes:
  - [32:57] "You can adjust, edit your social card as you can do with your normal profile. Right. So you can delete, you can choose what stuff makes public, what stuff doesn't make public."
  - [32:57] "you should be able to decide, you know, how your social card gets viewed to the public."

### 16. Social profile is inactive at signup; user completes it and then posts it
New users do not have an active social profile. It is pre-filled from onboarding answers, and the user finishes it and publishes ("posts") it. He mentioned "premiums" after that, to deal with later. Build the socials first.
- Quotes:
  - [39:23] "to start with, the user doesn't have their social profile active. So when they come in, you know, they would actually have to, you know, finish it up. Obviously we have some of the details that they filled in from the onboarding flow and then they fill it on and then they post it."
  - [39:56] "But that's after that they have, you know, the, the, you know, the premiums. So we'll deal with that later. The point is, you know, let's build that out first, the socials."

### 17. Keep it simple for older, less tech-savvy users
Many potential users are older and used to in-person networking, so everything must be simple to reach. Settings should show this in a clear format.
- Quotes: [15:47] "having that on the settings in kind of a clear format would be useful, especially because a lot of the potential users here could be, you know, from the older generations." / [16:34] "maybe they don't know how to use tech very well, you know, and they're used to networking in person. So making it nice and simple to reach everything is very important."

---

## E. Settings

### 18. One place in settings to see and control your preferences across the platform
- Quote: [32:57] "on your settings, you should be able to view your preferences across the board, across the platform."

### 19. Show location on sessions and devices
He likes the sessions/devices list and wants a location on each entry (e.g. "Chrome on Mac OS ... Chrome on Linux").
- Quotes: [10:36] "I like the sessions and devices. I like that. But also perhaps useful to if we can place the location, you know, the locations." / [11:27] "You see Chrome on Mac OS for example, this device Chrome on Linux, see the location that'll be useful as well."

### 20. Explain how "Build my export" (Privacy and data) works
- Quote: [18:38] "if you go on your profile and you click privacy and data and it says build my export, how are you guys planning on making that work?"
- Reply: Rohit [19:12] the export will include whatever personal data is held, including what the Pantara Live agent collects or infers about the user. Kirill: [19:45] "Okay. Okay."

---

## F. Verification / KYC (settings > verification)

### 21. Verification needs document upload, not just a text box
Settings > verification (company check: "confirms the company exists", investor check) is only a text box on his test account. He asked whether the back end exists and wants document attachment.
- Quotes:
  - [11:27] "You know we have company check confirms the company exists and investor check. So does like is the backend for this bill, yeah or no? Because this is part of profile backend. Like you can you attach documents here? Because at the moment for me it's just a text box."
  - [12:37] "So it's just a text box at the moment. ... it's worth having a think, you know if you can attach documents here, right."

### 22. Connect KYC to a third-party provider and store the data safely
- Quote: [12:37] "all of this KYC information and check needs to be connected in the back end probably to like a third party provider. But you know, we'll get into that and also find a way how we can store this data in a safe manner."
- Reply: Rohit [13:18] they need to decide what documents are needed, where to store them, and to encrypt them ("So these handled very carefully"). Kirill [13:40] "Exactly. Okay, okay, I'm glad." **The provider and document list are still open.**

---

## G. Signup, login and onboarding

### 23. Unique username/handle, separate from email, with an availability check
He wants users to choose a unique profile name/tag during signup and check that it is available, rather than using the email as the username. Email is not always something people want shown. The dev team said a unique "handle" already exists and that they may rename "username" to "handle" to avoid confusion.
- Quotes:
  - [21:16] "before the user makes an account, obviously they input their, I don't know, their tag for the username, see if it's available. ... Did you guys do that in terms of usernames and making sure that you can't take a username there?"
  - [21:47] "Well, what I think is better is someone actually has like a profile name. I think that's very important. I think having email as your."
  - [22:13] "So the email and password is for the account and then how it's displayed. You know, on society."
  - [22:54] "I don't think everyone would necessarily want to view kind of the email necessarily is that."
- Reply: Rohit [21:44] "Yeah, Email is the username." Then developer [21:57] a unique constraint shows that the name is taken. Rohit [22:29] "There is a concept of handle which is a unique constraint other than the email. So that's already handled." Developer [22:45] "maybe we need to change the username to handle. So user will not confuse here." Kirill [22:09] "Perfect, perfect."

### 24. Onboarding question flow after signup; Kirill will send the questions and their order
After signup, the user answers a set of questions useful across the platform, for both company and personal accounts. Examples: interests, types of jobs they like, why they are here, and later "how did you hear about us" (not needed now). The answers drive recommended places/societies and personalisation, and some feed the social card. Rohit proposed a "getting started" wizard. Kirill will send the question list and its order, to be plugged into the back end.
- Quotes:
  - [22:54] "now for the onboarding flow, there should be several questions that get asked that obviously extremely useful later on for the entire platform, both for company and for personal profile."
  - [24:21] "when you first on Board. There should be recommended places, there should be recommended societies. It's basically for converting users more personalized approach and also to basically get the most out of the user. So this could include, you know, their interests, what, you know, type of jobs they like, why they here, et cetera. Maybe later on we'll even include how they heard about us like other companies. But for now that's not important. But in terms of a list of questions to ask, I'll send that to you guys and that should be part of the onboarding flow."
  - [25:02] "That's something that's very key now."
  - [32:13] "I will send you guys a list of questions that should be part of the onboarding flow and the order for them. So that's something they should plug in to the back end."
  - [39:23] "some of these questions you can have on the onboarding flow as well, which is why I said, I'll send you guys some kind of ideas for that."
  - [39:56] "And I'll send, like I said, the onboarding questions that I think would be useful to have."
  - [20:25] "what I didn't see here on the document that you guys sent for week one is the onboarding flow."
- Reply: Rohit [23:29]/[23:51] a wizard-like "getting started" screen after "Join Pantara". Rohit [24:11] "We can build the necessary questions. You can, you know, tell us we can integrate there." Rohit [20:54] offered to provide the whole current flow. **Waiting on Kirill for the questions.**

### 25. Terms and consent
He asked to see the terms and consent screen. The dev team said it currently shows AI-generated terms, and proposed a modal with a checkbox using the client's real terms. Kirill: "noted".
- Quote: [25:02] "Terms and consent. Could you show me the terms and consent and how that currently looks like?" / [25:43] "Okay? Okay. Okay. Okay, noted."
- Reply: Rohit [25:21] "Generated AI, generated terms and condition." Developer [25:25] "You can just share your terms and conditions. We will upgrade and you will design this UI in a form of that model which have a checkbox". **Waiting on the client for the real terms text.**

### 26. Two-factor authenticator must actually work
- Quote: [25:43] "So for the extra sign in step using an authenticator. What is the authenticator here?" / [26:03] "Google. Yeah. And that works now?"
- Reply: Rohit [26:01] "Any Google authenticator."

### 27. Email change must fully work, so the old email and old password stop working
- Quote: [26:14] "And when someone changed the email that fully. That, that fully works as well. So there's no bugs in regards to the old email still working, the old password still working."
- Reply: Rohit [26:28] they will use Resend ("recent email service") and need API keys. Once those are in place, "this sign up resetting everything works smooth".

### 28. Sign in with Google, Outlook and similar providers
- Quote: [26:56] "Okay, so any type and it works across Google, Outlook and this type of stuff as well." / [27:23] "Yeah, yeah, for sign in."
- Reply: Rohit [27:24] OAuth needs client keys, or they could use Clerk, which covers "Microsoft and Google, Facebook, Twitter and all". Developer [27:51] "no need to worry about it." **The provider choice (own OAuth or Clerk) must be reported to Kirill and Jamie under item 29.**

---

## H. Third-party services, infra and process

### 29. Send Kirill and Jamie, in the group/dev chat, every third-party service and API you choose, as you go
This was repeated several times. It covers email (Resend), OAuth/Clerk, the authenticator, back-end and data handling, backups, onboarding, KYC provider, etc. Also send any questions or double-checks in the chat.
- Quotes:
  - [26:56] "By the way for all of these things just send them to me for these choices that you guys make in regards to, I don't know, the email and other APIs just send those to me in the chat. So me and Jamie are aware."
  - [27:57] "if you guys have any questions or anything that you want to double check, just send them in the chat whenever for this exact purpose. So we all know and we're on the same page for this stuff."
  - [29:24] "for all these services guys, just please send the list as you guys go. And as you guys use certain services for backend, for data handling, you know, for the onboarding, the authenticator, you know, like for all of the stuff, just send the names in the group chat."
  - [33:43] "So just send me the names of like kind of the third party and we'll kind of get more into it as the flow progresses"
- Reply: developer [29:46] they use internal accounts now and will need the client's accounts for production, and "will share those information".

### 30. Apply early for third-party integrations that need approval (email, Meta Business, inbox)
Integrations for the inbox and similar features (email, Meta Business) have approval processes of about one to two weeks or more, so submit the applications now even if the build comes later.
- Quotes:
  - [30:24] "for integrations like for example for the inbox and some of the other elements that require third party integrations ... whether that's for example for emails or meta business and this type of stuff, the application process takes like I believe a week or two. So it's just something worth doing at the moment"
  - [31:45] "I'm just saying, you know, just to submit or make, submit an application for some of these and that's it. And that's something worth doing early in case it takes like a few weeks to get approval."
- Reply: Rohit [32:04] "Agree on your point. ... why not do it early? Makes sense." **Agreed action.**

### 31. "Production grade setup" and backups: what they mean
He asked what "production grade setup" means and how often data is backed up.
- Quotes: [27:57] "When you guys say the product runs in a production grade setup, what does that mean exactly?" / [28:46] "And how regularly is the data backed up?"
- Reply: Rohit [28:35] scalable, multiple individually auto-scaled services. Rohit [28:52] Render's distributed services, with an optional secondary backup (e.g. AWS RDS). Developer [29:15] "Ideally we take 24 hours, but if you prefer more frequent we can. But it comes up with the cost too." Kirill did not choose a frequency. He asked to have the services listed (item 29).

### 32. Agreed process: send small feedback in chat before calls
Smat asked for this. Kirill agreed.
- Quote: [41:28] "Okay, perfect. That works."
- Context: Smat [40:53]/[41:06] asked him to send minor feedback in the chat before calls, so it gets fixed beforehand and calls cover only major items.

### 33. Contract: Kirill will get back on it
- Quote: [43:34] "Yeah, I know legal. Legal is taking that time ... So I'll try get back today, tomorrow with that and then hopefully we can get that going."
- Context: Smat [43:26] asked him to "revert back on the contract asap, since, you know, we already started on the development."

---

## I. Decomposition engine and templates

### 34. How to build base templates for the decomposition engine
The client has no templates to give. Build base templates as the **minimum requirements** for a business type (e.g. a restaurant needs land, bought or rented, and chefs). The engine then asks follow-up questions (how many chefs? rent or buy?) and tailors the template to the user. When the user confirms ("I'm happy with this, let's send off"), save the result as a template, so the system evolves over time. For the defaults, have AI agents produce a large set of minimum requirements per business type, decompose them into bricks and brick types, and treat these as base templates that will change through back-and-forth with users.
- Quotes:
  - [34:19] "Not really. Not really, to be honest. ... it really depends on what the user says. Because keep in mind, it's like a back and forth conversation for the user. So, you know, when you guys basically make a standard template, you know, like I said, I don't know, I want to build a restaurant, right? What does that at the very minimum include?"
  - [34:54] "And that's how you guys should basically design the templates, the base templates, right? So what is making a restaurant at a base requirement? So that requires, for example, the land, acquisition of land or the renting of the land, that requires, you know, certain chefs. Right? But then you can prompt questions, for example, like how many chefs would you like? Would you like to rent? ... And then after the user says, okay, I'm happy with this, let's send off, that's saved as a template. So there's more. The, the system kind of evolves over time."
  - [35:34] "it's a very different kind of experience for different users. You see what I mean? Because it requires questions, it's very abstract."
  - [36:34] "for the default ones, you guys should just use it and maybe prompt your agents to make a large set of minimum requirements to make a business and then decompose that into bricks and their Brick types. And then that can be a base template, but expect it to change, obviously, as the user prompts it back and forth."
- Reply: developer [37:17] "Okay, we'll go that way."

### 35. Decomposition engine is the hardest and most important part; SEO/GEO templates are simpler
SEO/GEO also needs templates, but these are objective. Example: analytics shows "lack of visibility in Brazil", which maps to a distribution template, and the engine then proposes solutions using the financials in attached documents.
- Quotes:
  - [35:51] "the decomposition engine is the main part, which is why it's difficult. The other elements are easier ... So the SEO and geo, for example, which also needs templates because that's how it offers solutions, is a lot more straightforward because the SEO and geo, right, you have analytics, for example, lack of visibility in Brazil, for example, right? That's an objective distribution template. And then it can go, okay, I can see that you have, I don't know, X financials in the documents attached. I can propose you X, Y, Z."
  - [36:34] "So the decomposition engine is the most difficult part."

---

## J. Things he said to defer or not do now
- Landing page / front-end polish: later (item 1). Front-end work should still start early (item 5).
- Settings "preferences": useful, but how they show up in the platform is "something for the future for backend" ([10:36]).
- "How did you hear about us" onboarding question: "for now that's not important" ([24:21]).
- Premium tiers for social profiles: "we'll deal with that later" ([39:56]).
- Card flip UI details: "a bit for the UIux, but we'll deal with that later" ([37:51]).
- Third-party "verified" Trust Score source: parked ("let's stick to the profiles and for now", [08:35]).
- iOS: not needed in parallel; web first (item 4).

## K. Things Kirill owes the team
1. The onboarding question list and its order (items 24 and 16).
2. The Synergy factors (item 8).
3. A screenshot of his logged-out page, posted in "Pantera dev" chat ([02:37], [03:18]). He also said he would send "this type of stuff" for the record page ([17:35]) and the verification screen ([12:14]).
4. The real Terms and Conditions text (item 25; the dev team asked, he said "noted").
5. A reply on the contract "today, tomorrow" (item 33).
6. Possibly a UI/UX person from him and Jamie (item 5).

---

## Unclear / needs confirming
1. **The 12 fields on "Meet Pantara" (item 2).** His question was never answered. Confirm whether they should match the brick types in the marketplace and the client's preview.
2. **"Verified" / "people verified" in the Trust Score (item 11).** Neither side defined where third-party verification comes from. Ask Kirill what he wants it to mean (references, counterparties confirming completed bricks, KYC?) or propose a definition.
3. **Synergy factors (item 8).** Undefined until he sends them. Also confirm what "mutuals" means (shared connections? shared societies?).
4. **Trust Score over time (item 9).** Confirm whether he wants a history chart, a change log of score events, or both.
5. **Social card public/private granularity (items 10, 14, 15).** Is it per field, per card, or both? Is there one global "make social card public" switch?
6. **"Premiums" (item 16, [39:56]).** It is unclear whether publishing or using the social profile is a paid/premium feature.
7. **Society/places recommendations from onboarding (item 24).** These need the question list first. Confirm whether recommendations are expected in this phase or only data capture.
8. **KYC/verification provider and document list (items 21, 22).** No provider was chosen. Confirm the provider, the required documents per account type (company check, investor check), and the retention/encryption rules.
9. **Backup frequency (item 31).** The developer offered 24-hourly, with more frequent backups at extra cost. Kirill did not choose. Confirm the frequency and whether he wants a secondary backup (e.g. AWS RDS).
10. **OAuth approach (item 28).** Own OAuth client keys or Clerk. Which providers exactly (Google, Microsoft/Outlook, others)? Report the choice per item 29.
11. **Front-end start date (item 5).** Smat first said mid-week three, then offered week two. Kirill said "that's good" without fixing a date. Confirm.
12. **Export contents (item 20).** Rohit's answer (agent-collected and inferred data) was accepted with "Okay". Confirm the format and whether inferred data and Pantara Live agent data must be included, given the GDPR implications.
13. **"Your record" / "we keep completed work" wording (items 7, 20).** He called it "not a very low friction". Confirm whether he wants the copy shortened now or only in the UI rerun.
14. **Transcription artefacts.** "Pantera Life" vs "Pantera Live" (likely the same: Pantara Live). "the Post app and Terra test" and "the poster, the harbor Mint labs" are probably his test account names (Harbor Mint Labs?). "you go to the wire" ([07:41]) may be a page name in the app. Check these against the recording if they matter.
