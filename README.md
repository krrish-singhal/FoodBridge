# FoodBridge — Surplus Food Redistribution Platform

> **Turning Surplus into Sustenance.**  
> FoodBridge connects places that have leftover fresh food (hostels, restaurants, hotels, caterers, and event organizers) with nearby verified NGOs so edible food reaches people in need **before it spoils**, with complete tracking, safety checks, and live impact reporting.

---

## 1. Problem Statement (In Simple Words)

Every day, large amounts of freshly cooked food go to waste at college hostels, weddings, restaurants, and events—often because:
1. **No fast connection** exists between the food donor and nearby NGOs.
2. **Poor matching** causes food to travel too far (spoiling on the way) or go to an NGO that cannot handle that quantity.
3. **No trust or verification**: Donors worry about who is collecting the food, and there is no proof that the food was actually picked up and distributed safely.
4. **No impact tracking**: Organizations and CSR sponsors have no clear record of meals saved or CO₂ emissions prevented.

---

## 2. Our Approach to Solve This Problem

FoodBridge solves this with a structured, real-time, 5-step workflow:
1. **Strict Verification First**: Only Admin-verified NGOs can claim food. NGOs apply via `/apply-ngo` and are approved by an Admin before getting access.
2. **Smart Distance & Capacity Matching**: When food is posted, FoodBridge calculates distance using the **Haversine formula** (`lib/matching/matching.service.ts`) and matches the **closest verified NGOs** whose daily meal capacity and pickup radius fit the donation.
3. **Live Coordination**: Donor and NGO coordinate immediately using built-in **real-time chat** (with WhatsApp-style Sent/Delivered/Read ticks) and coordinator phone details.
4. **Tamper-Proof Handover**: The NGO schedules a pickup and receives a **6-digit Handover OTP** (which can be refreshed if needed). At collection, the Donor verifies the OTP, uploads a **pickup proof photo**, and both parties rate each other.
5. **Live Governance & Impact Analytics**: Every step updates the **Admin** and **CSR** dashboards in real time.

---

## 3. How Many Portals Are in FoodBridge? (4 Portals + Public Pages)

FoodBridge has **4 dedicated role-based portals** plus **public pages**:

| Portal | Route Prefix | Who Uses It | Main Responsibilities |
| :--- | :--- | :--- | :--- |
| **1. Provider Portal** | `/provider/*` | Hostels, Restaurants, Hotels, Caterers, Event Organizers | Post surplus food donations, view matched NGOs, chat with NGOs, verify 6-digit Pickup OTP at handover, upload pickup photo proof, and rate NGOs. |
| **2. NGO Portal** | `/ngo/*` | Verified NGOs, Shelters, Community Kitchens | Browse nearby matched food, accept/decline donations, schedule pickup coordinator & vehicle, view/refresh Handover OTP, mark Delivered/Distributed milestones, chat with Providers, and rate Providers. |
| **3. Admin Portal** | `/admin/*` | Platform Administrators (High Authority) | Approve/reject NGO applications (`/admin/verifications`), create trusted Admin & NGO accounts (`/admin/users`), monitor all organizations, donations, pickups, live audit logs (`/admin/activity`), and analytics/CSV reports (`/admin/reports`). |
| **4. CSR Portal** | `/csr/*` | Corporate Social Responsibility (CSR) Sponsors | Track meals rescued, CO₂ saved, UN SDG alignment (SDG 2, 12, 13), view partner leaderboards (`/csr/leaderboards`), and export CSR impact reports (`/csr/reports`). |
| **Public Pages** | `/`, `/impact`, `/apply-ngo`, `/login`, `/register` | Anyone | View platform overview, public live impact stats (`/impact`), submit NGO onboarding applications (`/apply-ngo`), or sign in/register. |

---

## 4. Step-by-Step Working Flow of the System

Here is how a real-time order flows from start to finish (for example, a college hostel or restaurant after a special dinner):

1. **Registration & Verification**
   - A food provider registers at `/register` (or logs in at `/login`).
   - An NGO submits its details (capacity, pickup radius, address) at `/apply-ngo`.
   - Admin reviews the application at `/admin/verifications` and approves it — automatically creating the NGO's verified account and sending credentials.
   - High-authority Admins can also create trusted `ADMIN` or `NGO` accounts directly from `/admin/users`.
2. **Posting Surplus Food (Provider)**
   - Provider opens `/provider/donations/new`, enters food name, quantity (e.g., `25 kg`), estimated meals (`~100 meals`), preparation time, consume-before time, and pickup location.
   - FoodBridge's matching engine immediately finds the closest verified NGOs within range and sends **in-app + email notifications**.
3. **Accepting & Scheduling Pickup (NGO)**
   - NGO logs into `/ngo/donations`, sees the matched food with distance and expiry details, and clicks **Accept**.
   - On `/ngo/pickups`, the NGO assigns a coordinator (name, phone, vehicle) and pickup time.
   - The system generates a **6-digit Handover OTP** (valid until verified or refreshed by the NGO owner).
4. **Real-Time Chat Coordination**
   - Provider (`/provider/messages`) and NGO (`/ngo/messages`) chat directly in real time with **WhatsApp-style ticks**:
     - `✓` (Single tick): Message sent
     - `✓✓` (Double tick): Delivered to conversation
     - `✓✓` (Blue double tick): Read by the other party
5. **Handover Verification & Photo Proof**
   - When the NGO coordinator arrives, the Provider enters the NGO's **6-digit OTP** on `/provider/pickups` to verify handover.
   - Provider uploads a **Pickup Proof Photo** (stored in Supabase Storage) and submits a **1–5 star NGO Rating**.
6. **Delivery Milestones & Impact Reporting**
   - NGO marks the pickup as **Delivered to Hub** and **Distributed to Beneficiaries** on `/ngo/pickups`, and rates the Donor.
   - Admin (`/admin/dashboard`, `/admin/reports`) and CSR (`/csr/dashboard`, `/csr/leaderboards`) immediately reflect the rescued meals, CO₂ saved, and updated **Reliability Score**.

---

## 5. What Makes Our System Unique?

- **Geospatial + Capacity Smart Matching**: Prevents sending `25 kg` of food 50 km away or to an NGO with a 10-meal capacity.
- **OTP + Photo Proof Dual Verification**: Ensures physical food handover is verified by both sides before completion.
- **Refreshable Handover OTP**: NGOs can regenerate the 6-digit OTP anytime before collection if a coordinator changes, and only the latest code is valid.
- **WhatsApp-Style Real-Time Chat**: Built-in coordination with Sent (`✓`), Delivered (`✓✓`), and Read (`✓✓` blue) status receipts.
- **High-Authority Governance**: NGOs cannot self-activate; they must be vetted via `/apply-ngo` + `/admin/verifications`, or provisioned by an Admin in `/admin/users`.
- **Automated Lifecycle Crons**: Background cron jobs automatically expire overdue food and alert providers 2 hours before expiry.

---

## 6. How We Handle Security

- **Role-Based Route Protection (`proxy.ts` & `lib/supabase/middleware.ts`)**: Every request to `/admin`, `/ngo`, `/provider`, and `/csr` is verified against the authenticated user's role; unauthorized users are redirected to `/login` or their own portal.
- **Database Row-Level Security (RLS)**: PostgreSQL RLS policies (`supabase/migrations/00000000000001_rls_policies.sql`) restrict table reads/writes to authorized organization members.
- **Server-Side Admin Isolation**: Privileged operations (approving NGOs, creating Admin/NGO users, verifying OTPs, cron jobs) run strictly in Next.js Server Actions / API routes using `SUPABASE_SERVICE_ROLE_KEY`, never exposed to the browser.
- **Session Inactivity Guard (`components/SessionTimeoutGuard.tsx`)**: Automatically warns users after **10 minutes** of inactivity with a **5-second confirmation countdown**, signing them out if unattended.
- **Cron & Webhook Protection**: `/api/cron/expiry` and `/api/cron/recurring` require `Authorization: Bearer <CRON_SECRET>`, and `/api/auth/send-email-hook` verifies `SUPABASE_WEBHOOK_SECRET`.
- **HTTP Security Headers (`vercel.json`)**: Enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.

---

## 7. What We Optimized in the System

- **Zero-Waterfall Server-Side Preloading (Chat)**: `/provider/messages` and `/ngo/messages` preload conversations and messages on the server (`lib/chat/queries.ts`), eliminating initial loading spinners.
- **Optimistic UI & Caching**: Sending a message updates the UI immediately (`0ms` perceived delay), caches switched conversations in memory, and pauses background polling when the browser tab is hidden.
- **Database Pagination at Scale**: Admin, Provider, and NGO tables use server-side `.range(from, to)` pagination (`components/DataTablePagination.tsx`) so large datasets load fast.
- **Automatic Storage Bucket Setup & 10MB Upload Limit**: `uploadPickupProof` (`app/actions/pickups.ts`) automatically provisions the public Supabase Storage bucket if missing and supports up to `10mb` uploads (`next.config.ts`).
- **IPv4-First DNS Ordering (`instrumentation.ts`)**: Prevents slow/hanging SMTP and external API connections on Node.js (`NODE_OPTIONS=--dns-result-order=ipv4first`).

---

## 8. How Testing Was Done

Testing was performed at multiple levels:
1. **Static Analysis & Build Verification**:
   - `npm run lint` (ESLint)
   - `npx tsc --noEmit` (Strict TypeScript type-checking)
   - `npm run build` (Full Next.js production build across all 30+ routes)
2. **Automated Portal & End-to-End Flow Scripts**:
   - `scripts/check-portals.mjs` (`npm run test:portals`) — verifies login, role redirects, and portal accessibility across Admin, CSR, Provider, and NGO accounts.
   - `scripts/test-donation-flow.mjs` — tests the full donation → match → claim → pickup → OTP lifecycle.
3. **Formal Software Engineering Testing (Documented in `docs/`)**:
   - **Unit, Integration & White-Box Testing** (Practical 11): Individual function tests, module-to-DB integration, and branch coverage.
   - **Functional, Black-Box, Equivalence Partitioning, BVA, Load/Stress & Regression Testing** (Practical 12).
   - **Agile Sprint Backlog & Scrum Board** (Practical 13).

---

## 9. Quick Viva / Examiner Q&A

- **Q: How many portals are there?**  
  **A:** 4 role-based portals (**Provider**, **NGO**, **Admin**, **CSR**) plus public pages (`/`, `/impact`, `/apply-ngo`, `/login`, `/register`).
- **Q: How do you prevent fake NGOs from claiming food?**  
  **A:** NGOs cannot directly register into the NGO portal. They must submit an application at `/apply-ngo` and be verified by an Admin at `/admin/verifications` (or created directly by a high-authority Admin in `/admin/users`).
- **Q: How do you ensure food doesn't spoil during delivery?**  
  **A:** Our matching engine (`lib/matching/matching.service.ts`) prioritizes the closest NGOs using Haversine distance, checks `operating_radius_km`, enforces future `consume_before` timestamps, and runs an expiry cron job (`/api/cron/expiry`).
- **Q: How is the physical handover verified?**  
  **A:** Through a 6-digit **Handover OTP** generated on pickup scheduling (refreshable by the NGO), verified by the Provider, followed by a **Pickup Proof Photo** upload and mutual **1–5 star ratings**.
- **Q: What happens if a user leaves their portal open?**  
  **A:** `SessionTimeoutGuard` detects 10 minutes of inactivity, shows a 5-second prompt, and signs them out automatically if they don't click Continue.

---

## 10. Tech Stack & Local Setup

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Sonner
- **Backend & Database**: Supabase (PostgreSQL, Row-Level Security, Auth, Realtime, Storage), Next.js Server Actions
- **Email & Deployment**: Nodemailer SMTP (`lib/email/nodemailer.ts`), Vercel (`vercel.json`)

```bash
# 1. Copy environment variables and fill in Supabase & SMTP keys
cp .env.example .env

# 2. Install dependencies & run locally
npm install
npm run dev
```

Open [http://localhost:3000/login](http://localhost:3000/login).

### Demo Credentials (Seeded Accounts)

| Portal | Route | Email | Password |
| :--- | :--- | :--- | :--- |
| **Admin** | `/admin/dashboard` | `admin@foodbridge.com` | `password123` |
| **CSR** | `/csr/dashboard` | `csr@foodbridge.com` | `password123` |
| **Provider** | `/provider/dashboard` | `sakshi.chauhan.002@foodbridge.com` | `password123` |
| **NGO** | `/ngo/dashboard` | `kriti.verma.005@foodbridge.com` | `password123` |
