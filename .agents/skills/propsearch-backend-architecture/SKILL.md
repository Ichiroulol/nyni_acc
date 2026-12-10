---
name: propsearch-backend-architecture
description: Use when building, migrating, or auditing PropSearch Next.js App Router API routes, Drizzle/Neon Postgres schema, session auth, real-time chat sync, or 4pt UI spacing invariants.
---

# PropSearch Backend & UI Architecture

## Core Architectural Rules

1. **Lazy Neon Postgres + Dual-Adapter Repository (`src/db/index.ts`, `src/db/repo.ts`)**
   - Neon Postgres (`propsearch-db`, `fra1`) is provisioned in `.env.local`; NEVER call `neon(process.env.DATABASE_URL)` at module top level (breaks `next build` when env vars are unset).
   - Always use lazy `getDb()` returning `drizzle(neon(url), { schema })` only when `process.env.DATABASE_URL` is set and `process.env.VITEST` is not forcing isolated tests.
   - All data access goes through `dbRepo` in `src/db/repo.ts`, which supports Neon Postgres when `getDb()` is active and falls back cleanly to `globalThis` + `data/local-db.json` (in-memory in Vitest) when `DATABASE_URL` is unset.
   - Maintain strict dual-adapter parity in `dbRepo`: `cancelBooking(id, userId)` enforces `(existing.userId ?? null) === (userId ?? null)`, `createUser` normalizes emails to lowercase and rejects duplicates, `mergeBookedRanges` guards null/missing `bookedDateRanges`, and chat queries order threads by `updatedAt` desc and messages by `createdAt` asc.

2. **Dubai-Only Schema & Contract Alignment (`src/db/schema.ts`, `src/lib/types.ts`)**
   - Keep `src/db/schema.ts`, `src/lib/types.ts`, and `dbRepo` 1:1 aligned across all 8 tables (`users`, `sessions`, `listings`, `bookings`, `roommate_profiles`, `chat_threads`, `chat_messages`, `user_states`).
   - Listings are strictly Dubai-only (`DUBAI_AREAS`, `monthlyRentAed`, `bookedDateRanges`).
   - Chat schema supports both 1:1 (`roommate`, `landlord`) and `group` threads via `chat_threads.members` (`ChatMember[]`) and `chat_messages.sender_name` / `sender_tone`.
   - Seed idempotently via `seedPostgresIfEmpty` / `npx tsx src/db/seed.ts`.

3. **Node.js Runtime for All DB/Auth/SSE Routes**
   - Every Route Handler touching `crypto`, `fs`, `dbRepo`, or SSE streams MUST declare `export const runtime = "nodejs"` and `export const dynamic = "force-dynamic"` where dynamic.

4. **Zero-Dependency Session Auth (`src/lib/auth.ts`)**
   - Hash passwords with `crypto.scryptSync` + 16-byte random salt + `crypto.timingSafeEqual`.
   - Store only SHA-256 hashes of session tokens in `sessions`; send raw token in `HttpOnly; Path=/; SameSite=Lax` cookie `propsearch_session` (`Secure` in production).
   - Never return `passwordHash` in any API response or serialized user object.

5. **Strict Server-Side Validation & Status Codes (`src/lib/validators.ts`)**
   - `400` for malformed/missing fields or invalid date ranges.
   - `401` for invalid credentials or unauthenticated protected writes.
   - `404` for unknown listing/thread/booking IDs.
   - `409` for duplicate email registration or overlapping booked date ranges.
   - `503` for booking payment-gateway simulation (`"Booking failed: Payment gateway unavailable (503). Your inquiry has been saved — no charge was made."`), after persisting the inquiry row.

6. **Cross-Device Real-Time Chat (`src/lib/chat-broker.ts`, `/api/chat`, `/api/chat/stream`)**
   - Persist every `send`, `react`, `read`, and `ensure` action through `dbRepo` so serverless instances share truth in Postgres.
   - Broadcast immediately to local SSE listeners + `BroadcastChannel("propsearch-chat")` AND support `GET /api/chat?since=<iso>` delta sync for multi-device serverless delivery.

7. **Brand & Strict 4-Point UI Grid**
   - Brand is `PropSearch` everywhere (UI, metadata, cookies, storage keys, promo codes).
   - Spacing uses ONLY 4px multiples (`1, 2, 3, 4, 5, 6, 8, 10, 12, 16`). Avoid half-steps (`0.5, 1.5, 2.5, 3.5`).
   - All touch targets `≥44px` (`h-11`/`h-12`) with `gap-2` minimum separation.
   - Zero `transition-all`, zero purple gradients/glows, zero emojis in nav/chrome.

8. **TDD Bug-Fix & Architecture Gate**
   - Every bug found must be reproduced with a failing Vitest test before fixing the root cause, then verified with `npx vitest run`, `npx tsc --noEmit`, and `npm run build`.
