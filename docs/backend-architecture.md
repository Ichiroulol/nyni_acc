# PropSearch UAE — Backend & Architecture Overview

## Stack
- **Framework:** Next.js 16 (App Router, `runtime = "nodejs"` for DB/Auth/SSE routes)
- **Database:** Neon Postgres (`propsearch-db`, `fra1`) via `@neondatabase/serverless` + `drizzle-orm` (lazy `getDb()` in `src/db/index.ts`), with automatic local JSON/memory fallback (`data/local-db.json` in dev, in-memory in Vitest) when `DATABASE_URL` is unset.
- **Auth:** `crypto.scryptSync` password hashing + SHA-256 `HttpOnly` session cookies (`propsearch_session`).
- **Real-Time DM:** In-memory SSE broker (`/api/chat/stream`) + `BroadcastChannel("propsearch-chat")` + Postgres-backed `/api/chat?since=<iso>` delta sync for multi-instance Vercel serverless deployments (API route migration to `dbRepo` follows Wave 2 DB foundation).

## Database Schema & Dubai-Only Contracts (`src/db/schema.ts`, `src/lib/types.ts`)
- **`users` / `sessions`:** Password hashes (`scrypt`) and SHA-256 `tokenHash` sessions; `AuthUser` never exposes `passwordHash`.
- **`listings`:** Dubai-only housing inventory (`DUBAI_AREAS` in `src/lib/types.ts`), `monthlyRentAed`, and full `Listing` JSONB payload.
- **`bookings`:** `BookingRecord` rows (`payment_failed | inquiry_hold | cancelled`, `cheques: 1 | 4 | 12`, `totalDueAed`). Non-cancelled bookings are merged into `Listing.bookedDateRanges` on read.
- **`roommate_profiles`:** `RoommateProfile` JSONB payloads.
- **`chat_threads` / `chat_messages`:** Supports 1:1 (`roommate`, `landlord`) and `group` chats via `chat_threads.members` (`ChatMember[]`) and `chat_messages.sender_name` / `sender_tone`.
- **`user_states`:** Per-user `savedListingIds`, `savedDealIds`, and `lifestyleProfile`.

## `dbRepo` Dual-Adapter Parity Rules (`src/db/repo.ts`)
- **Lazy Connection:** `getDb()` never calls `neon()` at module top level and returns `null` under `VITEST=true` or when `DATABASE_URL` is unset.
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
