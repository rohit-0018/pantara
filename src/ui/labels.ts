// State words for every table a member sees, as nouns a person would say (GUIDELINES §6: state labels are nouns; design/15 item 5).
// Jobs have their own map in modules/jobs/schema (STATE_LABEL); holds in money/ui/HoldList. Everything else reads from here.
const WORDS: Record<string, Record<string, string>> = {
  hold: { pending: "Not funded", held: "Held", released: "Released", refunded: "Refunded", split: "Split", frozen: "Frozen by a dispute", cancelled: "Cancelled" },
  invoice: { draft: "Draft", issued: "Issued", paid: "Paid", void: "Void" },
  rail: { manual: "Bank transfer", stripe: "Card", usdc: "USDC" },
  category: { money: "Money", messages: "Messages", vouches: "Vouches", societies: "Societies", jobs: "Jobs", system: "System", security: "Security", prices: "Prices", records: "Record", ops: "Operator", network: "Network", wire: "Wire" },
  payout: { requested: "Requested", sent: "Sent", settled: "Settled", failed: "Failed" },
  plan: { pending: "Pending payment", active: "Active", past_due: "Payment overdue", cancelled: "Cancelled" },
  studio: { draft: "Draft", refused: "Refused", posted: "Posted" },
  offer: { proposed: "Proposed", accepted: "Accepted", refused: "Refused", withdrawn: "Withdrawn", superseded: "Replaced" },
  invitation: { sent: "Sent", accepted: "Accepted", declined: "Declined", withdrawn: "Withdrawn" },
  hand_on: { proposed: "Proposed", poster_agreed: "Poster agreed · waiting on them", agreed: "Handed on", refused: "Refused", declined: "Declined", withdrawn: "Withdrawn" },
  check: { started: "Started", passed: "Passed", failed: "Failed", expired: "Expired" },
  vouch: { offered: "Offered", confirmed: "Confirmed", ignored: "Not taken up", withdrawn: "Withdrawn", superseded: "Replaced" },
  ticket: { open: "Open", answered: "Answered", closed: "Closed" },
  scan: { queued: "Queued", running: "Running", done: "Finished", failed: "Failed", unread: "Couldn't read" },
  request: { open: "Open", accepted: "Accepted", declined: "Declined", expired: "Expired", withdrawn: "Withdrawn" },
  appeal: { open: "Open", in_review: "Being looked at", decided: "Decided" },
  report: { open: "Open", in_review: "Being looked at", decided: "Decided", appealed: "Appealed", appeal_decided: "Appeal decided" },
  decision: { upheld: "Upheld", dismissed: "Dismissed", overturned: "Overturned" },
  company: { active: "Active", restricted: "Restricted", suspended: "Suspended", removed: "Removed", closed: "Closed" },
  role: { owner: "Owner", manager: "Manager", viewer: "Viewer" },
  outbox: { queued: "Queued", sent: "Sent", failed: "Failed" },
  project: { forming: "Forming", open: "Open for takers", running: "Under way", blocked: "Blocked", done: "Done" },
  project_job: { open: "Open", running: "Under way", blocked: "Blocked", done: "Done" },
  project_member: { invited: "Invited", joined: "Joined", left: "Left" },
  hold_prose: { pending: "not yet funded", held: "held", frozen: "frozen by a dispute", cancelled: "cancelled", released: "released", split: "split", refunded: "refunded" },
};

/** The word for a state, or the state itself with its first letter raised when no word is written for it. */
export function stateWord(family: keyof typeof WORDS | string, state: string | null | undefined): string {
  if (!state) return "";
  return WORDS[family]?.[state] ?? state.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

/** A cron line in words for the common shapes; anything else is shown as written. */
export function cronWords(cron: string): string {
  const [m, h, dom, mon, dow] = cron.trim().split(/\s+/);
  const pad = (v: string) => v.padStart(2, "0");
  if (dom === "*" && mon === "*" && dow === "*") {
    if (m && h === "*" && /^\*\/\d+$/.test(m)) return `every ${m.slice(2)} minutes`;
    if (m && h === "*" && /^\d+$/.test(m)) return `every hour at :${pad(m)}`;
    if (m && h && /^\d+$/.test(m) && /^\d+$/.test(h)) return `daily at ${pad(h)}:${pad(m)}`;
  }
  if (dom === "*" && mon === "*" && dow && /^\d$/.test(dow) && m && h && /^\d+$/.test(m) && /^\d+$/.test(h)) return `every ${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][Number(dow)]} at ${pad(h)}:${pad(m)}`;
  return cron;
}

/** An event name in words, for trails an operator reads. */
export function eventWords(name: string): string {
  const KNOWN: Record<string, string> = { "appeal.filed": "filed an appeal", "settings.changed": "changed settings", "race.opted_in": "joined the Race boards", "race.opted_out": "left the Race boards", "society.admitted": "was admitted to a society", "job.posted": "posted a job", "job.confirmed_by": "confirmed the work", "job.counter_offered": "proposed different terms", "job.question": "asked a question", "job.answered": "answered a question", "job.hand_on_proposed": "proposed handing a job on", "hold.cancelled": "had an unfunded hold cancelled", "hold.refund_requested": "had a refund started", "hold.released": "had a hold released", "identity.started": "started an identity check", "identity.passed": "passed an identity check", "join_request.made": "asked to join a company", "job.accepted": "accepted a job", "job.delivered": "marked a job delivered", "job.confirmed": "confirmed a job", "job.withdrawn": "withdrew a job", "job.handed_back": "handed a job back", "job.cancelled": "cancelled a job after it was taken", "job.cancel_asked": "asked to cancel a job together", "hold.held": "funded a hold", "hold.payer_sent": "said a transfer is on its way", "hold.payer_unsent": "took back saying a transfer was sent", "member.state_changed": "state changed by an operator",
    "company.changed": "edited the company", "record.changed": "changed the record", "post.replied": "replied on the Wire", "feed.posted": "posted on the Wire", "message.sent": "sent a message", "vouch.offered": "offered a vouch", "vouch.confirmed": "confirmed a vouch", "member.joined": "joined the company", "member.left": "left the company",
    "session.opened": "signed in", "session.ended": "signed out", "terms.accepted": "accepted the terms", "ticket.opened": "opened a support ticket", "report.filed": "filed a report", "project.created": "created a project", "price_alert.set": "set a price alert", "price.alert_set": "set a price alert",
    "security.password_reset": "reset the password", "security.email_changed": "changed the sign-in email", "security.new_device": "signed in on a new device", "studio.posted": "posted from the Studio", "request.made": "sent a request", "job.disputed": "disputed a job", "job.paid": "was paid for a job" };
  // anything unnamed still reads as words: "price_alert.set" → "price alert set", never the raw key (26 V-18)
  if (KNOWN[name]) return KNOWN[name];
  const [noun = "", ...rest] = name.split(".");
  return `${noun} ${rest.join(" ")}`.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().trim();
}

/** An audit row's extra fields in words: ids and empty values left out, keys spelled out, true/false as yes/no (26 V-21). */
export function dataWords(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-|^[0-9a-f]{24,}$/i;
  return Object.entries(data as Record<string, unknown>)
    .filter(([k, v]) => v !== null && v !== undefined && v !== "" && !/(^id$|Id$|_id$)/.test(k) && !(typeof v === "string" && ID.test(v)) && typeof v !== "object")
    .map(([k, v]) => `${k.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}: ${v === true ? "yes" : v === false ? "no" : String(v).replace(/_/g, " ")}`)
    .join(" · ");
}

/** An operator's act, in words, for the audit log. */
export function actionWords(action: string, data?: unknown): string {
  const to = (data as { to?: string } | null | undefined)?.to;
  if (action === "admin.setPersonState" && to) return to === "suspended" ? "Suspended a person" : "Restored a person";
  const KNOWN: Record<string, string> = {
    "money.confirmReceipt": "Confirmed a receipt", "money.receiveLate": "Recorded a late transfer and sent it back", "money.dismissLate": "Cleared a late transfer that never arrived", "money.recordRelease": "Recorded a release sent", "money.recordRefund": "Recorded a refund sent", "money.decideDispute": "Decided a dispute", "money.settlePayout": "Recorded a payout sent",
    "admin.takeReport": "Took a report", "admin.decideReport": "Decided a report", "admin.decideAppeal": "Decided an appeal", "admin.setMemberState": "Changed a member's state", "admin.setPersonState": "Suspended or restored a person", "admin.faultSeen": "Marked a fault seen", "admin.faultClear": "Cleared a fault", "admin.makeInvite": "Made an invitation link", "admin.revokeInvite": "Revoked an invitation link",
    "support.answer": "Answered a ticket", "support.reply": "Answered a ticket", "support.close": "Closed a ticket", "verification.record": "Recorded a check", "verification.recordResult": "Recorded a check", "premium.updatePlan": "Edited a plan", "premium.confirmPayment": "Confirmed a plan payment", "admin.activateSubscription": "Activated a plan after payment", "admin.markFaultSeen": "Marked a fault seen", "admin.clearFault": "Cleared a fault", "admin.makeInviteLink": "Made an invitation link", "admin.revokeInviteLink": "Revoked an invitation link", "money.recordPayout": "Recorded a payout sent", "admin.backup": "Ran a backup", "admin.restoreDrill": "Ran the restore drill", "admin.transferRoom": "Handed a room to a member",
  };
  return KNOWN[action] ?? action.replace(/^[a-z]+\./, "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

/** A name's possessive as it is said: Kestrel Audits' share, Halide's share (walkthrough 2026-10-23 $7). */
export const possessive = (name: string) => (name.endsWith("s") ? `${name}'` : `${name}'s`);
