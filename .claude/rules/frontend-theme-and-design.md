---
paths:
  - "frontend/**/*"
---

# Frontend Color Scheme, Theme Tokens & Consistency (Claude Code Rule)

All Milestone 2 frontend work under `frontend/` must share a single synchronized theme so any future visual/theme change requires editing **only** `frontend/src/app/globals.css` and `frontend/src/config/theme.ts`.

## 1. Mandatory Color Scheme & Token Usage
- **Brand Primary (Ocean Teal):** `bg-primary`, `hover:bg-primary-hover`, `bg-primary-soft`, `text-primary`, `text-primary-foreground` (`--color-primary: #0F766E`)
- **Brand Accent (Sunset Coral):** `bg-accent`, `hover:bg-accent-hover`, `bg-accent-soft`, `text-accent`, `text-accent-foreground` (`--color-accent: #EA580C`)
- **Surfaces & Neutrals:** `bg-bg`, `bg-surface`, `bg-surface-muted`, `border-border`, `border-border-strong`, `text-text`, `text-text-muted`, `text-text-subtle`
- **Semantic Statuses:** `success` / `success-soft` / `success-border`, `warning` / `warning-soft` / `warning-border`, `danger` / `danger-soft` / `danger-border`, `info` / `info-soft` / `info-border`
- **Strictly Forbidden:** Hardcoded hex colors (`#...`), `rgb(...)` literals, or raw Tailwind palette classes (`bg-teal-700`, `bg-blue-600`, `text-gray-500`, `bg-red-50`, etc.) in any TSX/TS component.

## 2. Shared UI & Data Conventions
- Import reusable primitives from `@/components/ui` (`Button`, `Input`, `Select`, `Textarea`, `Card`, `Badge`, `Alert`, `ErrorBanner`, `Modal`, `ConfirmDialog`, `Pagination`, `PageLoading`, `SkeletonCard`, `EmptyState`, `useToast`).
- Use status-badge mappers (`getBookingStatusVariant`, `getPaymentStatusVariant`, `getAccountStatusVariant`, `getFlightStatusVariant`, `getPostStatusVariant`, `getReportStatusVariant`) from `@/config/theme`.
- Use `apiFetch` (`@/lib/api/client`) for client requests (`credentials: 'include'`) and `serverApiFetch` (`@/lib/api/server`) for SSR/ISR. Never store auth tokens in `localStorage` or `sessionStorage`.
- Follow PDF Section 9 rendering strategies (ISR/Static for published blog posts, author profiles, public itinerary details; Dynamic SSR for search, bookings, editor, dashboards) and include loading, error, empty states, and confirmation modals for destructive actions.
