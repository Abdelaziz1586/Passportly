# Airline Flight Management Endpoint

## `GET /api/airlines/:id/flights`

Supports **FLT-03, FLT-04, FLT-05** for the Airline Moderator Flights & Cabin Inventory Management portal (`/moderator/airline/flights`).

- **Roles:** `ADMIN`, `AIRLINE_MODERATOR` (enforces `assignedProviderType === 'airline'` and `assignedProviderId === :id`).
- **Query Parameters:** `page`, `limit`, `status` (`SCHEDULED | DELAYED | DEPARTED | CANCELLED | COMPLETED`), `search` (flight number prefix/substring).
- **Response:** Paginated `{ data, total, page, limit, totalPages }` where each flight includes populated departure/arrival airports (`iataCode`, `name`, `cityName`, `timezone`), airport-local ISO timestamps, effective flight status, and active cabins with management counts (`totalSeats`, `availableSeats`, `heldSeats`, `basePrice`, `currency`, overrides).
