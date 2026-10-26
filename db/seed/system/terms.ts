// Terms v1 and data policy v1 — placeholders marked as awaiting counsel (design/01 §Inputs, DEVIATIONS).
export const TERMS_V1 = {
  kind: "terms" as const,
  version: "1.0-draft",
  material: false,
  body_md: `# Terms of use (draft, awaiting counsel)

These terms are a working draft. They will be replaced by the version the legal team provides, and you will be asked to accept that version before acting again.

## What Pantara is
A place where companies post work, agree it, deliver it, and confirm it on both sides. The record of confirmed work is written by counterparties, never by the company itself.

## Money
Pantara does not hold your money. Funds held against a job are held by a regulated payment provider until both sides confirm the work. Fees are shown before you commit.

## Your record
Completed work stays on the record after an account closes, because it is also the counterparty's record. Everything personal is removed on request.

## Conduct
No false claims of delivery, no self-confirmation, no vouching for yourself.
`,
};

export const DATA_POLICY_V1 = {
  kind: "data_policy" as const,
  version: "1.0-draft",
  material: false,
  body_md: `# What we do with your data (draft, awaiting counsel)

- We store your email, password hash, company details, the work you post and accept, and the messages you send.
- We never store your IP address; we store a daily-rotating hash so you can see your own sessions.
- Record views store who opened a record, how they chose to show, and a country. Private means hidden from other members, not from Pantara: Pantara keeps a record of views for safety and abuse cases, and deletes it after 365 days.
- You can export everything we hold about you as a file, and close the account.
- Non-essential analytics is off unless you turn it on.
`,
};
