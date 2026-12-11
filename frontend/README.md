# Frontend (Milestone 2)

Next.js App Router + TypeScript + Tailwind CSS v4 frontend for **Passportly**.

## Setup & Commands

```bash
cd frontend
cp .env.example .env.local   # Set NEXT_PUBLIC_API_URL / API_INTERNAL_URL / NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
npm install
npm run dev                  # Runs on http://localhost:3001 (matches backend FRONTEND_URL)
npm run lint
npm run typecheck
npm run build
```

## Centralized Theme & Consistency

All colors, surfaces, typography, radii, and shadows live in [`src/app/globals.css`](src/app/globals.css) and [`src/config/theme.ts`](src/config/theme.ts), paired with reusable primitives under [`src/components/ui/`](src/components/ui/). Never hardcode hex values or raw Tailwind color palettes in feature components.
