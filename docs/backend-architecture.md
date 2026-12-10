# PropSearch UAE — Backend & Architecture Overview

## Stack
- **Framework:** Next.js 16 (App Router, `export const runtime = "nodejs"` and `export const dynamic = "force-dynamic"` on all 11 API routes).
- **Database:** Neon Postgres (`propsearch-db`, `fra1`) via `@neondatabase/serverless` + `drizzle-orm` (lazy `getDb()` in `src/db/index.ts`), with automatic local JSON/memory fallback (`data/local-db.json` in dev, in-memory when `VITEST=true`) when `DATABASE_URL` is unset.
- **Auth:** `node:crypto` `scryptSync` password hashing (16-byte random salt + `timingSafeEqual`) + SHA-256 `HttpOnly` session cookies (`propsearch_session`, `SameSite=Lax`, `Secure` in production).
- **Real-Time Chat:** In-memory SSE broker (`/api/chat/stream`) + `BroadcastChannel("propsearch-chat")` + Postgres-backed `GET /api/chat?since=<iso>` delta sync for multi-instance Vercel serverless deployments.

## Database Schema & Dubai-Only Contracts (`src/db/schema.ts`, `src/lib/types.ts`)
- **`users` / `sessions`:** Password hashes (`scrypt`) and SHA-256 `tokenHash` sessions; `AuthUser` never exposes `passwordHash`. `.ac.ae` and `.edu` emails receive `isVerifiedStudent: true`.
- **`listings`:** Dubai-only housing inventory (`DUBAI_AREAS` in `src/lib/types.ts`), `ownerUserId`, `monthlyRentAed`, and full `Listing` JSONB payload.
- **`bookings`:** `BookingRecord` rows (`payment_failed | inquiry_hold | cancelled`, `cheques: 1 | 4 | 12`, `totalDueAed`). Non-cancelled bookings are merged into `Listing.bookedDateRanges` on read.
- **`roommate_profiles`:** `RoommateProfile` JSONB payloads.
- **`chat_threads` / `chat_messages`:** Supports 1:1 (`roommate`, `landlord`) and `group` chats via `chat_threads.members` (`ChatMember[]`) and `chat_messages.sender_name` / `sender_tone`.
- **`user_states`:** Per-user `savedListingIds`, `savedDealIds`, and `lifestyleProfile`.

## API Surface (`src/app/api/**`)
- **Auth (`/api/auth/*`):**
  - `POST /api/auth/register`: Validates via `validateRegisterInput`, normalizes email, rejects duplicates (`409`), creates user + session cookie (`201`).
  - `POST /api/auth/login`: Validates credentials via `verifyPassword`, creates session cookie (`200` / `401`).
  - `POST /api/auth/logout`: Deletes session by `tokenHash` and clears `propsearch_session` (`200`).
  - `GET /api/auth/me`: Returns `{ user, state }` (`200`, `{ user: null, state: null }` when unauthenticated).
- **Account State (`/api/account/state`):**
  - `PATCH /api/account/state`: Requires authenticated session (`401` if missing), validates via `validateAccountStateInput`, and persists `user_states` (`200`).
- **Listings (`/api/listings`, `/api/listings/[id]`):**
  - `GET /api/listings`: Filters Dubai listings by `q`, `area`, `type`, `max`, `bills`, `metro`, `video`, `gender`, `sort`.
  - `POST /api/listings`: Validates Dubai-only `area` (`DUBAI_AREAS`), `HousingType`, `genderPolicy`, positive `monthlyRentAed`, non-negative utility/move-in fees, and persists new listing with optional `ownerUserId` (`201`).
  - `GET /api/listings/[id]`: Returns single listing with merged `bookedDateRanges` (`200` / `404`).
- **Bookings (`/api/bookings`, `/api/bookings/[id]`):**
  - `GET /api/bookings`: Requires authenticated session OR `?email=` filter (`401` if neither is provided).
  - `POST /api/bookings`: Validates guest fields, ISO dates (`checkIn < checkOut`), `guests <= listing.maxGuests`, cheque plan (`1 | 4 | 12`), and overlapping `bookedDateRanges` (`409`). Computes authoritative AED quote via `calculateStayQuote`, persists `payment_failed` inquiry row, and returns `503`.
  - `PATCH /api/bookings/[id]`: Cancels booking if `(existing.userId ?? null) === (userId ?? null)` (`200` / `404`).
- **Chat (`/api/chat`, `/api/chat/stream`):**
  - Both routes are auth-locked via `getCurrentUserFromRequest` (`401` when unauthenticated).
  - `GET /api/chat`: Returns full snapshot (with permanent `group-dubai-community` pinned first) or `?since=<iso>` delta snapshot (`threads` + new `messages`).
  - `POST /api/chat`: Supports `action`: `ensure` (`404` if unknown), `create_group` (`201`, requires name + >= 2 valid roommates), `send` (`201`, enforces authenticated `user.id` on `group-dubai-community`), `react` (`200`, requires non-empty `emoji`), `typing` (`200`), and `read` (`200`).
  - `GET /api/chat/stream`: Auth-locked `text/event-stream` SSE stream subscribed to `chatBroker` with 15s keep-alive pings.

## Frontend App Routes & State (`src/app/*`, `src/context/app-state.tsx`)
- **`AppStateProvider` (`src/context/app-state.tsx`):** Hydrates from `localStorage` (`propsearch_uae_state_v1`), syncs authenticated state from `GET /api/auth/me`, and debounces authenticated writes to `PATCH /api/account/state`.
- **`/host` (`src/app/host/page.tsx`):** Dubai-only listing creation form with live `calculateTrueCost` preview (1/4/12 cheques) submitting to `POST /api/listings`.
- **`/account` (`src/app/account/page.tsx`):** Auth sign-in/register, `.ac.ae`/`.edu` student verification badge, saved booking inquiries list, and booking cancellation via `PATCH /api/bookings/[id]`.
- **`/messages` (`src/components/messages-shell.tsx`):** Real-time 1:1 & group DM inbox with `EventSource`, `BroadcastChannel`, `?since=` delta sync, reply-to, reactions, and shared listing cards.

## Security & `dbRepo` Dual-Adapter Invariants
- **Lazy Connection:** `getDb()` never calls `neon()` at module top level and returns `null` under `VITEST=true` or when `DATABASE_URL` is unset.
- **No Client-Bundle Leaks:** `"use client"` files never import `node:crypto`, `node:fs`, `@neondatabase/serverless`, or `@/db`.
- **Ownership & Uniqueness:** `cancelBooking(id, userId)` enforces `(existing.userId ?? null) === (userId ?? null)` in both Postgres and local fallback; `createUser` normalizes emails to lowercase and rejects duplicate emails/IDs in both adapters.
- **Safe Merging & Ordering:** `mergeBookedRanges` guards against missing/null `bookedDateRanges`; `getChatSnapshot` and `getChatMessagesSince` order threads by `updatedAt` descending and messages by `createdAt` ascending in both adapters.

## Database Provisioning (`propsearch-db`)
Provisioned via Vercel Marketplace (`neon`, `propsearch-db`, region `fra1`, `.env.local` pulled):
```bash
npx -y vercel integration add neon --name propsearch-db --billing-plan free_v3 --meta region=fra1 --meta auth=false
npx -y vercel env pull .env.local --yes
npx drizzle-kit push --force
npx tsx src/db/seed.ts
```
