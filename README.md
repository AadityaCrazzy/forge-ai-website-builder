<div align="center">

# ⚡ Forge — AI Website Builder

**Turn a clear idea into a responsive website you can preview, refine, and export.**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-3.x-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![Auth](https://img.shields.io/badge/Auth-Google%20OAuth%202.0-4285F4?style=flat-square&logo=google&logoColor=white)](#authentication--security)
[![Billing](https://img.shields.io/badge/Billing-Razorpay%20INR-0C2451?style=flat-square&logo=razorpay&logoColor=white)](#subscription-tiers--quotas)
[![Live Preview](https://img.shields.io/badge/Demo-Live%20Preview-00C7B7?style=flat-square)](https://forge-ai-web-builder.onrender.com)

[Live Preview](https://forge-ai-web-builder.onrender.com) • [Key Features](#-key-features) • [Architecture](#-system-architecture) • [Run Locally](#-run-locally) • [API Overview](#-api-overview) • [Deployment](#-deployment)

</div>

---

## 📖 Overview

**Forge** creates multi-section responsive websites from a prompt, provides desktop, tablet, and mobile previews, and keeps the generated **HTML, CSS, and JavaScript** editable and exportable. It includes a landing page with an interactive prompt preview, feature overview, monthly INR pricing, and Google sign-in, followed by an authenticated dashboard for building, previewing, managing projects, refining prompts, restyling in the Theme Studio, and exporting code.

> **⚠️ Live Preview Notice:** The hosted preview at [`forge-ai-web-builder.onrender.com`](https://forge-ai-web-builder.onrender.com) runs on a free Render instance. The service sleeps after periods of inactivity, and local data can be lost on restarts or deploys. Google sign-in is in **Testing** mode, so only Google accounts listed as test users can sign in. Do not use this preview for customer data or paid subscriptions.

---

## ✨ Key Features

### 🎨 Prompt-Driven Design & Content Engine
* **Versatile Site Types:** Generates landing pages, portfolios, business sites, showcases, and interactive UI concepts.
* **Distinct Seeded Designs:** Builds each prompt as its own design with industry-aware copy, a seeded palette and font pairing, a hero archetype, section ordering, card style, corner radius, and motion level. Regenerating the same prompt stays consistent.
* **Local & Optional AI Generation:** Works locally out of the box with industry profiles and seeded design rules, or uses OpenAI when configured with automatic fallback to the local design engine if a request fails.

### 🛠️ Dashboard, Theme Studio & Export
* **Multi-Viewport Previews:** Inspect sites across desktop, tablet, and mobile viewports.
* **Theme Studio:** Restyle saved projects with palette swatches, brand color adjustments, typography controls, corner radius options, dark mode toggles, and auto-saved undo/redo history.
* **Code Editing & Export:** Edit or export generated HTML, CSS, and JavaScript files directly.

### 🔐 Accounts, Quotas & Optional Billing
* **Google-Only Sign-In:** Authenticates users via Google sign-in (with a local development sign-in option when no Google OAuth client is configured).
* **Server-Enforced Quotas:** Tracks and enforces monthly website generation limits per plan.
* **Optional Razorpay Integration:** Supports INR subscription billing when configured, remaining disabled or falling back locally when credentials are not provided.

---

## 💳 Subscription Tiers & Quotas

| Plan | Price | New Websites |
| :--- | :---: | :---: |
| **Free** | `₹0/month` | `2/month` |
| **Plus** | `₹49/month` | Up to `5/month` |
| **Pro** | `₹249/month` | `20/month` |

---

## 🏗️ System Architecture

Forge pairs a browser client with a Node.js HTTP server that handles Google sign-in, monthly quotas, JSON file persistence, optional Razorpay billing, and a two-path site generator with an optional Python polish step.

```text
┌──────────────┐      ┌─────────────────────────────────────────────────────┐
│   Visitor /  │─────▶│                  Forge Web App                      │
│   Browser    │      │    (Landing Page • Dashboard • Browser Preview)     │
└──────────────┘      └──────────────────────────┬──────────────────────────┘
                                                 │ REST API (JSON)
                                                 ▼
                      ┌─────────────────────────────────────────────────────┐
                      │                  Node.js API                        │
                      │  • Google-only sign-in & session handling           │
                      │  • Server-enforced monthly quotas & JSON DB         │
                      │  • Optional Razorpay subscription & webhook routes  │
                      └──────────────────────────┬──────────────────────────┘
                                                 │
                         ┌───────────────────────┴───────────────────────┐
                         ▼                                               ▼
        ┌─────────────────────────────────┐             ┌─────────────────────────────────┐
        │   Optional OpenAI Path          │             │   Local Design Engine           │
        │  Full-site generation via API   │             │  • server/content.js            │
        │  (Falls back on request error)  │             │  • server/design.js             │
        └────────────────┬────────────────┘             └────────────────┬────────────────┘
                         └───────────────────────┬───────────────────────┘
                                                 ▼
                      ┌─────────────────────────────────────────────────────┐
                      │         Optional Python 3 Polish Step               │
                      └──────────────────────────┬──────────────────────────┘
                                                 ▼
                      ┌─────────────────────────────────────────────────────┐
                      │             HTML + CSS + JavaScript                 │
                      └─────────────────────────────────────────────────────┘
```

### How Generation Works
1. **OpenAI Path (Optional):** With an OpenAI key configured, Forge requests a complete site from the model and falls back to the local design engine if the request fails.
2. **Local Design Engine:** Without a key—or on fallback—`server/content.js` matches prompts to industry copy profiles while `server/design.js` derives a stable palette, font pair, hero layout, art treatment, section order, and motion level from a prompt hash.
3. **Optional Python Polish:** Generated output can pass through a Python 3 post-processing step.

---

## 📂 Repository Structure

```text
├── docs/              # Documentation and product preview assets
├── public/            # Landing page, dashboard, and browser preview
├── scripts/           # Environment helper and automated design/UI checks
│   ├── design-check.mjs
│   └── ui-check.mjs
├── server/            # HTTP API, Google auth, quotas, billing, and generator
│   ├── content.js     # Industry copy profiles and prompt matching
│   └── design.js      # Seeded layout, palette, typography, and motion engine
├── data/              # Runtime JSON database (created locally; never commit)
├── .env.example       # Environment variable template
├── learning-log.md    # Development notes and log
├── package.json       # Scripts and project configuration
└── SECURITY.md        # Security reporting guidelines
```

---

## 🚀 Run Locally

### Requirements
* **Node.js** `v20` or newer (the server uses Node's built-in modules and has no runtime npm dependencies).
* **Python 3** *(optional)* for the generated-site polish step.
* **Edge or Chrome** *(optional)* for running `npm run check` with `puppeteer-core`.

### Setup & Start

1. **Clone the repository and enter the project folder:**
   ```bash
   git clone <repository-url>
   cd forge-ai-website-builder
   ```

2. **Create your local `.env` file:**
   ```bash
   # macOS / Linux
   cp .env.example .env

   # Windows (PowerShell)
   Copy-Item .env.example .env
   ```

3. **Start the server:**
   ```bash
   npm start
   ```
   Open **`http://localhost:3000`** in your browser.

> **Local Sign-In & Secrets:** Without a Google OAuth client, local development sign-in is available for testing. To enable Google sign-in, set `GOOGLE_CLIENT_ID` in your environment or `.env` and add `http://localhost:3000` as an authorized JavaScript origin in Google Cloud. Never commit `.env`, `data/db.json`, API keys, OAuth credentials, or user-generated projects.

### Environment Variables

| Variable | Purpose |
| :--- | :--- |
| `PORT` | Server port (defaults to `3000`). |
| `BASE_URL` | Base application URL for links and OAuth origin configuration. |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID for Google sign-in. |
| `OPENAI_API_KEY` | Optional OpenAI API key for LLM-assisted generation with local fallback. |
| `RAZORPAY_KEY_ID` | Optional Razorpay key ID for INR subscription checkout. |
| `RAZORPAY_KEY_SECRET` | Optional Razorpay secret for payment/checkout verification. |
| `RAZORPAY_WEBHOOK_SECRET` | Optional webhook secret for verifying Razorpay subscription events. |

---

## 🧪 Automated Checks

Run `npm install` once if you want the optional `puppeteer-core` browser checks, then run:

```bash
npm run check
```

* **`scripts/design-check.mjs`:** Generates sites across prompts and asserts unique designs, valid metadata, escaped prompt text, balanced CSS, and working anchors.
* **`scripts/ui-check.mjs`:** Renders generated sites in headless Edge or Chrome at desktop and mobile widths, checking for horizontal overflow, hidden sections, console errors, and mobile menu behavior.

---

## 🔌 API Overview

| Method & Route | Description |
| :--- | :--- |
| `POST /api/auth/google` | Verify Google ID token and create a session. |
| `GET /api/auth/me` | Return current user details and monthly quota summary. |
| `POST /api/projects/generate` | Enforce monthly quota and generate a website. |
| `PUT /api/projects/:id` | Save project updates or theme/code changes. |
| `POST /api/projects/:id/refine` | Refine an existing project with follow-up instructions. |
| `GET /api/projects/:id/export` | Export generated site code. |
| `POST /api/billing/checkout` | Create a Plus or Pro checkout session when billing is configured. |
| `POST /api/billing/razorpay/webhook` | Verify and process Razorpay subscription webhook events. |

---

## 🚢 Deployment

GitHub serves as the source repository, while GitHub Pages only hosts static files and cannot run Forge's Node.js server, Google sessions, generation API, or database.

* **Hosting & Persistence:** Deploy to a Node.js host with persistent storage (or replace the JSON database in `data/db.json` with a managed database) before serving real customers or handling backups.
* **Environment & OAuth:** Configure `PORT`, `BASE_URL`, `GOOGLE_CLIENT_ID`, and optional billing/AI keys in the host's secret or environment settings. Register your production HTTPS origin in Google OAuth using a verified domain owned or authorized by the app owner rather than a shared preview subdomain.

---

## 🔒 Security, Contributing & License

* **Security:** Do not report secrets in public issues. Rotate any exposed credential immediately and report security issues privately via GitHub's private vulnerability reporting when enabled (see [`SECURITY.md`](./SECURITY.md)).
* **Contributing:** Issues and pull requests are welcome. Avoid including credentials, customer data, or private generated projects in reports or submissions.
* **License:** No open-source license has been selected yet, so public visibility does not grant permission to reuse or redistribute the code without the owner's permission.
