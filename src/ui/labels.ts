// State words for every table a member sees, as nouns a person would say (GUIDELINES §6: state labels are nouns; design/15 item 5).
// Jobs have their own map in modules/jobs/schema (STATE_LABEL); holds in money/ui/HoldList. Everything else reads from here.
const WORDS: Record<string, Record<string, string>> = {
  hold: { pending: "Not funded", held: "Held", released: "Released", refunded: "Refunded", split: "Split", frozen: "Frozen by a dispute", cancelled: "Cancelled" },
  invoice: { draft: "Draft", issued: "Issued", paid: "Paid", void: "Void" },
  rail: { manual: "Bank transfer", stripe: "Card", usdc: "USDC" },
  category: { money: "Money", messages: "Messages", vouches: "Vouches", societies: "Societies", jobs: "Jobs", system: "System", security: "Security", network: "Network", wire: "Wire" },
  payout: { requested: "Requested", sent: "Sent", settled: "Settled", failed: "Failed" },
  plan: { pending: "Pending payment", active: "Active", past_due: "Payment overdue", cancelled: "Cancelled" },
  studio: { draft: "Draft", refused: "Refused", posted: "Posted" },
  offer: { proposed: "Proposed", accepted: "Accepted", refused: "Refused", withdrawn: "Withdrawn", superseded: "Replaced" },
  invitation: { sent: "Sent", accepted: "Accepted", declined: "Declined", withdrawn: "Withdrawn" },
  hand_on: { proposed: "Proposed", agreed: "Agreed", refused: "Refused", withdrawn: "Withdrawn" },
  check: { started: "Started", passed: "Passed", failed: "Failed", expired: "Expired" },
  vouch: { offered: "Offered", confirmed: "Confirmed", ignored: "Not taken up", withdrawn: "Withdrawn", superseded: "Replaced" },
  ticket: { open: "Open", answered: "Answered", closed: "Closed" },
  scan: { queued: "Queued", running: "Running", done: "Finished", failed: "Failed" },
  request: { open: "Open", accepted: "Accepted", declined: "Declined", expired: "Expired" },
  appeal: { open: "Open", in_review: "Being looked at", decided: "Decided" },
  report: { open: "Open", in_review: "Being looked at", decided: "Decided", appealed: "Appealed", appeal_decided: "Appeal decided" },
  decision: { upheld: "Upheld", dismissed: "Dismissed", overturned: "Overturned" },
  company: { active: "Active", restricted: "Restricted", suspended: "Suspended", removed: "Removed" },
  outbox: { queued: "Queued", sent: "Sent", failed: "Failed" },
  project: { forming: "Forming", running: "Under way", blocked: "Blocked", done: "Done" },
  project_job: { open: "Open", running: "Under way", blocked: "Blocked", done: "Done" },
  project_member: { invited: "Invited", joined: "Joined", left: "Left" },
  hold_prose: { pending: "not yet funded", held: "held", frozen: "frozen by a dispute", cancelled: "cancelled", released: "released", split: "split", refunded: "refunded" },
};

/** The word for a state, or the state itself with its first letter raised when no word is written for it. */
export function stateWord(family: keyof typeof WORDS | string, state: string | null | undefined): string {
  if (!state) return "";
  return WORDS[family]?.[state] ?? state.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}
