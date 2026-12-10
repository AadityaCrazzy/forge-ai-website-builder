# Forge — AI Website Builder (OpenBot-managed)

A full-stack website builder: Google-only sign-in, prompt-to-website generation, live preview + iterative refinement, quota enforcement, and INR monthly subscription flow.

## What’s included
- **Main platform site** (`public/index.html`): animated landing page, demo, pricing, FAQ, Google-only CTA.
- **Builder dashboard** (`public/dashboard.html`): prompt-to-site generator, desktop/tablet/mobile responsive preview, refine, code view/export, project list.
- **Backend** (`server/`): Node/Express-less native `http` server with JSON file DB.
- **Google-only auth**: `/api/auth/google` verifies Google ID token server-side (no GitHub/other OAuth).
- **Quota + plans** (strict):
  - **Free (₹0):** 2 websites per month to try the platform.
  - **Plus (₹49/month):** up to 5 websites per month.
  - **Pro (₹249/month):** minimum 20 websites per month.
- **Billing flow**: Razorpay monthly subscriptions, server-side subscription verification, raw-body signed webhooks with event deduplication, renewal tracking, and end-of-period cancellation. Mock checkout is development-only; production checkout stays disabled until every Razorpay setting is present.
- **Generation stack**: Node.js runs the platform and generator; Python post-processes generated HTML/CSS/JS with motion polish, scroll progress, and an accessible back-to-top control. Exports use standard browser files, so customers do not need Python or Java installed.

## Run locally
```bash
cd ai-webbuilder
npm install   # no deps required; keeps npm happy
$env:GOOGLE_CLIENT_ID="YOUR_GOOGLE_OAUTH_WEB_CLIENT_ID"   # PowerShell
# optional: $env:BASE_URL="http://localhost:3000"
npm start
# open http://localhost:3000
```

### Google sign-in setup (required for real auth)
1. Create a Google OAuth 2.0 **Web application** client in Google Cloud Console.
2. Add authorized JavaScript origin: `http://localhost:3000` (and your production domain).
3. Set `GOOGLE_CLIENT_ID` env var to the client ID.
4. The server verifies tokens via `https://oauth2.googleapis.com/tokeninfo` and enforces `aud` + verified email.

> Dev note: when `GOOGLE_CLIENT_ID` is not set, the UI exposes a local-only dev sign-in to test flows. Production should always set `GOOGLE_CLIENT_ID`.

## Project structure
```
ai-webbuilder/
  server/
    index.js       # HTTP server + API routes
    auth.js        # Google-only auth, sessions, plan state
    db.js          # JSON DB (users/sessions/subscriptions/transactions/projects/usage)
    plans.js       # Plan definitions (Free/Plus/Pro) + quotas
    quota.js       # Quota enforcement (monthly) + usage summary
    billing.js     # Razorpay subscription/webhook adapter + development mock
    generator.js   # Prompt -> HTML/CSS/JS site generator, invokes Python enhancement
    enhance.py     # Python motion and scroll-control post-processor
  public/
    index.html     # Marketing/landing + pricing + demo + Google sign-in
    styles.css     # Platform styles + animations
    app.js         # Landing logic (auth, pricing, demo)
    dashboard.html # Builder workspace
    dashboard.js   # Builder logic (generate/refine/export/quota/billing)
  data/
    db.json        # created at runtime
```

## API (core)
- `POST /api/auth/google` — Google credential -> session (Google-only). Blocks other auth paths.
- `GET /api/auth/me` — current user + usage + subscription.
- `POST /api/billing/checkout` — create checkout for Plus/Pro (INR).
- `POST /api/billing/razorpay/verify` — verify an authenticated subscription and activate its plan.
- `POST /api/billing/razorpay/webhook` — verify raw Razorpay signatures, deduplicate events, and track renewals/cancellations.
- `GET /api/billing/mock-checkout?txn=...` — development-only simulated checkout.
- `GET /api/usage` — remaining quota.
- `POST /api/projects/generate` — enforce quota, generate site, record usage.
- `PUT /api/projects/:id` — save edits.
- `POST /api/projects/:id/refine` — apply refinement instruction.
- `GET /api/projects/:id/export` — download HTML/CSS/JS.

## Configure Razorpay subscriptions
Create monthly plans in Razorpay for exactly ₹49 and ₹249, then set the plan IDs plus live API and webhook credentials in the deployment environment. Configure the webhook URL as `/api/billing/razorpay/webhook`; keep all secrets outside GitHub. The server checks plan amount/currency/frequency, verifies checkout signatures against its stored subscription, and activates quotas only after Razorpay confirms the subscription. Production checkout is disabled when setup is incomplete.

## Notes on quotas
- Free: 2 websites per month — enforced per monthly period (resets monthly).
- Plus: 5/month, Pro: 20/month — enforced per billing period key; resets on renewal (monthly).
- Quota is checked before generation; usage is recorded on successful generation.

## Google sign-in
Set `GOOGLE_CLIENT_ID` in the deployment environment. Configure the Google OAuth web client with the deployed HTTPS origin and keep OAuth consent screen, privacy policy, and production publishing settings current. Never commit `.env` or credential files.

## Publishing
This repository contains the Forge application source. GitHub Pages only publishes static files and does not run this Node.js server, account sessions, generation, or billing. GitHub also says Pages is not intended for a commercial SaaS service. Deploy the full app to a Node.js host with persistent storage for `data/db.json`; configure `BASE_URL`, `GOOGLE_CLIENT_ID`, and provider credentials in that host's secret settings. Configure Google OAuth to allow the final HTTPS origin. Do not publish `.env`, `data/db.json`, or user-generated projects.
## Verification checklist
- [x] Set `GOOGLE_CLIENT_ID` and confirm only Google sign-in works (other `/api/auth/*` blocked).
- [ ] Create 2 sites on Free -> 3rd is blocked with upgrade message.
- [ ] Complete Plus checkout -> quota shows 5/month; Pro -> 20/month.
- [ ] Generate landing/portfolio/business/showcase/interactive types; confirm preview + export.
- [ ] Refine a project and confirm preview updates.
- [ ] Confirm animations respect `prefers-reduced-motion`.


### Accessibility and motion update (2026-12-10)
- Landing and generated pages keep content visible without JavaScript and add visible keyboard focus styles; the platform includes a skip-to-content link.
- Motion should respect prefers-reduced-motion and should not hide core information.

