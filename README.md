# FoodBridge – Surplus Food Redistribution Platform

FoodBridge is a full-stack surplus food redistribution platform connecting food providers (restaurants, hotels, caterers, supermarkets, and event organizers) with verified NGOs to rescue surplus food before it expires, alongside Admin oversight and CSR impact reporting.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack, Server Actions)
- **UI & Styling**: React 19, Tailwind CSS v4, Lucide Icons, Sonner Toasts
- **Language**: TypeScript (strict mode)
- **Backend & Data**: Supabase (PostgreSQL, Row Level Security, Auth, Realtime, Storage)
- **Email & Notifications**: Centralized notification service (`lib/notifications/`) with Nodemailer SMTP (`lib/email/nodemailer.ts`) and real-time in-app bell alerts (`components/NotificationBell.tsx`)
- **Deployment**: Vercel (`vercel.json` with Cron Jobs & security headers)

---

## Project Structure

```text
foodbridge/
├── app/
│   ├── (admin)/admin/        # Admin portal (dashboard, verifications, organizations, donations, pickups, users, reports, activity)
│   ├── (auth)/               # Authentication flows (login, register, forgot-password, reset-password)
│   ├── (csr)/csr/            # CSR sponsor portal (dashboard, leaderboards, reports)
│   ├── (ngo)/ngo/            # NGO portal (dashboard, donations, pickups, messages, settings)
│   ├── (provider)/provider/  # Provider portal (dashboard, donations, pickups, messages, settings)
│   ├── api/
│   │   ├── auth/             # OAuth callback & Supabase custom email webhook
│   │   └── cron/             # Scheduled expiry & recurring donation endpoints
│   ├── apply-ngo/            # Public NGO onboarding application
│   └── impact/               # Public platform impact page
├── components/               # Shared UI components (ChatInterface, NotificationBell, SessionTimeoutGuard, RatingModal, etc.)
├── lib/
│   ├── analytics/            # Reliability & Happy Score analytics
│   ├── audit/                # Audit & activity logging
│   ├── auth/                 # Portal routing & app URL resolution
│   ├── email/                # Nodemailer SMTP transporter
│   ├── matching/             # Haversine-based NGO matching engine
│   ├── notifications/        # Email, in-app, and SMS notification providers
│   └── supabase/             # Browser, server, admin, and middleware Supabase clients
├── scripts/                  # Database seeding & portal/flow verification scripts
├── supabase/migrations/      # PostgreSQL schema, RLS policies, and public IDs
├── instrumentation.ts        # Node.js IPv4-first DNS ordering
├── next.config.ts            # Next.js production & image remotePatterns config
├── proxy.ts                  # Request middleware entrypoint for session & role protection
└── vercel.json               # Vercel Cron schedules & HTTP security headers
```

---

## End-to-End Platform Flow

1. **Onboarding & Verification**:
   - Providers sign up via `/register`.
   - NGOs apply via `/apply-ngo` with capacity, pickup radius, and location coordinates.
   - Admins review and approve/reject NGOs at `/admin/verifications`, triggering audit logs and approval emails.
2. **Authentication & Portal Security**:
   - Users sign in at `/login` via email/password or Google OAuth (`/api/auth/callback`).
   - `proxy.ts` + `lib/supabase/middleware.ts` enforce role-based portal routing (`/provider`, `/ngo`, `/admin`, `/csr`).
   - `components/SessionTimeoutGuard.tsx` enforces a 10-minute inactivity timeout with a 5-second confirmation countdown.
3. **Surplus Posting & Smart Matching**:
   - Providers post surplus donations at `/provider/donations/new`.
   - `lib/matching/matching.service.ts` matches verified NGOs by Haversine distance, pickup radius, and capacity, dispatching in-app and email notifications.
4. **Claiming, Live Chat & Pickup OTP**:
   - NGOs claim donations on `/ngo/donations` and coordinate in real time via Supabase Realtime (`components/chat/ChatInterface.tsx`).
   - NGOs schedule pickups on `/ngo/pickups`, generating a 6-digit Pickup OTP verified by the Provider on `/provider/pickups` before uploading proof of delivery and submitting partner reliability ratings.
5. **Automated Cron Jobs**:
   - `GET /api/cron/expiry`: Expires overdue `AVAILABLE`/`MATCHED` donations and alerts providers of donations expiring within 2 hours.
   - `GET /api/cron/recurring`: Generates daily donation listings from active `recurring_donations` templates.
6. **Admin & CSR Analytics**:
   - Admins track KPIs, charts, regional hubs, and CSV exports on `/admin/reports`; CSR partners view impact leaderboards and reports on `/csr/dashboard`, `/csr/leaderboards`, and `/csr/reports`.

---

## Local Development Setup

### 1. Prerequisites

- Node.js `>= 20`
- A Supabase project with the migrations in `supabase/migrations/` applied

### 2. Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Your Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service role key (server-only, used for admin actions & crons) |
| `NEXT_PUBLIC_APP_URL` | Recommended | Base URL of the app (e.g. `http://localhost:3000` or your production domain) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional | SMTP credentials for transactional emails (e.g. Gmail App Password) |
| `CRON_SECRET` | Yes (Prod) | Secret bearer token required by `/api/cron/expiry` and `/api/cron/recurring` |
| `SUPABASE_WEBHOOK_SECRET` | Optional | Bearer secret for `/api/auth/send-email-hook` |
| `STORAGE_BUCKET_NAME` | Optional | Supabase Storage bucket name (defaults to `images`) |

### 3. Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000/login](http://localhost:3000/login).

### Seeded Demo Accounts (if seeded via `scripts/seed-users.ts` / `scripts/seed-500.ts`)

| Portal | Route | Email | Password |
| :--- | :--- | :--- | :--- |
| **Admin** | `/admin/dashboard` | `admin@foodbridge.com` | `password123` |
| **CSR** | `/csr/dashboard` | `csr@foodbridge.com` | `password123` |
| **Provider** | `/provider/dashboard` | `sakshi.chauhan.002@foodbridge.com` | `password123` |
| **NGO** | `/ngo/dashboard` | `kriti.verma.005@foodbridge.com` | `password123` |

---

## Deploying to Vercel

1. **Import Repository**: Connect the repository in Vercel and set the **Root Directory** to `foodbridge` (if deploying from the parent `FoodBridge` directory).
2. **Configure Environment Variables**: Add all required variables from `.env.example` in **Vercel Project Settings → Environment Variables**, including `CRON_SECRET` and `NEXT_PUBLIC_APP_URL` (`https://your-domain.vercel.app`).
3. **Supabase Auth Redirect URLs**: In your Supabase Dashboard (**Authentication → URL Configuration**), add your Vercel production and preview URLs (e.g. `https://your-domain.vercel.app/api/auth/callback` and `https://your-domain.vercel.app/reset-password`).
4. **Cron Jobs**: `vercel.json` configures daily schedules (`0 0 * * *`) for `/api/cron/expiry` and `/api/cron/recurring` (compatible with Vercel Hobby & Pro plans; on Pro, you can increase `/api/cron/expiry` to `0 * * * *`). Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` when `CRON_SECRET` is configured.
5. **Deploy**: Trigger a deployment via Git push or `npx vercel --prod`.

---

## Verification & Scripts

```bash
# Lint and TypeScript check
npm run lint && npx tsc --noEmit

# Production build
npm run build

# End-to-end portal & donation flow scripts (requires running server + seeded DB)
npm run test:portals
node scripts/test-donation-flow.mjs
```
