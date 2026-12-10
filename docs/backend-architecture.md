# PropSearch UAE — Backend & Architecture Overview

## Stack
- **Framework:** Next.js 16 (App Router, `runtime = "nodejs"` for DB/Auth/SSE routes)
- **Database:** Neon Postgres via `@neondatabase/serverless` + `drizzle-orm` (lazy `getDb()`), with automatic local JSON/memory fallback (`data/local-db.json` in dev, in-memory in Vitest) when `DATABASE_URL` is unset.
- **Auth:** `crypto.scryptSync` password hashing + SHA-256 `HttpOnly` session cookies (`propsearch_session`).
- **Real-Time DM:** In-memory SSE broker (`/api/chat/stream`) + `BroadcastChannel("propsearch-chat")` + Postgres-backed `/api/chat?since=<iso>` delta sync for multi-instance Vercel serverless deployments.

## Database Provisioning Note
Provision via Vercel Marketplace:
```bash
npx -y vercel integration add neon --name propsearch-db --billing-plan free_v3 --meta region=fra1 --meta auth=false
npx -y vercel env pull .env.local --yes
npx drizzle-kit push --force
npx tsx src/db/seed.ts
```
