# Passportly — Final Evaluation Credentials & Reference Sheet

- **Evaluation Date (D):** `2026-12-11`
- **Platform Currency:** `EGP`
- **Test Media Pack Directory:** `D:\Uni\Projects\SWP\backend\data\eval-test-files`

## Test Accounts

| Seed ID | Role | Email | Password | Status / Notes |
|---|---|---|---|---|
| A1 | ADMIN | `admin@travelplatform.local` | *(configured in backend .env `SEED_ADMIN_PASSWORD`)* | Active seeded admin |
| U1 | REGISTERED_USER | `hello@abdelazizmohamed.me` | `EvalPass123!` | Main traveler (EGP); never cancel `EVALFB01` or `EVALHB02` |
| U2 | REGISTERED_USER | `u2.traveler@passportly.test` | `EvalPass123!` | Second traveler; fallback bookings `EVALFB03` (flight), `EVALHB04` (hotel) |
| U3 | REGISTERED_USER | `u3.suspended@passportly.test` | `EvalPass123!` | `SUSPENDED` |
| U4 | REGISTERED_USER | `u4.locked@passportly.test` | `EvalPass123!` | Locked 15 min (5 failed attempts) — re-run `npm run eval:live-prep` before slot |
| U5 | REGISTERED_USER | `u5.disposable@passportly.test` | `EvalPass123!` | Disposable traveler (no upcoming bookings) |
| U6 | REGISTERED_USER | `u6.suspendable@passportly.test` | `EvalPass123!` | Traveler for suspension (`EVALFB04` on `AL4`) |
| U7 | REGISTERED_USER | `u7.resettable@passportly.test` | `EvalPass123!` | Traveler for admin password reset |
| M1 | AIRLINE_MODERATOR | `m1.airline@passportly.test` | `EvalPass123!` | Assigned to `AL1` (Nile Wings Airlines) |
| M2 | AIRLINE_MODERATOR | `m2.airline@passportly.test` | `EvalPass123!` | Assigned to `AL2` (Red Sea Airways) |
| M3 | HOTEL_MODERATOR | `m3.hotel@passportly.test` | `EvalPass123!` | Assigned to `H1` (Grand Nile Cairo Hotel) |
| M4 | HOTEL_MODERATOR | `m4.hotel@passportly.test` | `EvalPass123!` | Assigned to `H2` (Cairo Oasis Boutique Hotel) |
| M5 | AIRLINE_MODERATOR | `m5.airline@passportly.test` | `EvalPass123!` | Assigned to `AL4` (Delta Sky Charter) |
| NEW-MOD | *(live)* | `new.mod.live@passportly.test` | `TempMod123!` | Unused email for `ADM-S01` |
| NEW-REG | *(live)* | `new.user.live@passportly.test` | `LiveUser123!` | Unused email for `ACC-S01` |

## Key Reference Values for the Evaluator

- **Empty Flight Search (`EMPTY`):** `CAI` -> `JFK` on `2027-01-05` (0 flights)
- **Time-Zone Flight (`F7`):** `NW707` (`CAI` `Africa/Cairo` -> `HND` `Asia/Tokyo`), Departure UTC: `2026-12-23T20:00:00.000Z`, Arrival UTC: `2026-12-24T08:00:00.000Z`
- **Inactive Session (`S1`):** `U2` session JTI `1db2245e-ef70-45e3-98ae-297a53aa08a8` (backdated > 30 min; refresh with `npm run eval:live-prep`)
- **Active Hold on F5 (`HOLD-F5`):** `EVALHLDF5` (10-min hold; refresh with `npm run eval:live-prep`)

## Commands

```bash
cd backend
npm run eval:seed -- --date=2026-12-11   # Clean DB & seed full evaluation pack for date D
npm run eval:live-prep                               # Refresh 15-min lock (U4), 30-min inactive session (S1), 10-min hold (HOLD-F5)
npm run eval:reset -- --date=2026-12-11  # Restore database after evaluation
```
