# Pantara: Paid Services Needed From the Client

Prices are approximate. Check each provider's pricing page before signing up.

---

## Required to go live

### 1. Render (hosting + database)
- **What it does:** runs the live app, the database, file storage and background jobs
- **Cost:** about $15–20 per month to start
  - Web service: ~$7/month
  - Postgres database: ~$6+/month
  - 10 GB disk: ~$2.50/month
  - Cron job: ~$1/month
- **Needed from client:**
  - Render account with billing set up
  - Add us as a team member

### 2. Stripe (card payments)
- **What it does:** card payments for held funds, Premium and credits
- **Cost:** no monthly fee, charged per transaction
  - UK cards: about 1.5% + 20p
  - EU / international cards: higher
- **Needed from client:**
  - Verified Stripe business account (company details, bank account, ID)
  - Live API keys (production does not accept test keys)
  - Start early: verification can take a few days

### 3. Domain name
- **What it does:** the real site address, also needed to send email
- **Cost:** about $10–20 per year
- **Needed from client:**
  - Buy the domain (e.g. pantara.app)
  - Give us DNS access

### 4. Resend (email)
- **What it does:** signup codes, password reset, notifications
- **Cost:**
  - Free up to about 3,000 emails/month (100 per day)
  - About $20/month after that
- **Needed from client:**
  - Resend account
  - API key
  - Domain verified in Resend

---

## Optional

### 5. Anthropic Claude API (AI)
- **What it does:** powers the assistant and the Studio
- **Without it:** the app uses the basic built-in rules engine
- **Cost:** pay per use, no fixed fee
- **Needed from client:**
  - API key with credit loaded
  - A monthly spend limit

### 6. Motion+ licence (animations)
- **What it does:** premium animations
- **Without it:** our free replacement already works
- **Cost:** one-time licence, roughly $300
- **Needed from client:** only if they want the original animations

---

## Not needed from the client (no cost)

- GitHub (code + CI)
- USDC payments (only their wallet address, no service fee)
- File storage (on the Render disk)
- 2FA (built in)
- Identity checks (done by hand for now)

---

## Questions for the client

1. Will you open the Stripe and Render accounts in your company's name?
2. Which domain should we use, and who manages its DNS?
3. Do you want the AI features on? If yes, what monthly spend limit?
4. Do you want the paid Motion+ animations, or is the free version fine?
