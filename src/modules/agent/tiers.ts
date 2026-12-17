// What the agent may do with each act (design/29 §Tiers). One file, so the policy is read and reviewed in one place; the contract test
// checks every act is here. read: a query, run at once. draft: runs at once, seen only by the company, undone by another draft. commit:
// a proposal card the member confirms. money: a card that restates the amount and who gets it, held to confirm, never two in one turn
// (money, anything a company cannot take back, every delete). never: the agent links to the screen; the reason says why.
export type Tier = "draft" | "commit" | "money";
export type Never = { never: string };

const AUTH = "Sign-in and credentials are typed by the person on their own screen, never through a conversation.";
const SESSION = "Session plumbing, not something to ask for.";
const OPERATOR = "Operator work is done in the console, where every decision is the operator's own.";
const PAYING = "Paying for a plan goes through checkout, on its own screen.";
const FILES = "A file is picked on its own screen (attachments in the conversation come later).";
const SELF = "The conversation is this agent; it does not call itself.";
const IDENTITY = "Identity documents are added and checked on their own screen.";
const CONSENT = "Terms and consent are the person's own choice, made on their own screen.";
const STAFF = "Pantara AI never takes on, lets go of or changes the role of anyone on the team; that is the owner's own, on Team.";

export const TIERS: Record<string, Tier | Never> = {
  // accounts: the person, not the company. The profile and display settings may be changed; credentials never.
  "accounts.acceptTerms": { never: CONSENT }, "accounts.setConsent": { never: CONSENT },
  "accounts.addSocialLink": "commit", "accounts.removeSocialLink": "commit",
  "accounts.updateProfile": "commit", "accounts.setPicture": "commit", "accounts.updateSettings": "commit", "accounts.savePreferences": "commit", "accounts.setBestQuality": "commit",
  "accounts.saveSocialCard": "draft", "accounts.postSocialCard": "commit",
  // Pantara Life (Checklist 82-83): the person's own card; asking someone for an introduction is theirs to send, on the card itself
  "accounts.answerLife": "draft", "accounts.saveLife": "commit", "accounts.draftLife": "draft", "accounts.setCofounding": "commit",
  "accounts.askIntro": { never: "An introduction request is sent by the person from the other person's card, never by the AI." },
  "accounts.requestExport": "commit",
  // sign-up links (client checklist, item 81): the links and the drafted card are the person's own; the LinkedIn name and photo come with signing in
  "accounts.saveLinks": "commit", "accounts.draftWorkCard": "draft", "accounts.decideImportedLine": "commit",
  "accounts.takeProviderProfile": { never: AUTH },
  "accounts.requestDeletion": { never: "Closing an account is done by the person on Settings, with their password." },
  "accounts.cancelDeletion": { never: AUTH },
  "accounts.changeEmail": { never: AUTH }, "accounts.cancelEmailChange": { never: AUTH }, "accounts.confirmEmailChange": { never: AUTH },
  "accounts.resendEmailChange": { never: AUTH }, "accounts.undoEmailChange": { never: AUTH }, "accounts.correctEmail": { never: AUTH },
  "accounts.changePassword": { never: AUTH }, "accounts.requestReset": { never: AUTH }, "accounts.resetPassword": { never: AUTH },
  "accounts.enable2fa": { never: AUTH }, "accounts.confirm2fa": { never: AUTH }, "accounts.disable2fa": { never: AUTH },
  "accounts.regenerateRecoveryCodes": { never: AUTH },
  "companies.setModelKey": { never: AUTH }, "companies.removeModelKey": { never: AUTH },
  "accounts.connectLogin": { never: AUTH }, "accounts.disconnectLogin": { never: AUTH },
  // the Studio drafts a mail (gmail_send) and the member's own press on its card sends it (client chat 2026-12-02)
  "connectors.connectGoogle": { never: AUTH }, "connectors.disconnectGoogle": { never: AUTH }, "connectors.sendMail": { never: "A mail is sent only by the member's press on its draft card." },
  "connectors.setPrefs": { never: "What Pantara AI may read is the member's own choice, made in Settings or the Connectors menu." }, "connectors.allowRead": { never: "Only the member's press on an Allow card lets Pantara AI read an app it asks about." },
  "connectors.connectX": { never: AUTH }, "connectors.disconnectX": { never: AUTH }, "connectors.postX": { never: "An X post goes out only by the member's press on its draft card." },
  "connectors.sendXDm": { never: "An X message is sent only by the member's press on its draft card." },
  "connectors.connectWhatsApp": { never: AUTH }, "connectors.disconnectWhatsApp": { never: AUTH },
  "connectors.sendWhatsApp": { never: "A WhatsApp message is sent only by the member's press on its draft card." },
  "connectors.linkTelegram": { never: AUTH }, "connectors.disconnectTelegram": { never: AUTH }, "connectors.sendTelegram": { never: "A Telegram message is sent only by the member's press on its draft card." },
  "connectors.saveToDrive": "draft", "connectors.editDoc": "draft", "connectors.writeDoc": { never: "A Doc is written only by the member's own Save in the side panel's editor." }, // the member's own Drive, run only on their latest words (client chat 2026-12-02)
  "accounts.join": { never: AUTH }, "accounts.signIn": { never: AUTH }, "accounts.signInSecond": { never: AUTH },
  "accounts.signInWithProvider": { never: AUTH }, "accounts.signInWithRecovery": { never: AUTH },
  "accounts.verifyEmail": { never: AUTH }, "accounts.resendCode": { never: AUTH },
  "accounts.signOut": { never: SESSION }, "accounts.endSession": { never: SESSION }, "accounts.endOtherSessions": { never: AUTH },
  "accounts.setSessionPlace": { never: SESSION }, "accounts.clearSessionPlace": { never: SESSION }, "accounts.dismissMoved": { never: SESSION },
  "accounts.switchCompany": { never: "A conversation belongs to one company; switch on the bar and start one there." },
  "accounts.finishOnboarding": { never: "Onboarding is its own short flow." }, "accounts.seeTour": { never: "The tour marks itself seen when it offers itself." },

  // operator acts, wherever they live
  "admin.activateSubscription": { never: OPERATOR }, "admin.clearFault": { never: OPERATOR }, "admin.decideAppeal": { never: OPERATOR },
  "admin.decideReport": { never: OPERATOR }, "admin.makeInviteLink": { never: OPERATOR }, "admin.markFaultSeen": { never: OPERATOR },
  "admin.revokeInviteLink": { never: OPERATOR }, "admin.setMemberState": { never: OPERATOR }, "admin.setPersonState": { never: OPERATOR }, "admin.setPlatformText": { never: OPERATOR }, "admin.setStudioTools": { never: OPERATOR },
  "admin.takeReport": { never: OPERATOR }, "admin.transferRoom": { never: OPERATOR },
  "money.confirmReceipt": { never: OPERATOR }, "money.confirmExtraReceipt": { never: OPERATOR }, "money.decideDispute": { never: OPERATOR }, "money.dismissLate": { never: OPERATOR },
  "money.receiveLate": { never: OPERATOR }, "money.recordOwedPaid": { never: OPERATOR }, "money.voidOwed": { never: OPERATOR }, "money.recordPayout": { never: OPERATOR }, "money.recordRefund": { never: OPERATOR }, "money.recordStrayRefund": { never: OPERATOR },
  "money.recordRelease": { never: OPERATOR }, "premium.updatePlan": { never: OPERATOR }, "studio.templateFromPlan": { never: OPERATOR }, "studio.editTemplate": { never: OPERATOR },
  "support.close": { never: OPERATOR }, "support.reply": { never: OPERATOR }, "verification.recordResult": { never: OPERATOR },

  "assistant.ask": { never: SELF }, "assistant.help": { never: SELF }, "agent.say": { never: SELF }, "agent.noteFounder": { never: "The Studio keeps the founder's own words in the business memory on each message (Checklist 26), never through a tool" }, "agent.remember": { never: "The Studio saves a memory through memory_save, the person's own and seen in Settings; it is never a card." }, "agent.forgetMemory": { never: SELF }, "agent.setMemory": { never: SELF }, "agent.setStyle": { never: SELF }, "agent.transcribe": { never: "The microphone is the member's own button on the screen; there is nothing to ask for." }, "agent.openJob": { never: "Opening a conversation is the screen's own step, not a request to make in one." }, "agent.openProject": { never: "Opening a conversation is the screen's own step, not a request to make in one." }, "agent.pin": { never: "Pinning is the member's own tidy-up of their sidebar, not a request to make in a conversation." }, "agent.renameThread": { never: "Naming a conversation is the member's own tidy-up of their sidebar." }, "agent.switchBranch": { never: "Switching to another version of a message is the member's own ‹ › under it, not a request to make in a conversation." }, "agent.deleteThread": { never: "Deleting a conversation is the member's own tidy-up of their sidebar, from its ⋯ menu; one deleted from inside itself would have nowhere to say it was done." },
  "faucet.claim": { never: "The test faucet is a page of its own, for test money only." },

  // companies
  "companies.create": "commit", "companies.updateCompany": "commit", "companies.setFields": "commit", "companies.setIndustries": "commit", "companies.fillIndustryFromCodes": "commit", "companies.changeHandle": "commit",
  // Pantara AI never takes on or lets go of staff (Checklist Part 5 item 62.4; core/agent/guard.ts STAFF): Team is the owner's own screen
  "companies.inviteMember": { never: STAFF }, "companies.withdrawInvite": "commit", "companies.acceptInvite": "commit",
  "companies.requestToJoin": "commit", "companies.decideJoinRequest": { never: STAFF },
  "companies.changeRole": { never: STAFF }, "companies.removeMember": { never: STAFF }, "companies.transferOwnership": "money", "companies.leave": "money",
  "companies.decideIndustryProposal": { never: OPERATOR },

  "directory.shortlist": "draft", "directory.unshortlist": "draft",

  // the feed is public: everything visible is a commit
  "feed.post": "commit", "feed.reply": "commit", "feed.quote": "commit", "feed.edit": "commit", "feed.offer": "commit", "feed.report": "commit",
  "feed.like": "commit", "feed.unlike": "commit", "feed.follow": "commit", "feed.unfollow": "commit",
  "feed.delete": "money",

  // jobs: drafts and the company's own lists are drafts; what another company sees is a commit; what binds money or ends work is money
  "jobs.saveDraft": "draft", "jobs.saveJob": "draft", "jobs.unsaveJob": "draft", "jobs.saveSearch": "draft", "jobs.saveTemplate": "draft",
  "jobs.look": "draft", "projects.lookBrick": "draft", "jobs.setPipeline": "commit", "jobs.rateRaise": "commit", "jobs.reportRaise": { never: "A report against a raise is the investor's own, made on the raise's page." },
  "jobs.post": "commit", "jobs.postFromTemplate": "commit", "jobs.repost": "commit", "jobs.edit": "commit",
  "jobs.invite": "commit", "jobs.ask": "commit", "jobs.answer": "commit",
  // routing (Checklist 49-51) and suppliers brought in (Checklist 55): who is offered work is seen by others, so it is confirmed; a mail goes to an address
  "jobs.reroute": "commit", "jobs.setRouting": "commit", "jobs.setWorksIn": "commit", "jobs.takeForTeam": "commit", "jobs.teamDone": "commit", "jobs.inviteSupplier": "commit",
  "jobs.claimSupplier": { never: "A supplier takes up an invitation from the link in their own email, on its own screen." },
  "jobs.askChange": "commit", "jobs.decideChange": "commit", "jobs.withdrawChange": "commit", // a taken job's terms, both sides agreeing (Checklist 14)
  "jobs.counterOffer": "commit", "jobs.withdrawCounterOffer": "commit", "jobs.respondToInvitation": "commit",
  "jobs.deliver": "commit", "jobs.tickCriterion": "commit", "jobs.setAccess": "commit", // the access a worker needs, said given (Checklist 52)
  "jobs.proposeHandOn": "commit", "jobs.respondToHandOn": "commit", "jobs.decideHandOn": "commit", "jobs.withdrawHandOn": "commit",
  "jobs.accept": "money", "jobs.pickWinner": "money", "jobs.enter": "commit", "jobs.withdrawEntry": "commit", "jobs.decideCounterOffer": "money", "jobs.confirm": "money", "jobs.dispute": "money",
  "jobs.handBack": "money", "jobs.takeBack": "money", "jobs.cancel": "money", "jobs.cancelTogether": "money", "jobs.withdraw": "money",
  "jobs.deleteDraft": "money", "jobs.deleteSearch": "money", "jobs.deleteTemplate": "money",

  "messages.read": "draft", "messages.archive": "draft", "messages.mute": "draft",
  "messages.bookCall": "commit", "messages.answerCall": "commit", "messages.cancelCall": "commit", "messages.release": "commit",
  "messages.dismiss": "money", // a held message dismissed is never delivered: it cannot be taken back
  "messages.open": "commit", "messages.send": "commit", "messages.toJob": "commit", "messages.respondToRequest": "commit", "messages.report": "commit",

  "moderation.appeal": "commit", "moderation.reportCompany": "commit",

  // money the company moves
  "money.fundHold": "money", "money.fundExtra": "money", "money.addBonus": "money", "money.dropExtra": "money", "money.markSent": "money", "money.unmarkSent": "money", "money.requestPayout": "money",
  "money.escrowFunded": "money", "money.escrowTerms": "money", "money.removePayoutDestination": "money",
  "money.makePaymentLink": "money", "money.endPaymentLink": "money", "money.openSelling": { never: "Card payments are set up on Payment links, on Stripe's own pages, never through a conversation." },
  "money.connectStripe": { never: "Stripe is set up on Money, never through a conversation." }, "money.checkStripe": { never: "Stripe is set up on Money, never through a conversation." },
  "money.addPayoutDestination": { never: "Bank details are typed on Money, never through a conversation." },

  // Synergy (Checklist 89-95, design/59): adding someone and introducing two companies reach other people, so they are proposals; a mark
  // is the company's own; revealing a private link shows the plan to another company, so the owner confirms it; the map is the operator's
  "synergy.addSomeone": "commit", "synergy.removeAdded": "commit", "synergy.markLink": "draft", "synergy.reveal": "commit", "synergy.introduce": "commit",
  "synergy.setFactor": { never: OPERATOR }, "synergy.setSupply": { never: OPERATOR }, "synergy.setComplement": { never: OPERATOR }, "synergy.setNeed": { never: OPERATOR },
  "network.askIntroduction": "commit", "network.setAvailability": "commit", "network.scan": "draft", "network.watchScans": "commit",
  "notifications.read": "draft", "notifications.readAll": "draft", "notifications.setPref": "commit", "notifications.setPrefAll": "commit",
  "pairs.openTo": "commit",
  "premium.subscribe": { never: PAYING }, "premium.cancel": { never: PAYING },
  "premium.subscribeInvestor": { never: PAYING }, "premium.cancelInvestor": { never: PAYING }, "premium.showInvestorBadge": "commit", "premium.setBadgeShown": "commit", "premium.setAutoTopUp": { never: "Whether credits are topped up automatically is the owner's own choice, under Credits on the Plans page." },
  "prices.saveView": "draft", "prices.setAlert": "commit", "prices.removeAlert": "commit", "prices.deleteView": "money",

  "projects.create": "commit", "projects.updateBrief": "commit", "projects.fromPlan": "commit", "projects.fromPieces": "commit", "projects.addJob": "commit", "projects.removeJob": "commit", "projects.reorder": "commit",
  "projects.setDependency": "commit", "projects.removeDependency": "commit", "projects.addSold": "commit", "projects.removeSold": "commit", "projects.inviteCompany": "commit", "projects.respondToInvite": "commit", "projects.repriceJobs": "commit", "projects.addDocument": "commit", "projects.removeDocument": "money",
  "projects.proposeVentureBrief": "draft", "projects.setInstructions": { never: "The instructions Pantara AI follows in a project are written by its owner on the project page, never by the AI itself." }, "projects.fillVentureBrief": { never: "Filling the brief from the project is a button on the project page, with its price on it; in a conversation a change is proposed with projects_proposeVentureBrief." }, "projects.editVentureBrief": "commit", "projects.decideVentureBrief": "commit", "projects.delete": "money",
  // budget pots (Checklist 45): a pot is the owner's limit, confirmed on a card; how far managers may go is the owner's own, on the project page
  "agent.keepNotes": { never: "The Studio keeps the owner's own words in the business memory on each message (Checklist 51), never the model." }, "agent.correctNote": "commit", "agent.deleteNote": "money", "agent.correctFact": "commit", "agent.deleteFact": "money",
  "projects.setPlan": "commit", "projects.newPlan": "commit", "studio.doIdea": "commit", "studio.dismissIdea": "commit",
  "projects.setPot": "commit", "projects.removePot": "money", "projects.undoPotChange": "commit", "projects.keepPot": "commit", "projects.dismissSwitchIdea": "commit",
  "projects.setEstimates": "commit", "projects.setPlanResult": "commit", // Money & profit (Checklist 42, 66): the owner's estimates and what a plan brought in
  "projects.setBriefs": "commit", "projects.setAlert": "commit", // briefs and alerts (Checklist 38): the owner's switches, a proposal the owner confirms
  "agent.undoAiAction": { never: "Undo is the owner's own press on Pantara AI's log, on the project page." }, // Checklist Part 5 item 62
  "projects.setRepeatPosting": { never: "Whether a repeating plan posts its jobs on its own is the owner's own switch, on the plan's page (Checklist Part 5 item 58.2)." },
  "projects.setRule": "commit", "projects.switchRule": "commit", "projects.removeRule": "commit", "projects.putOffRuleWork": "commit", "projects.undoRuleChange": "commit", // Rules (Checklist 7-10): a proposal the owner confirms
  // project roles (Checklist 96-97): who is on a project and in what part is the owner's and managers' to say; closing, handing over and
  // sharing are the owner's own, on the project page
  "projects.addPerson": "commit", "projects.removePerson": "commit", "projects.handBrick": "commit", "projects.unhandBrick": "commit", "projects.editBrick": "commit",
  "projects.suggestJob": "commit", "projects.decideSuggestion": "commit", "projects.comment": "commit",
  "projects.share": { never: "What a viewer or an invited company may read is the owner's own choice, made on the project page." },
  "projects.handOver": { never: "Handing a project over is the owner's own decision, made on the project page." },
  "projects.close": { never: "Closing a project is the owner's own decision, made on the project page." }, "projects.reopen": { never: "Opening a closed project again is the owner's own decision, made on the project page." },
  "projects.setManagerLimit": { never: "How far managers may set pots is the owner's own choice, made on the project page." }, // a proposal changes nothing until the owner says yes (design/39)

  "race.optIn": "commit", "race.optOut": "commit",

  // the record is public: every change to it is a commit; taking something off it for good is money
  "records.setHeadline": "commit", "records.setSections": "commit", "records.setVisibility": "commit", "records.setScoreAudience": "commit",
  "records.setScoreDetail": "commit", "records.toggleViewers": "commit", "records.pinJob": "commit", "records.unpinJob": "commit",
  "records.hideJob": "commit", "records.unhideJob": "commit", "records.attachPersonalProfile": "commit",
  "records.setWorkCard": "commit", "records.addOffer": "commit", "records.removeOffer": "commit", // the work card (Checklist 78-79)
  "records.declareLicence": "commit", "records.confirmLicence": "commit", "records.makeCredential": "commit",
  "records.revokeCredential": "money", "records.removeDocument": "money", "records.removeImage": "money",
  "records.uploadDocument": { never: FILES }, "records.uploadImage": { never: FILES }, "jobs.attachRaiseDocument": { never: FILES }, "jobs.removeRaiseDocument": "commit",

  "outcomes.setAccountsConsent": { never: "Whether a company's accounts join the outcomes library is the owner's own choice, made in Settings." }, "outcomes.share": "commit", "outcomes.stopSharing": "commit", // Checklist 72, 74
  "projects.allowCopy": "commit", "projects.copyPlan": "commit", // Checklist 73: a proposal the owner confirms
  "api.createKey": { never: "An API key is made by the owner on the API page and shown once there." }, "api.revokeKey": "money", "api.sendWork": { never: "Work comes in through the API with a key; in a conversation a job is posted with the Studio." }, // Checklist 75

  "seo.scan": "commit", "seo.postProposed": "commit", "seo.watchSite": "commit", "seo.businessCheck": "commit",
  "seo.setBrands": "commit", "seo.addPrompt": "commit", "seo.editPrompt": "commit", "seo.retirePrompt": "commit", "seo.runAnswers": "commit", "seo.createBrandProject": "commit", "seo.markDone": "commit", "seo.trackCompetitor": "commit", "seo.setFacts": "commit", "seo.shareRun": "commit", "seo.unshareRun": "commit", "seo.setWeekly": "commit", "seo.syncGoogleData": "commit",
  "seo.connectGoogleData": { never: AUTH }, "seo.disconnectGoogleData": { never: AUTH }, "seo.chooseGoogleData": { never: "The site and property are picked on the First-party tab from the list Google gives." },

  "societies.create": "commit", "societies.apply": "commit", "societies.post": "commit", "societies.vote": "commit",
  "societies.inviteCompany": "commit", "societies.decideApplication": "commit", "societies.declineInvite": "commit",
  "societies.setDoor": "commit", "societies.readmit": "commit",
  "societies.leave": "money", "societies.removeMember": "money", "societies.transferRunning": "money", "societies.setRole": "money", // who may run the room, as companies.changeRole

  // the Studio: a plan is the company's own until posted
  // Contacts (design/42): Pantara's own records, seen by the company (a private one by its owner); nothing leaves Pantara from an act, a
  // reply is only logged. Linking names another company, a reply and a channel ask are said to someone, privacy changes who sees a contact:
  // the member confirms those. A delete or a merge cannot be taken back.
  "crm.add": "draft", "crm.edit": "draft", "crm.addHandle": "draft", "crm.mark": "draft", "crm.import": "draft", "crm.log": "draft",
  "crm.watch": "draft", "crm.unwatch": "draft", "crm.addTopic": "draft", "crm.removeTopic": "draft",
  "crm.link": "commit", "crm.reply": "commit", "crm.askChannel": "commit", "crm.privacy": "commit", "crm.remove": "money", "crm.removeHandle": "money", "crm.merge": "money",
  "studio.savePlan": "draft", "studio.editRows": "draft", "studio.addBrick": "draft", "studio.planFromDeals": "draft", "studio.makePiece": "draft", "studio.tailorPlan": "draft", "studio.saveAsTemplate": "draft",
  "studio.decompose": "commit", // metered: asked before credits are spent; answering its questions is that ask (user 2026-11-26) (the card no longer names them, client 2026-11-04)
  "studio.postRuleWork": "commit", "studio.postPlan": "commit", "studio.postAfterAi": "commit", "studio.decideGate": "commit", // a test result opens or keeps closed the rows after it
  "studio.runAiWork": "commit", // spends credits, as studio.decompose (client call 2026-11-07)
  "studio.quoteAiWork": "commit", "studio.runAiWorks": "commit", "studio.editAiWork": "commit", "studio.sizeAiChange": "commit", "studio.changeAiWork": "commit", "studio.setAiVersions": "commit", "studio.shareWork": "commit", "studio.unshareWork": "commit",
  "studio.editPiece": { never: "A piece's text is edited only by the member's own Save in the side panel's editor." },
  "studio.setBy": "draft", "studio.setRoute": "draft", /* where a brick is offered before it is posted (Checklist 51) */ "studio.markYours": "draft", "studio.setEconomics": "draft", /* the founder's own start-up figures on their plan (Checklist 28) */ /* the owner ticks their own job done (Checklist 23) */ "studio.fitBudget": "draft", // fitBudget scales estimates to the stated budget (2026-11-08)
  "studio.deletePlan": "money", "studio.deleteTemplate": "money",

  "support.openTicket": "commit",
  "verification.start": { never: IDENTITY }, "verification.attachDocument": { never: IDENTITY }, "verification.removeDocument": { never: IDENTITY },
  "vouches.confirm": "commit", "vouches.ignore": "commit", "vouches.withdraw": "commit",
  // claims and vouches (design/56): a line said about yourself is a draft only you see the mark of; a vouch carries the person's name and score
  "vouches.addClaim": "commit", "vouches.removeClaim": "money", "vouches.proveClaim": "commit", "vouches.reportClaim": "commit",
  "vouches.checkClaim": { never: OPERATOR },
  "vouches.confirmClaim": { never: "A vouch puts your own name and score behind a fact; you give it yourself, on the person's card." },
  "vouches.recommend": { never: "A recommendation is your own words with your name on it; you write it yourself, on the person's card." },
  "vouches.ask": "commit", "vouches.answerAsk": { never: "Answering an ask puts your name to a fact, or declines privately; you do it yourself, on the Vouches page." },
  "vouches.takeCorrection": "commit", "vouches.withdrawAsk": "commit",
};

export const tierOf = (act: string): Tier | Never | undefined => TIERS[act];
export const isNever = (t: Tier | Never | undefined): t is Never => typeof t === "object";
