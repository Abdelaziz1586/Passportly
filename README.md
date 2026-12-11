# Passportly — Travel Planning & Booking Platform

Software Project I, Winter 2026 — German International University (GIU).

Passportly is a full-stack **Model–View–Controller (MVC)** travel platform integrating flight search and booking, hotel multi-room reservations, Stripe test-mode payments and refunds, day-by-day itinerary planning with FXRatesAPI multi-currency budgeting, a community travel blog, saved favourites, moderation workflows, role-based portals, and administrator analytics.

---

## Architecture & Tech Stack

- **Backend (`backend/`):** NestJS 11 + Mongoose 9 + MongoDB Atlas + Swagger UI (`/api/docs`) + Stripe SDK + PDFKit + Nodemailer
- **Frontend (`frontend/`):** Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + Stripe Elements
- **Authentication:** JWT stored strictly in `httpOnly` cookies (`cookie-parser` + `JwtStrategy` + MongoDB `UserSession` revocation)
- **Roles:** Guest, Registered Traveler (`REGISTERED_USER`), Airline Moderator (`AIRLINE_MODERATOR`), Hotel Moderator (`HOTEL_MODERATOR`), and Administrator (`ADMIN`)

### Next.js Rendering Strategy (Section 9)
| Route / Feature | Rendering Strategy |
|---|---|
| Published Blog Post (`/blog/[id]`) | ISR (`revalidate = 60` + on-demand revalidation via `/api/revalidate/blog`) |
| Public Author Profile (`/blog/authors/[id]`) | ISR (`revalidate = 60`) |
| Public Itinerary Detail (`/itineraries/public/[id]`) | ISR (`revalidate = 60`, `generateStaticParams`) |
| Search, Bookings, Itineraries, Blog Listing, Favourites, Dashboards | Dynamic SSR (`force-dynamic`) + Client Components for interactive controls |

---

## Implemented Bonus Features

- **Email Verification & Email Password Recovery (`ACC-02`, `ACC-07`):** SMTP-backed verification and reset links + `/verify-email`, `/forgot-password`, `/reset-password`.
- **Email Notifications:** Non-blocking SMTP emails dispatched alongside in-app notifications with per-user `emailNotificationsEnabled` opt-in/out on `/profile`.
- **Flight Booking Changes & Seat Selection (`FLT-27`, `FLT-28`):** Fare-difference preview/rebooking (`/bookings/flights/[id]/change`) and interactive cabin seat map (`/bookings/flights/[id]/seat`).
- **Hotel Moderator Review Replies (`HTL-26`):** Hotel moderators reply directly to guest reviews on `/hotels/[id]/review`, visible on `/hotels/[id]`.
- **Itinerary Confirmed Bookings & PDF Export (`ITN-27`, `ITN-28`):** Attach confirmed flight/hotel bookings and download PDF itinerary summaries on `/itineraries/[id]/extras`.
- **Attach Public Itinerary to Blog Posts (`BLG-13`):** Attach/detach itineraries in the blog editor and preview them on `/blog/[id]`.
- **Administrator Analytics:** `GET /api/admin/analytics` + `/admin/analytics` dashboard (KPIs, net currency revenue & refunds, booking/signup trends, status & role breakdowns, top hotels & airlines).
- **Favourites / Saved Items:** `GET/POST/DELETE /api/favourites` + reusable `FavouriteButton` on hotels, flights, public itineraries, and blog posts + `/favourites` shortlist workspace.
- **Docker & Cloud Deployment Ready:** Multi-stage production Dockerfiles (`backend/Dockerfile`, `frontend/Dockerfile`) and Coolify-compatible `docker-compose.yml`.

---

## Repository Structure

```text
.
├── backend/                  # NestJS 11 REST API, Mongoose schemas, seed script, unit tests
│   ├── Dockerfile            # Production multi-stage Node 22 Alpine image (port 3000)
│   └── data/reference/       # Official seeded CSV datasets (Countries, Cities, Airports, Attractions)
├── frontend/                 # Next.js 15 App Router frontend (port 3001)
│   └── Dockerfile            # Production standalone Node 22 Alpine image (port 3001)
├── docker-compose.yml        # Full-stack Docker Compose / Coolify deployment definition
├── docs/                     # Requirements traceability and API documentation
├── AI_PROMPTS.txt            # Mandatory AI usage prompt log (Section 11.1)
├── .env.example              # Environment variable template (never commit .env)
└── README.md
```

---

## Local Development Setup

### Prerequisites
- Node.js >= 20 (Node 22 recommended)
- npm >= 10
- MongoDB Atlas connection string (`MONGODB_URI`)

### 1. Configure Environment Variables
1. Copy `.env.example` to `.env` (or `backend/.env`) and set `MONGODB_URI`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `FXRATES_API_KEY`.
2. Create `frontend/.env.local` with:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3000/api
   NEXT_PUBLIC_BACKEND_ORIGIN=http://localhost:3000
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
   ```

### 2. Backend Setup (Port 3000)
```bash
cd backend
npm install
npm run seed          # Seeds reference CSVs + default admin account
npm run start:dev     # http://localhost:3000/api  |  Swagger: http://localhost:3000/api/docs
```

### 3. Frontend Setup (Port 3001)
```bash
cd frontend
npm install
npm run dev           # http://localhost:3001
```

### 4. Verification Commands
- **Backend:** `cd backend && npm run lint && npm run build && npm test`
- **Frontend:** `cd frontend && npm run lint && npm run typecheck && npm run build`

---

## Docker & Cloud Deployment (Coolify / Any Cloud Host)

Both services include optimized multi-stage production Dockerfiles (`backend/Dockerfile` and `frontend/Dockerfile` with Next.js `output: 'standalone'`) and a root `docker-compose.yml`.

### Option A: Deploy with Coolify (Docker Compose — Recommended)
1. In Coolify, create a **New Resource → Public/Private Git Repository** pointing to this repo and select **Docker Compose** as the build pack (`docker-compose.yml`).
2. Assign domains in Coolify:
   - `frontend` service → e.g. `https://passportly.yourdomain.com` (port `3001`)
   - `backend` service → e.g. `https://api.passportly.yourdomain.com` (port `3000`)
3. Set the required environment variables in Coolify (mark `NEXT_PUBLIC_*` as **Build & Runtime** variables):
   - `MONGODB_URI`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `FXRATES_API_KEY`
   - `FRONTEND_URL=https://passportly.yourdomain.com`
   - `APP_BASE_URL=https://passportly.yourdomain.com`
   - `NEXT_PUBLIC_API_URL=https://api.passportly.yourdomain.com/api`
   - `NEXT_PUBLIC_BACKEND_ORIGIN=https://api.passportly.yourdomain.com`
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...`
   - `API_INTERNAL_URL=http://backend:3000/api`
   - `COOKIE_SECURE=true`
   - If frontend & backend are on **different domains**, set `COOKIE_SAME_SITE=none`. If they share a parent domain (e.g. `app.yourdomain.com` & `api.yourdomain.com`), you can keep `COOKIE_SAME_SITE=lax` and set `COOKIE_DOMAIN=.yourdomain.com`.
4. Deploy! Coolify builds both images, attaches the persistent `passportly_uploads` volume, waits for `/api/health`, and starts the frontend.
5. Configure your Stripe test webhook endpoint to `https://api.passportly.yourdomain.com/api/payments/webhook`.

### Option B: Deploy Services Individually (Coolify Separate Apps / Railway / Render / Fly.io)
- **Backend image:** build context `backend/`, Dockerfile `backend/Dockerfile`, port `3000`, healthcheck `GET /api/health`, persistent disk mounted at `/app/uploads`.
- **Frontend image:** build context `frontend/`, Dockerfile `frontend/Dockerfile`, port `3001`, pass `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_BACKEND_ORIGIN`, and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` as Docker build arguments, and set `API_INTERNAL_URL` to your backend API URL.

### Option C: Run Locally with Docker Compose
```bash
cp .env.example .env
# Fill in your MongoDB Atlas URI and API keys in .env
docker compose up --build -d
```
- Frontend: `http://localhost:3001`
- Backend API & Swagger: `http://localhost:3000/api/docs`

---

## Git Workflow

- `main`: Stable milestone release branch
- `develop`: Active integration branch
- Feature/fix branches: `feature/<task-id>-<short-description>` or `fix/<short-description>` cut from `develop` and merged via pull request
