# Forge — AI Website Builder

**Turn a clear idea into a responsive website you can preview, refine, and export.** Forge creates multi-section websites from a prompt, gives you desktop, tablet, and mobile previews, and keeps the generated HTML, CSS, and JavaScript editable.

> **Live status:** The application is not deployed yet. This repository holds the source. Forge needs a Node.js host and persistent storage; GitHub Pages cannot run its server or customer database.

## What Forge does

- Generate landing pages, portfolios, business sites, showcases, and interactive UI concepts.
- Preview and refine saved projects in a Google-only account.
- Edit or export the generated HTML, CSS, and JavaScript.
- Enforce monthly website quotas on the server.
- Offer the following INR monthly plans:

| Plan | Price | New websites |
| --- | ---: | ---: |
| Free | ₹0/month | 2/month |
| Plus | ₹49/month | Up to 5/month |
| Pro | ₹249/month | 20/month |

Razorpay subscriptions and OpenAI generation are optional integrations. They stay disabled or use local fallback behavior until their required configuration is supplied. See [setup](#run-locally) and [deployment](#deployment).

## Product preview

The landing page includes an interactive prompt preview, feature overview, monthly pricing, and Google sign-in. After sign-in, the dashboard provides a builder prompt, responsive preview controls, project management, refine, and code export.

![Forge homepage preview](docs/forge-homepage.png)

## Run locally

Requirements: Node.js 20 or newer and Python 3 for the optional generated-site polish step. Forge uses Node's built-in server and has no npm package dependencies.

```powershell
cd ai-webbuilder
Copy-Item .env.example .env
npm start
```

Open `http://localhost:3000`. Without a Google OAuth client, local development sign-in is available for testing. To enable Google sign-in, set `GOOGLE_CLIENT_ID` in your local environment or `.env`. Add `http://localhost:3000` as an authorized JavaScript origin in Google Cloud.

Never commit `.env`, `data/db.json`, API keys, OAuth credentials, or user-generated projects. `.gitignore` excludes local secrets and runtime data. On a deployed host, configure credentials in its secret/environment settings.

## How it works

```mermaid
flowchart LR
  V[Visitor] --> UI[Forge web app]
  UI --> API[Node.js API]
  API --> AUTH[Google-only sign-in]
  API --> DB[JSON file database]
  API --> GEN[Website generator]
  GEN --> AI[Optional OpenAI API]
  GEN --> OUT[HTML + CSS + JavaScript]
  API --> PAY[Optional Razorpay subscriptions]
```

## Project structure

```text
public/       Landing page, dashboard, browser preview
server/       HTTP API, Google auth, quotas, billing, generator
scripts/      Local environment helper
data/         Runtime database (created locally; never commit)
```

## Deployment

GitHub is the source-code home and can automate deployments. It does not run this application by itself. GitHub Pages publishes static files; it cannot run Forge's Node.js server, Google sessions, generation API, or database. GitHub also says Pages is not intended for commercial SaaS hosting.

To launch the full app, connect this repository to a Node.js host that provides persistent storage for `data/db.json` (or replace it with a managed database). Configure `PORT`, `BASE_URL`, `GOOGLE_CLIENT_ID`, and any optional provider credentials in the host's protected settings. Add the production HTTPS origin to Google OAuth. Do not put secrets in GitHub source or issue reports.

The current JSON database is suitable for a small local prototype. Before serving real customers, move user, project, subscription, and usage records to a persistent production database and configure backups.

## API overview

- `POST /api/auth/google` — verify Google ID token and create session.
- `GET /api/auth/me` — current user and quota summary.
- `POST /api/projects/generate` — enforce quota and generate a website.
- `PUT /api/projects/:id` and `POST /api/projects/:id/refine` — save and refine a project.
- `GET /api/projects/:id/export` — export site code.
- `POST /api/billing/checkout` — create Plus or Pro checkout when billing is configured.
- `POST /api/billing/razorpay/webhook` — verify and process Razorpay subscription events.

## Contributing and licensing

Issues and pull requests are welcome. Please do not include credentials, customer data, or private generated projects in reports. No license has been selected yet, so public visibility does not grant permission to reuse or redistribute the code. A license can be added when the project owner chooses one.

## Security

Do not report secrets in public issues. Rotate any credential that is accidentally exposed and report security concerns through GitHub's private vulnerability reporting when enabled for this repository.