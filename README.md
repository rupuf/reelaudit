# ReelAudit AI — Enterprise Creator Video Audit SaaS

ReelAudit AI is a full-stack Next.js 15 + SQLite (`node:sqlite`) SaaS platform for Instagram Reels, YouTube Shorts, and YouTube creator audits. Creators upload or link a video, inspect automated signal & multimodal AI diagnostics, unlock interactive retention/cut-map dashboards, and subscribe via Razorpay after a configurable free trial.

## Key Features

- **Authentication & Persistent SQLite DB (`node:sqlite`)**:
  - Secure email/password signup & login (`scrypt` + `timingSafeEqual`) with HTTP-only session cookies (`reelaudit_session`).
  - Automatic SQLite database creation at `data/reelaudit.db` (zero native C++ compilation required on Node 24+).
- **3-Day Free Trial -> ₹299/month Pro Subscription**:
  - Configurable trial duration (`trial_days`), trial audit cap (`trial_audit_limit`), and monthly pricing (`monthly_price_inr`) enforced server-side on `POST /api/analyze`.
  - Paywall upgrade modal + dedicated `/pricing` & `/billing` pages.
- **Razorpay Integration (Live + Test Sandbox)**:
  - Razorpay Orders API creation (`POST /api/billing/create-order`) and HMAC-SHA256 signature verification (`POST /api/billing/verify`).
  - Built-in Sandbox test checkout mode when live Razorpay keys are not yet configured so end-to-end flows work immediately.
- **Enterprise Admin Panel (`/admin`)**:
  - Live Razorpay Key ID / Key Secret / Mode (`test` / `live`) configuration + live Razorpay connection test button.
  - Global Gemini API Key, Trial Days, Monthly Price (INR), Trial Audit Limit, and Announcement Banner settings.
  - 7-day Revenue & Signups chart, Payments ledger, Recent Audits table, and User Management (`+30d Pro`, `Reset Trial`, `Expire`, `Admin` role toggle).
- **AI + Local Signal Studio (`/studio` & `/history`)**:
  - Local Python video telemetry (`scripts/local_analyzer.py`) analyzing FPS, aspect ratio, loudness, silence gaps, scene cuts, and keyframe sampling.
  - Optional Gemini 2.5 Flash multimodal spoken-hook, pacing, and Hinglish/English script rewrite analysis.

## Default Admin Credentials

- **Email:** `admin@reelaudit.ai`
- **Password:** `Admin@1234`

> Configure your Razorpay API Keys and global Gemini API Key directly inside `/admin` -> **Settings & API Keys** after logging in as Admin.

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

For production build & server:

```bash
npm run build
npm run start
```
