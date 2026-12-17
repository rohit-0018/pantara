// What "Build my export" puts in the file (client call 2026-10-19, item 20: "how are you guys planning on making that work?"). One list,
// read by the export job, written into the file as its own readme, and shown in Settings, so what the page says is what the file holds.
// Every column in the schema that names a person is either here or in NOT_EXPORTED with its reason (export-contents.test.ts).

export { EXPORT_DAYS, exportLive } from "@/core/files"; // the download works this long after the file is built, then it is refused

export type Group = "you" | "signing" | "work" | "talk" | "assistant" | "help";
export const GROUP_LABEL: Record<Group, string> = {
  you: "You and your settings", signing: "Signing in and security", work: "What you did on your company's work",
  talk: "What you wrote", assistant: "The assistant and the Studio", help: "Help, reports and appeals",
};

/** One part of the file: rows of `table` where `col` is the person. `key` names it in the file when one table is read twice. */
export type Part = { table: string; col: string; key?: string; group: Group; says: string; omit?: string[] };

export const EXPORTED: Part[] = [
  { table: "persons", col: "id", group: "you", says: "Your account: name, email, timezone, currency and date format" },
  { table: "social_cards", col: "person_id", group: "you", says: "Your social card and who sees each item" },
  { table: "onboarding_preferences", col: "person_id", group: "you", says: "What you said you came for when you joined: sectors, smallest job, cheque size" },
  { table: "social_links", col: "person_id", group: "you", says: "The links you added to your profile" },
  { table: "consents", col: "person_id", group: "you", says: "What you said yes or no to, and when" },
  { table: "record_views", col: "viewer_person_id", group: "you", says: "The records you opened, when, and how you chose to show" },
  { table: "record_appearances", col: "searcher_person_id", group: "you", says: "The companies that came up in your directory and search results, one line a day each" },
  { table: "terms_acceptances", col: "person_id", group: "you", says: "Each version of the terms you accepted" },
  { table: "notification_prefs", col: "person_id", group: "you", says: "How you want each kind of notice" },
  { table: "notifications", col: "person_id", group: "you", says: "Every notice sent to you" },
  { table: "memberships", col: "person_id", group: "you", says: "The companies you are or were on, and your role" },
  { table: "invite_uses", col: "person_id", group: "you", says: "The invite links you joined by" },
  { table: "join_requests", col: "person_id", group: "you", says: "Companies you asked to join, or named when they were not on Pantara" },
  { table: "saved_jobs", col: "person_id", group: "you", says: "Jobs you saved" },
  { table: "conversation_reads", col: "person_id", group: "you", says: "When you last read each conversation" },
  { table: "project_collaborators", col: "person_id", group: "you", says: "Projects you work on with your company" },
  { table: "project_documents", col: "added_by_person_id", group: "you", says: "Documents you added to your company's projects" },
  { table: "competition_entries", col: "person_id", group: "you", says: "Competition entries you sent for your company" },
  { table: "shortlists", col: "person_id", group: "you", says: "Your shortlist of companies" },
  { table: "network_scans", col: "person_id", group: "you", says: "Network scans you ran for your company, and what each found" },
  { table: "network_watches", col: "person_id", group: "you", says: "The weekly network scan you switched on for your company" },
  { table: "saved_searches", col: "person_id", group: "you", says: "Searches you saved" },
  { table: "price_alerts", col: "person_id", group: "you", says: "Price alerts you set" },
  { table: "price_views", col: "person_id", group: "you", says: "Prices you looked up" },
  { table: "files", col: "owner_person_id", group: "you", says: "The files you uploaded (listed; each downloads where it is shown)" },
  { table: "data_exports", col: "person_id", group: "you", says: "Your earlier exports" },
  { table: "deletion_requests", col: "person_id", group: "you", says: "Any request to close the account" },
  { table: "sessions", col: "person_id", group: "signing", says: "Where and when you were signed in, with the country, and a device's own place where its browser allowed it" },
  { table: "login_links", col: "person_id", group: "signing", says: "The Google, Microsoft or LinkedIn logins connected, and when each was last used" },
  { table: "google_connections", col: "person_id", group: "signing", says: "The Google account connected for Gmail in the Studio, its permissions and when; never its tokens" },
  { table: "seo_google_links", col: "person_id", group: "work", omit: ["access_enc", "refresh_enc"], says: "The Google account you connected for your company's Search Console and Analytics figures (SEO & GEO), and the site and property chosen; never its tokens. The figures are the company's, not yours" },
  { table: "x_connections", col: "person_id", group: "signing", omit: ["access_enc", "refresh_enc"], says: "The X account connected for the Studio, its permissions and when; never its tokens" },
  { table: "whatsapp_connections", col: "person_id", group: "signing", omit: ["token_enc"], says: "The WhatsApp Business number connected for the Studio, and when; never its token" },
  { table: "whatsapp_messages", col: "person_id", group: "talk", omit: ["text_enc"], says: "The WhatsApp messages Pantara kept from your connected number (30 days): the chat, who wrote each one and when; the words are kept sealed and are in your own WhatsApp" },
  { table: "telegram_links", col: "person_id", group: "signing", says: "The Telegram account linked for the Studio, by name, and when" },
  { table: "connector_prefs", col: "person_id", group: "signing", says: "For each connected app: whether the Studio uses it in your chats and whether it asks before reading" },
  { table: "telegram_messages", col: "person_id", group: "talk", omit: ["text_enc"], says: "The Telegram messages Pantara kept from the chats you let it read (30 days): the chat, who wrote each one and when; the words are kept sealed and are in your own Telegram" },
  { table: "email_reverts", col: "person_id", group: "signing", says: "Changes of your email address" },
  { table: "identity_checks", col: "person_id", group: "signing", says: "Your identity and company checks and their outcome" },
  { table: "events", col: "actor_person_id", group: "work", says: "Everything you did on Pantara, in order" },
  { table: "counter_offers", col: "by_person_id", group: "work", says: "Offers and counter-offers you made" },
  { table: "job_deliveries", col: "by_person_id", group: "work", says: "Work you delivered: the note and the link you gave with it" },
  { table: "confirmations", col: "by_person_id", group: "work", says: "Work you confirmed as done" },
  { table: "criterion_ticks", col: "by_person_id", group: "work", says: "Criteria you ticked" },
  { table: "raise_ratings", col: "person_id", group: "work", says: "Ratings you gave raises in Capital" },
  { table: "job_questions", col: "asked_by_person_id", group: "work", says: "Questions you asked on jobs" },
  { table: "job_questions", col: "answered_by_person_id", key: "job_questions_answered", group: "work", says: "Questions you answered" },
  { table: "job_changes", col: "by_person_id", group: "work", says: "Changes you asked for to a taken job's price, deadline or checklist, and how each was decided" },
  { table: "job_drafts", col: "person_id", group: "work", says: "Jobs you drafted and did not post" },
  { table: "vouches", col: "offered_by_person_id", group: "work", says: "Vouches you offered" },
  { table: "vouches", col: "confirmed_by_person_id", key: "vouches_confirmed", group: "work", says: "Vouches you confirmed" },
  { table: "vouches", col: "to_person_id", key: "vouches_for_you", group: "work", says: "Confirmations and recommendations given for you" },
  { table: "claims", col: "person_id", group: "you", says: "The lines on your cards, with how each is known" },
  { table: "claims", col: "created_by_person_id", key: "claims_written", group: "work", says: "Lines you wrote on your company's page" },
  { table: "vouch_asks", col: "asker_person_id", group: "work", says: "People you asked to confirm a line, and their answers" },
  { table: "vouch_asks", col: "to_person_id", key: "vouch_asks_to_you", group: "work", says: "Asks to confirm a line that were made to you, and how you answered" },
  { table: "licences", col: "confirmed_by_person_id", group: "work", says: "Licences you confirmed for another company" },
  { table: "messages", col: "person_id", group: "talk", says: "Messages you sent" },
  { table: "posts", col: "person_id", group: "talk", says: "Posts you wrote" },
  { table: "post_edits", col: "by_person_id", group: "talk", says: "Earlier versions of posts you edited" },
  { table: "assistant_threads", col: "person_id", group: "assistant", says: "Your conversations with the assistant" },
  { table: "agent_memories", col: "person_id", group: "assistant", says: "What the Studio remembers about you, and what you made it forget" },
  { table: "business_memory", col: "person_id", group: "assistant", says: "What you told the Studio about your business: where, money, time and how hands-on" },
  { table: "ai_vis_schedules", col: "person_id", group: "work", says: "The weekly AI answers you switched on for a company, and when they next run" },
  { table: "site_watches", col: "person_id", group: "work", says: "The weekly site checks you switched on for a company, and when they next run" },
  { table: "network_scans", col: "person_id", group: "work", says: "The network scans you ran for a company: what each one found" },
  { table: "network_watches", col: "person_id", group: "work", says: "The weekly network scan you switched on for a company, and when it next runs" },
  { table: "agent_proposals", col: "person_id", group: "assistant", says: "What the assistant proposed to do for you, and what you decided" },
  { table: "studio_plans", col: "person_id", group: "assistant", says: "Plans you made in the Studio" },
  { table: "studio_pins", col: "person_id", group: "assistant", says: "What you pinned in the Studio's side list" },
  { table: "studio_ai_works", col: "person_id", group: "assistant", says: "Pieces Pantara AI made for your plans" },
  { table: "engine_calls", col: "person_id", group: "assistant", says: "Each time an AI model worked for you: which one, its size and cost (not your words again)" },
  { table: "crm_contacts", col: "owner_person_id", group: "work", says: "Contacts you added to your company's Contacts, and the ones you kept private (design/42)" },
  { table: "crm_events", col: "person_id", group: "talk", says: "What you logged on a contact's timeline: notes, updates, articles and replies" },
  { table: "crm_marks", col: "person_id", group: "you", says: "Who you marked priority, close friend or favourite (only you ever see these)" },
  { table: "crm_topics", col: "person_id", group: "you", says: "The topics you gave Contacts for Reading" },
  { table: "crm_watches", col: "person_id", group: "work", says: "The 14-day watches for mutuals you started" },
  { table: "crm_channel_asks", col: "person_id", group: "you", says: "Which channels you asked Pantara to connect" },
  { table: "activity", col: "person_id", group: "you", says: "How you used Pantara: each Studio turn (the tools it used, how long, what it cost) and, if you allowed analytics, the screens you opened and a few clicks (design/41)" },
  { table: "support_tickets", col: "person_id", group: "help", says: "What you asked support" },
  { table: "reports", col: "by_person_id", group: "help", says: "Reports you made" },
  { table: "appeals", col: "by_person_id", group: "help", says: "Appeals you made" },
  { table: "faults", col: "person_id", group: "help", says: "Errors you ran into, and when", omit: ["stack"] },
];

/** In the schema and naming a person, and not in the file, each for a reason the page says. */
export const NOT_EXPORTED: Record<string, string> = {
  "password_history.person_id": "Your old passwords, kept only as one-way hashes so you cannot reuse them; no use to anyone",
  "agent_workspaces.person_id": "The id of the machine your Studio conversation runs code on; the conversation itself, and the code it handed you, are in the file",
  "recovery_codes.person_id": "Your second-factor recovery codes, kept only as hashes",
  "email_codes.person_id": "One-time sign-in codes, kept only as hashes and only for minutes",
  "admin_actions.actor_person_id": "What Pantara staff did as staff, kept for audit",
  "reports.owner_person_id": "The member of Pantara staff who handled a report",
  "appeals.owner_person_id": "The member of Pantara staff who decided an appeal",
  "crm_contacts.linked_person_id": "That someone else kept you as a contact and linked you to your Pantara profile: their company's notes, not yours",
  "claims.official_person_id": "The member of Pantara staff who checked a line against a register",
  "company_model_keys.set_by_person_id": "Which owner saved the company's own model key; the key is the company's secret and never leaves sealed",
};

/** Never in the file, whatever table they are in: secrets that would let someone in. */
export const SECRET_COLUMNS = ["password_hash", "totp_secret_enc", "token_hash", "code_hash", "access_enc", "refresh_enc"];

export const partKey = (p: Part) => p.key ?? p.table;
