# Sakan UAE — Accommodation & Lifestyle Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **Sakan**, an ultra-polished interactive web prototype for students and young working adults in the UAE that unifies transparent accommodation discovery, roommate compatibility matching, and everyday UAE living resources (public transport, affordable food, and student discounts).

**Architecture:** A single Next.js (App Router) TypeScript application styled with Tailwind CSS v4 using an editorial warm-limestone & Gulf-teal visual system. All showcase features are powered by pure, unit-tested domain engines and lightweight Next.js `/api/*` route handlers backed by an in-memory seed store synced with `localStorage` on the client, so every interactive flow (filtering, cost calculation, shortlisting, viewing requests, roommate matching, messaging, and saving student deals) works end-to-end without requiring an external database.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS v4, `lucide-react`, Google Fonts (`Plus Jakarta Sans`, `Instrument Serif`, `JetBrains Mono`), Vitest, React Testing Library.

**Spec:** User concept brief in this conversation (UAE student & young-professional accommodation, roommate social matching, and everyday lifestyle prototype; UI polish prioritized, lightweight showcase backend).

## Global Constraints

- **Prototype scope:** UI must look production-grade and cohesive; backend is lightweight (Next.js Route Handlers + curated UAE seed dataset + client `localStorage` persistence) — no external database or paid third-party API keys required.
- **UAE authenticity:** All prices in `AED`, real UAE neighborhoods (Dubai Marina, JLT, Barsha Heights, Dubai Academic City, Knowledge Park, Al Nahda, DIFC, Al Reem Island, Masdar City), real transit networks (Dubai Metro Red/Green Line, Dubai Tram, RTA Bus, Abu Dhabi Bus, Nol Card fares), and UAE rental terms (Ejari, DEWA, chiller-free, 1/4/12 cheques).
- **Visual craft (strict anti-slop rules):**
  - Warm sandstone/limestone canvas (`#FAF8F5`), crisp white cards (`#FFFFFF`), deep slate ink (`#14191F`), Gulf Teal primary (`#0F5C5C`), Terracotta accent (`#C86D4B`), official RTA transit badge colors (Red `#E21B22`, Green `#009A44`, Tram `#F58220`).
  - **No purple gradient**, **no gradient text**, **no glow** (`shadow` kept crisp and subtle, never neon/colored glow), **no glossy blobs**.
  - **No emoji in nav** (or UI chrome — use clean `lucide-react` icons only).
  - **No pill/badge above the hero headline**.
  - **Say what the website does** plainly in the hero headline and subtitle; **cut the hype words** (no "revolutionary", "seamless", "elevate", "reimagine", "all-in-one game-changer").
  - **Don't center everything** — use left-aligned editorial layouts and asymmetric grids.
  - **Keep 1 main button** per hero/section (secondary actions are plain text links or quiet outline/ghost controls).
  - **No fake reviews or fabricated testimonials** anywhere in the app.
  - **Keep spacing on a 4-point grid** (4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96px — Tailwind `1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24`).
- **Graceful media:** Use curated high-resolution photography with deterministic local fallback styling so broken external images never ruin card layouts.
- **Verification:** Every task ends with passing Vitest tests and clean TypeScript compilation; final task verifies `npm run build` succeeds with zero errors.

## Review Focus

1. **Zero-match filter combinations:** Combining incompatible filters (e.g., Abu Dhabi + Budget ≤ AED 1,500 + Entire Studio) must render a clear empty state with removable filter pills and a one-click "Reset all filters" action, never an empty blank area or crash. *(Pinned in Task 3)*
2. **True-cost arithmetic edge cases:** Listings with `billsIncluded: true`, `chillerFree: true`, or `agencyFeePercent: 0` must compute exact AED monthly effective cost and upfront move-in total across 1, 4, and 12 cheque plans without `NaN`, negative numbers, or double-counted utilities. *(Pinned in Task 2 & Task 4)*
3. **Roommate compatibility bounds & partial profiles:** `calculateCompatibility()` must return an integer strictly in `[0, 100]` and deterministic match-reason tags even when user preferences are partial or diametrically opposed to a candidate. *(Pinned in Task 2 & Task 5)*
4. **Unknown listing IDs:** Visiting `/listings/non-existent-id` or calling `GET /api/listings/non-existent-id` must return HTTP `404` / a branded Not Found state with a return link to `/explore`, never an unhandled exception. *(Pinned in Task 2 & Task 4)*
5. **Blank or incomplete user submissions:** Submitting whitespace-only chat messages or viewing requests missing required fields (name, email, move-in date) must display inline validation errors and must not mutate state or persist empty records. *(Pinned in Task 4 & Task 5)*

---

## File Structure

```text
d:\DSA\
├── package.json
├── tsconfig.json
├── next.config.ts
├── vitest.config.ts
├── src/
│   ├── app/
│   │   ├── globals.css                    # Design tokens, typography, custom utilities
│   │   ├── layout.tsx                     # Root layout, fonts, AppStateProvider, Navbar, Footer
│   │   ├── page.tsx                       # Editorial Hero + Featured Highlights + Quick Search
│   │   ├── explore/page.tsx               # Accommodation Discovery (filters + grid/map split)
│   │   ├── listings/[id]/page.tsx         # Listing Detail (media/video tour, true cost, booking)
│   │   ├── listings/[id]/not-found.tsx    # Branded 404 for unknown listing IDs
│   │   ├── roommates/page.tsx             # Roommate & Social Compatibility Hub
│   │   ├── messages/page.tsx              # Real-time Instagram-style DM Chat Thread System
│   │   ├── lifestyle/page.tsx             # Everyday UAE Living (Transit, Affordable Eats, Discounts)
│   │   └── api/
│   │       ├── listings/route.ts          # GET filtered listings
│   │       ├── listings/[id]/route.ts     # GET single listing (404 on unknown)
│   │       ├── viewings/route.ts          # GET / POST viewing requests
│   │       ├── roommates/route.ts         # GET compatibility-scored roommates
│   │       ├── messages/route.ts          # GET threads/messages, POST send message
│   │       ├── messages/stream/route.ts   # GET Server-Sent Events (SSE) real-time chat stream
│   │       ├── messages/react/route.ts    # POST toggle reaction on a message
│   │       ├── messages/typing/route.ts   # POST broadcast live typing indicator
│   │       ├── messages/read/route.ts     # PATCH mark thread messages as seen
│   │       └── lifestyle/route.ts         # GET transit routes, food spots, student discounts
│   ├── lib/
│   │   ├── types.ts                       # Shared domain interfaces
│   │   ├── store.ts                       # In-memory server store seeded from data/*
│   │   ├── chat-broker.ts                 # Real-time SSE pub/sub event broker for live DM events
│   │   ├── cost-calculator.ts             # Pure AED true-cost & cheque-plan engine
│   │   ├── listing-filters.ts             # Pure multi-criteria listing filter & sorter
│   │   ├── compatibility.ts               # Pure roommate compatibility scorer & match reasons
│   │   └── transit-finder.ts              # Pure UAE commute & route matcher
│   ├── data/
│   │   ├── listings.ts                    # 10 verified UAE listings with full cost & video chapters
│   │   ├── roommates.ts                   # 8 UAE student/young-pro roommate profiles
│   │   └── lifestyle.ts                   # Transit routes, affordable food spots, discount stores
│   ├── context/
│   │   └── app-state.tsx                  # Client state (shortlist, lifestyle profile, saved deals, chat)
│   └── components/
│       ├── navbar.tsx                     # Top navigation bar + Shortlist badge & drawer trigger
│       ├── footer.tsx                     # Clean prototype footer
│       ├── shortlist-drawer.tsx           # Slide-over saved listings & saved deals drawer
│       ├── listing-card.tsx               # Reusable verified listing card with true-cost badge
│       ├── uae-map-panel.tsx              # Interactive UAE neighborhood pin map (no API key)
│       ├── media-tour-gallery.tsx         # Verified photo carousel + chaptered video tour player
│       ├── cost-breakdown-card.tsx        # Interactive AED true-cost & cheque comparison widget
│       ├── viewing-request-modal.tsx      # Validated viewing/hold request modal
│       ├── roommate-card.tsx              # Compatibility-scored roommate profile card
│       ├── lifestyle-profile-modal.tsx    # Editable user preferences modal for live re-scoring
│       ├── messages-shell.tsx             # Instagram-style split-pane DM inbox + active thread
│       ├── chat-bubble.tsx                # Grouped DM bubble with reply quote, reactions & listing card
│       ├── share-listing-popover.tsx      # Share a verified listing card inside a DM thread
│       ├── transit-explorer.tsx           # Interactive UAE commute & Metro/Bus route finder
│       ├── food-spots-grid.tsx            # Student-budget UAE eats directory
│       └── discount-deals-grid.tsx        # Nearby stores with copyable promo codes & save toggle
└── tests/
    ├── setup.ts                           # Vitest + jest-dom setup
    ├── domain/
    │   ├── cost-calculator.test.ts
    │   ├── listing-filters.test.ts
    │   ├── compatibility.test.ts
    │   └── transit-finder.test.ts
    ├── api/
    │   └── routes.test.ts
    └── components/
        ├── explore-page.test.tsx
        ├── listing-detail.test.tsx
        ├── roommates-page.test.tsx
        └── lifestyle-page.test.tsx
```

---

### Task 1: Project Scaffold, Git Init, Design System & Test Harness

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `postcss.config.mjs`
- Create: `src/app/globals.css`, `src/app/layout.tsx`, `src/components/navbar.tsx`, `src/components/footer.tsx`
- Create: `tests/setup.ts`, `tests/components/navbar.test.tsx`

**Interfaces:**
- Produces:
  - CSS design tokens in `src/app/globals.css` (`--bg-canvas: #FAF8F5`, `--bg-surface: #FFFFFF`, `--ink-primary: #14191F`, `--ink-muted: #5A636E`, `--brand-teal: #0F5C5C`, `--accent-sand: #C86D4B`, `--metro-red: #E21B22`, `--metro-green: #009A44`, `--tram-orange: #F58220`)
  - `Navbar({ savedCount, onOpenShortlist }: { savedCount: number; onOpenShortlist: () => void })` in `src/components/navbar.tsx`
  - `Footer()` in `src/components/footer.tsx`

- [ ] **Step 1: Initialize Git repository and scaffold Next.js + Tailwind v4 + Vitest**

Initialize git in `d:\DSA` (preserving existing `context.md` and `latex.md`, adding `.gitignore` for `node_modules`, `.next`, `coverage`), create `package.json` with `next`, `react`, `react-dom`, `lucide-react`, `tailwindcss`, `@tailwindcss/postcss`, `typescript`, `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, and run `npm install`.

- [ ] **Step 2: Configure `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, and `tests/setup.ts`**

Configure `@/*` path alias pointing to `./src/*` in both `tsconfig.json` and `vitest.config.ts`, set `images: { unoptimized: true }` in `next.config.ts`, and import `@testing-library/jest-dom/vitest` in `tests/setup.ts`.

- [ ] **Step 3: Write failing test for `Navbar`**

Create `tests/components/navbar.test.tsx`:
```tsx
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { Navbar } from "@/components/navbar";

describe("Navbar", () => {
  it("renders Sakan brand, primary navigation links, and saved count badge", () => {
    render(<Navbar savedCount={3} onOpenShortlist={vi.fn()} />);
    expect(screen.getByText("Sakan")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /explore/i })).toHaveAttribute("href", "/explore");
    expect(screen.getByRole("link", { name: /roommates/i })).toHaveAttribute("href", "/roommates");
    expect(screen.getByRole("link", { name: /lifestyle/i })).toHaveAttribute("href", "/lifestyle");
    expect(screen.getByRole("button", { name: /saved/i })).toHaveTextContent("3");
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npx vitest run tests/components/navbar.test.tsx`
Expected: FAIL because `@/components/navbar` does not exist yet.

- [ ] **Step 5: Implement design tokens, `Navbar`, `Footer`, and `RootLayout`**

- Write `src/app/globals.css` with Tailwind v4 `@import "tailwindcss";` and `@theme` tokens for fonts (`--font-sans`, `--font-serif`, `--font-mono`) and palette variables.
- Implement `Navbar` in `src/components/navbar.tsx` with sticky translucent sandstone bar, active route indicator, mobile menu toggle, and Saved Shortlist button showing `savedCount`.
- Implement `Footer` in `src/components/footer.tsx` and wire Google Fonts (`Plus_Jakarta_Sans`, `Instrument_Serif`, `JetBrains_Mono`) in `src/app/layout.tsx`.

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run tests/components/navbar.test.tsx`
Expected: PASS (1 passed).

- [ ] **Step 7: Commit**

```bash
git add .gitignore package.json package-lock.json tsconfig.json next.config.ts postcss.config.mjs vitest.config.ts src/app/globals.css src/app/layout.tsx src/components/navbar.tsx src/components/footer.tsx tests/setup.ts tests/components/navbar.test.tsx
git commit -m "chore: scaffold Next.js app, design tokens, layout shell, and Vitest harness"
```

---

### Task 2: Domain Types, Pure Engines, Curated UAE Dataset & API Routes

**Files:**
- Create: `src/lib/types.ts`, `src/lib/cost-calculator.ts`, `src/lib/listing-filters.ts`, `src/lib/compatibility.ts`, `src/lib/transit-finder.ts`, `src/lib/store.ts`
- Create: `src/data/listings.ts`, `src/data/roommates.ts`, `src/data/lifestyle.ts`
- Create: `src/app/api/listings/route.ts`, `src/app/api/listings/[id]/route.ts`, `src/app/api/viewings/route.ts`, `src/app/api/roommates/route.ts`, `src/app/api/messages/route.ts`, `src/app/api/lifestyle/route.ts`
- Test: `tests/domain/cost-calculator.test.ts`, `tests/domain/listing-filters.test.ts`, `tests/domain/compatibility.test.ts`, `tests/domain/transit-finder.test.ts`, `tests/api/routes.test.ts`

**Interfaces:**
- Produces in `src/lib/types.ts`:
  - `Emirate = "Dubai" | "Abu Dhabi" | "Sharjah"`
  - `HousingType = "Studio" | "Private Room" | "Shared Room" | "1BR Apartment"`
  - `ChequePlan = 1 | 4 | 12`
  - `Listing` (id, title, emirate, neighborhood, addressSummary, coordinates `{ x: number; y: number }`, housingType, monthlyRentAed, costs `{ dewaAed, chillerAed, wifiAed, billsIncluded, chillerFree, depositAed, agencyFeePercent, ejariFeeAed }`, conditions `{ minStayMonths, noticePeriodDays, acceptedCheques: ChequePlan[], furnished, genderPolicy: "Any" | "Female Only" | "Male Only", guestsAllowed, curfew, parkingIncluded }`, verified `{ status: true, inspectedAt: string, inspectorName: string, hasVideoTour: boolean, zeroHiddenFees: boolean }`, media `{ photos: string[], videoChapters: { title: string; timestamp: string; summary: string }[] }`, transit `{ nearestStation: string, line: "Red" | "Green" | "Tram" | "Bus", walkMinutes: number, hubCommutes: { hub: string; minutes: number; mode: string }[] }`, highlights: string[], availableFrom: string)
  - `ListingFilters` (`query?: string; emirate?: Emirate | "All"; housingType?: HousingType | "All"; maxMonthlyAed?: number; billsIncludedOnly?: boolean; nearMetroOnly?: boolean; videoTourOnly?: boolean; genderPolicy?: "All" | "Any" | "Female Only" | "Male Only"; sortBy?: "recommended" | "price-asc" | "price-desc" | "walk-asc"`)
  - `UserLifestyleProfile` (`name: string; sleepSchedule: "Early Bird" | "Balanced" | "Night Owl"; cleanliness: 1 | 2 | 3 | 4 | 5; noiseLevel: "Quiet" | "Moderate" | "Social"; smoking: boolean; petsOk: boolean; budgetMaxAed: number; preferredEmirate: Emirate; interests: string[]`)
  - `RoommateProfile` (extends lifestyle attributes + `id, age, role, institutionOrCompany, neighborhood, bio, moveInWindow, verifiedStudentOrPro: boolean, avatarUrl: string`)
  - `TransitRoute`, `FoodSpot`, `DiscountStore`, `ViewingRequest`, `ChatMessage`
- Produces pure functions:
  - `calculateTrueCost(listing: Listing, cheques: ChequePlan): { baseMonthlyAed: number; utilitiesMonthlyAed: number; trueMonthlyAed: number; chequeDiscountAed: number; agencyFeeAed: number; depositAed: number; ejariFeeAed: number; upfrontMoveInAed: number }`
  - `filterListings(listings: Listing[], filters: ListingFilters): Listing[]`
  - `calculateCompatibility(user: Partial<UserLifestyleProfile>, candidate: RoommateProfile): { score: number; reasons: string[] }`
  - `findTransitRoutes(routes: TransitRoute[], fromArea: string, toHub: string): TransitRoute[]`

- [ ] **Step 1: Write failing unit tests for domain engines and API edge cases**

Create tests covering:
- `tests/domain/cost-calculator.test.ts`:
  - `billsIncluded: true` + `chillerFree: true` + `agencyFeePercent: 0` yields `utilitiesMonthlyAed === 0`, `agencyFeeAed === 0`, no `NaN` or double counting (Review Focus #2).
  - Non-inclusive listing computes `baseMonthlyAed + dewaAed + chillerAed + wifiAed`, applies 1-cheque discount (4%) cleanly, and sums upfront move-in (first cheque/month + deposit + agencyFee + Ejari).
- `tests/domain/listing-filters.test.ts`:
  - Filters by emirate, housingType, maxMonthlyAed (using true monthly cost), nearMetroOnly (`walkMinutes <= 10`), videoTourOnly, and text query.
  - Sorts by `price-asc` and `walk-asc`.
- `tests/domain/compatibility.test.ts`:
  - Returns integer strictly in `[0, 100]` for identical profile, diametrically opposed profile, and partial profile `{ interests: [] }` (Review Focus #3).
  - Produces non-empty deterministic `reasons`.
- `tests/domain/transit-finder.test.ts`:
  - Matches routes by `fromArea` and `toHub` (case-insensitive) and returns all routes when filters are `"All"`.
- `tests/api/routes.test.ts`:
  - `GET /api/listings/non-existent-id` returns HTTP `404` JSON error (Review Focus #4).
  - `POST /api/viewings` with missing `name` or `moveInDate` returns HTTP `400` (Review Focus #5).
  - `POST /api/messages` with whitespace-only `body` returns HTTP `400` (Review Focus #5).

- [ ] **Step 2: Run domain & API tests to verify they fail**

Run: `npx vitest run tests/domain tests/api`
Expected: FAIL with missing modules.

- [ ] **Step 3: Create `src/lib/types.ts` and pure engines (`cost-calculator.ts`, `listing-filters.ts`, `compatibility.ts`, `transit-finder.ts`)**

Implement the exact signatures above. Keep `calculateTrueCost` deterministic (1-cheque gives 4% annual-equivalent monthly discount, 4-cheque gives 0%, 12-cheque adds 2% monthly flexibility premium unless listing specifies otherwise; `chillerFree` zeroes `chillerAed`; `billsIncluded` zeroes `dewaAed`, `chillerAed`, and `wifiAed`). Clamp `calculateCompatibility` score to `[0, 100]`.

- [ ] **Step 4: Create rich UAE seed data (`src/data/listings.ts`, `src/data/roommates.ts`, `src/data/lifestyle.ts`) and `src/lib/store.ts`**

Author **10 distinct, verified UAE accommodations** in `src/data/listings.ts` covering diverse emirates, housing types, price tiers, utility structures, gender policies, and transit modes:
1. `dubai-jlt-cluster-d-studio` — Furnished Studio in JLT Cluster D (Dubai, Studio, AED 4,600/mo, chiller-free, 4 min to DMCC Metro Red Line, 1/4/12 cheques, Any, Video tour)
2. `dubai-academic-city-private` — Quiet Private Room near Academic City (Dubai, Private Room, AED 2,250/mo, all bills included, 0% agency fee, 5 min to RTA Bus 365/366, 1/4/12 cheques, Female Only, Video tour)
3. `dubai-barsha-heights-ensuite` — En-Suite Room in Barsha Heights / Tecom (Dubai, Private Room, AED 3,100/mo, all bills included + chiller-free, 6 min to Dubai Internet City Metro Red Line, 4/12 cheques, Any, Video tour)
4. `dubai-marina-shared-twin` — Shared Twin Room by Marina Walk (Dubai, Shared Room, AED 2,400/mo, all bills included, 3 min to Dubai Marina Tram, 12 cheques, Female Only, Video tour)
5. `dubai-al-nahda-budget-shared` — Budget Shared Room in Al Nahda 1 (Dubai, Shared Room, AED 1,650/mo, all bills included, 7 min to Stadium Metro Green Line, 12 cheques, Male Only, Photos only)
6. `dubai-knowledge-park-private` — Student-Ready Private Room in Al Sufouh / Knowledge Park (Dubai, Private Room, AED 3,450/mo, chiller-free, 5 min to Knowledge Village Tram, 1/4 cheques, Any, Video tour)
7. `dubai-difc-1br-modern` — Compact 1BR Apartment in DIFC Gate Avenue (Dubai, 1BR Apartment, AED 6,400/mo, separate DEWA/chiller + 5% agency fee + Ejari, 4 min to Financial Centre Metro Red Line, 1/4 cheques, Any, Video tour)
8. `dubai-discovery-gardens-studio` — Garden-View Studio in Discovery Gardens (Dubai, Studio, AED 3,550/mo, chiller-free, 6 min to The Gardens Metro Red Line, 1/4/12 cheques, Any, Video tour)
9. `abudhabi-reem-island-studio` — Waterfront Studio on Al Reem Island (Abu Dhabi, Studio, AED 4,200/mo, chiller-free, 4 min to Abu Dhabi Bus 63/67, 1/4 cheques, Any, Video tour)
10. `sharjah-university-city-private` — Private Study Room in Muwaileh / University City (Sharjah, Private Room, AED 1,850/mo, all bills included, 5 min to Sharjah Bus E307 / Campus Shuttle, 4/12 cheques, Male Only, Video tour)

Also author 8 authentic roommate profiles (students at AUS, UOWD, NYUAD, Heriot-Watt, Khalifa University & young professionals in DIFC/Internet City), 8 transit routes, 8 affordable food spots (AED 15–38), and 8 student/youth discount stores with promo codes. Wire `src/lib/store.ts` as an in-memory store for viewings and messages.

- [ ] **Step 5: Implement Next.js API route handlers under `src/app/api/**`**

Implement `GET /api/listings`, `GET /api/listings/[id]` (returning `404` for unknown IDs), `GET/POST /api/viewings` (validating non-empty `listingId`, `name`, `email`, `moveInDate`), `GET /api/roommates`, `GET/POST /api/messages` (rejecting empty/whitespace `body` with `400` and appending an optional realistic auto-reply from the roommate), and `GET /api/lifestyle`.

- [ ] **Step 6: Run all domain & API tests to verify they pass**

Run: `npx vitest run tests/domain tests/api`
Expected: PASS (all tests green).

- [ ] **Step 7: Commit**

```bash
git add src/lib src/data src/app/api tests/domain tests/api
git commit -m "feat: add UAE domain engines, curated seed data, and lightweight API routes"
```

---

### Task 3: Client State, Editorial Home Page & Accommodation Discovery (Grid + Map)

**Files:**
- Create: `src/context/app-state.tsx`
- Create: `src/app/page.tsx`
- Create: `src/app/explore/page.tsx`
- Create: `src/components/listing-card.tsx`
- Create: `src/components/uae-map-panel.tsx`
- Modify: `src/app/layout.tsx` (wrap with `AppStateProvider` and connect `Navbar` saved count)
- Test: `tests/components/explore-page.test.tsx`

**Interfaces:**
- Produces in `src/context/app-state.tsx`:
  - `AppStateProvider` and `useAppState()` returning `{ savedListingIds: string[]; toggleSavedListing: (id: string) => void; savedDealIds: string[]; toggleSavedDeal: (id: string) => void; userProfile: UserLifestyleProfile; setUserProfile: (p: UserLifestyleProfile) => void; connectedRoommateIds: string[]; connectRoommate: (id: string) => void; isShortlistOpen: boolean; setShortlistOpen: (open: boolean) => void }`
- Produces in `src/components/listing-card.tsx`:
  - `ListingCard({ listing, isSaved, onToggleSave, isHighlighted }: { listing: Listing; isSaved: boolean; onToggleSave: (id: string) => void; isHighlighted?: boolean })`
- Produces in `src/components/uae-map-panel.tsx`:
  - `UaeMapPanel({ listings, activeListingId, onSelectListing }: { listings: Listing[]; activeListingId: string | null; onSelectListing: (id: string) => void })`

- [ ] **Step 1: Write failing test for Explore page filtering & zero-match empty state**

Create `tests/components/explore-page.test.tsx`:
- Renders listings with verified badges, true monthly AED cost, and nearest Metro/Bus walk time.
- Selecting Emirate `"Abu Dhabi"` filters down to Abu Dhabi listings.
- Combining incompatible filters (`Abu Dhabi` + max budget `1500` + `Studio`) renders the zero-match empty state and clicking `"Reset all filters"` restores the full listing list (Review Focus #1).
- Clicking the save button on a listing card toggles its saved state (`aria-pressed="true"`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/components/explore-page.test.tsx`
Expected: FAIL because `src/app/explore/page.tsx` does not exist.

- [ ] **Step 3: Implement `AppStateProvider` with `localStorage` persistence and wire into `layout.tsx`**

Persist `savedListingIds`, `savedDealIds`, `userProfile`, and `connectedRoommateIds` under `sakan_uae_state_v1` safely (SSR-guarded).

- [ ] **Step 4: Implement `ListingCard`, `UaeMapPanel`, Home page (`src/app/page.tsx`), and Explore page (`src/app/explore/page.tsx`)**

- `src/app/page.tsx`: Editorial hero ("Rent in the UAE with zero guesswork"), quick search bar (Emirate, Housing Type, Max Budget AED -> navigates to `/explore` with query params), 3-pillar value showcase (Verified Housing, Compatible Roommates, Everyday UAE Living), featured verified listings strip, and lifestyle preview cards.
- `src/app/explore/page.tsx`: Sticky filter bar (search input, Emirate tabs, Housing Type, Budget slider/select, quick toggles for *Bills Included*, *≤10 min to Metro*, *Verified Video Tour*, *Gender Policy*, Sort dropdown), Grid / Split-Map view toggle, active filter chips, `UaeMapPanel` with interactive UAE hub price pins that highlight/scroll to the matching card, and a clean empty state with `"Reset all filters"`.

- [ ] **Step 5: Run Explore page tests to verify they pass**

Run: `npx vitest run tests/components/explore-page.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/context/app-state.tsx src/app/layout.tsx src/app/page.tsx src/app/explore/page.tsx src/components/listing-card.tsx src/components/uae-map-panel.tsx tests/components/explore-page.test.tsx
git commit -m "feat: build editorial home page and accommodation discovery with map view"
```

---

### Task 4: Listing Detail Page — Verified Media Tour, True-Cost Calculator & Viewing Modal

**Files:**
- Create: `src/app/listings/[id]/page.tsx`, `src/app/listings/[id]/not-found.tsx`
- Create: `src/components/media-tour-gallery.tsx`
- Create: `src/components/cost-breakdown-card.tsx`
- Create: `src/components/viewing-request-modal.tsx`
- Test: `tests/components/listing-detail.test.tsx`

**Interfaces:**
- Consumes: `calculateTrueCost` from `src/lib/cost-calculator.ts`, `LISTINGS` from `src/data/listings.ts`, `useAppState` from `src/context/app-state.tsx`.
- Produces:
  - `MediaTourGallery({ listing }: { listing: Listing })` — photo gallery + interactive **Verified Video Walkthrough** mode with clickable room chapters (e.g., *00:00 Entrance & Access*, *00:28 Bedroom & Storage*, *00:54 Kitchen & Appliances*, *01:18 Street & Metro Walk*) and inspection stamp.
  - `CostBreakdownCard({ listing }: { listing: Listing })` — interactive 1 / 4 / 12 cheque switcher displaying line-by-line AED monthly breakdown and upfront move-in total.
  - `ViewingRequestModal({ listing, isOpen, onClose }: { listing: Listing; isOpen: boolean; onClose: () => void })`

- [ ] **Step 1: Write failing tests for Listing Detail components**

Create `tests/components/listing-detail.test.tsx`:
- `CostBreakdownCard`: displays exact true monthly AED cost and upfront move-in cost; switching from `4 cheques` to `1 cheque` updates the monthly cost with the 1-cheque discount; renders `"Included"` for utilities when `billsIncluded: true` (Review Focus #2).
- `MediaTourGallery`: switches to Video Walkthrough tab and allows jumping between verified room chapters.
- `ViewingRequestModal`: submitting with empty name or move-in date shows inline validation error and does not show confirmation (Review Focus #5); submitting valid inputs shows confirmed booking reference.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/components/listing-detail.test.tsx`
Expected: FAIL because components do not exist yet.

- [ ] **Step 3: Implement `MediaTourGallery`, `CostBreakdownCard`, `ViewingRequestModal`, and Listing Detail route**

- `src/app/listings/[id]/page.tsx`: Calls `notFound()` when listing ID does not exist (Review Focus #4). Renders breadcrumb, verification header (inspected date, inspector name, Zero Hidden Fees badge), `MediaTourGallery`, Rental Conditions grid (min stay, notice period, gender policy, guests, curfew, furnishing, parking), Commute Times to UAE universities/hubs, and sticky right-hand `CostBreakdownCard` with Save and `"Request Verified Viewing"` CTA.
- `src/app/listings/[id]/not-found.tsx`: Branded Not Found card with button back to `/explore`.

- [ ] **Step 4: Run Listing Detail tests to verify they pass**

Run: `npx vitest run tests/components/listing-detail.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/listings src/components/media-tour-gallery.tsx src/components/cost-breakdown-card.tsx src/components/viewing-request-modal.tsx tests/components/listing-detail.test.tsx
git commit -m "feat: add listing detail page with video tour, true-cost breakdown, and viewing modal"
```

---

### Task 5: Roommate Hub & Full Real-Time Instagram-Style DM Chat System

**Files:**
- Create: `src/lib/chat-broker.ts`
- Create: `src/app/api/messages/stream/route.ts`, `src/app/api/messages/react/route.ts`, `src/app/api/messages/typing/route.ts`, `src/app/api/messages/read/route.ts`
- Modify: `src/app/api/messages/route.ts` (support threads, `replyToId`, `sharedListingId`, and SSE event broadcast)
- Create: `src/app/roommates/page.tsx`, `src/app/messages/page.tsx`
- Create: `src/components/roommate-card.tsx`, `src/components/lifestyle-profile-modal.tsx`
- Create: `src/components/messages-shell.tsx`, `src/components/chat-bubble.tsx`, `src/components/share-listing-popover.tsx`
- Modify: `src/components/navbar.tsx` (add `Messages` nav link with live unread count)
- Test: `tests/components/roommates-page.test.tsx`, `tests/components/messages-page.test.tsx`

**Interfaces:**
- Consumes: `calculateCompatibility` from `src/lib/compatibility.ts`, `ROOMMATES` from `src/data/roommates.ts`, `LISTINGS` from `src/data/listings.ts`, `useAppState` from `src/context/app-state.tsx`.
- Produces:
  - `chatBroker` in `src/lib/chat-broker.ts`: in-memory pub/sub (`subscribe(listener)`, `publish(event)`) broadcasting `{ type: "message" | "reaction" | "typing" | "read", threadId, payload }` over `GET /api/messages/stream` (SSE) so messages, reactions, typing indicators, and seen receipts update in real time across open browser tabs/clients without polling.
  - `MessagesShell({ initialThreadId }: { initialThreadId?: string })` in `src/components/messages-shell.tsx`: full Instagram DM-inspired split-pane layout (still strictly using the Sakan limestone/Gulf-teal palette, zero purple gradients, 4-point grid):
    - **Left Inbox Pane:** Thread search, filter pills (*All*, *Roommates*, *Landlords*), online dot, unread count badge, last message preview + timestamp, and "New chat" selector.
    - **Right Active Thread Pane:** Sticky header (avatar, active status, university/role, right info drawer toggle, and "Demo Identity" switcher to test live two-way chat across tabs or single-screen), grouped message clusters (tightened spacing + dynamic corner radii + avatar on cluster tail), date dividers, hover/double-click reaction bar, **Reply-to-message** quoted snippets, **Share Listing Card** attachment inside chat, live 3-dot typing indicator, and `"Seen"` / `"Delivered"` receipt on the latest outgoing message.
  - `RoommateCard`, `LifestyleProfileModal` on `/roommates`, where clicking `"Message"` navigates directly to `/messages?thread=<roommateId>`.

- [ ] **Step 1: Write failing tests for Roommates Hub and Real-Time Instagram-Style Messages**

Create `tests/components/roommates-page.test.tsx`:
- Renders roommate cards sorted by compatibility score descending, each showing a numeric `% match` badge in `[0, 100]` and at least one match reason (Review Focus #3).
- Editing lifestyle preferences via `"Edit My Match Profile"` updates compatibility scores live on the page.

Create `tests/components/messages-page.test.tsx`:
- Renders thread inbox list and active conversation pane with grouped message bubbles.
- Submitting whitespace-only text shows inline validation `"Please write a message before sending."` and does not send or append an empty message (Review Focus #5).
- Sending a valid message appends it to the active thread with delivery/seen status.
- Replying to a specific message displays the quoted preview above the composer and renders the quoted reference inside the sent bubble.
- Clicking a reaction button on a bubble toggles the reaction pill count.
- Sharing a listing from the composer embeds a clickable listing card inside the thread.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/components/roommates-page.test.tsx tests/components/messages-page.test.tsx`
Expected: FAIL because `/roommates`, `/messages`, and chat components do not exist yet.

- [ ] **Step 3: Implement real-time SSE broker (`src/lib/chat-broker.ts`) and `/api/messages/*` endpoints**

Implement `GET /api/messages/stream` (Server-Sent Events with heartbeat and clean disconnect cleanup), `POST /api/messages` (supports `body`, optional `replyToId`, optional `sharedListingId`, `senderId`, and publishes `message` event), `POST /api/messages/react`, `POST /api/messages/typing`, and `PATCH /api/messages/read`.

- [ ] **Step 4: Implement `RoommateCard`, `LifestyleProfileModal`, `/roommates`, `ChatBubble`, `ShareListingPopover`, `MessagesShell`, and `/messages`**

Connect `MessagesShell` to `EventSource("/api/messages/stream")` (with graceful fallback in jsdom/test environments) and `BroadcastChannel("sakan-chat")` for instant cross-tab sync, plus an optional live partner auto-reply toggle for single-tab demos. Add the `Messages` link to `Navbar`.

- [ ] **Step 5: Run Roommates & Messages tests to verify they pass**

Run: `npx vitest run tests/components/roommates-page.test.tsx tests/components/messages-page.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/chat-broker.ts src/app/api/messages src/app/roommates src/app/messages src/components/roommate-card.tsx src/components/lifestyle-profile-modal.tsx src/components/messages-shell.tsx src/components/chat-bubble.tsx src/components/share-listing-popover.tsx src/components/navbar.tsx tests/components/roommates-page.test.tsx tests/components/messages-page.test.tsx
git commit -m "feat: build roommate hub and full real-time Instagram-style DM chat system"
```

---

### Task 6: UAE Everyday Living Hub — Transit Routes, Affordable Eats & Student Discounts

**Files:**
- Create: `src/app/lifestyle/page.tsx`
- Create: `src/components/transit-explorer.tsx`
- Create: `src/components/food-spots-grid.tsx`
- Create: `src/components/discount-deals-grid.tsx`
- Test: `tests/components/lifestyle-page.test.tsx`

**Interfaces:**
- Consumes: `TRANSIT_ROUTES`, `FOOD_SPOTS`, `DISCOUNT_STORES` from `src/data/lifestyle.ts`, `findTransitRoutes` from `src/lib/transit-finder.ts`, `useAppState` from `src/context/app-state.tsx`.
- Produces:
  - `TransitExplorer({ routes }: { routes: TransitRoute[] })`
  - `FoodSpotsGrid({ spots }: { spots: FoodSpot[] })`
  - `DiscountDealsGrid({ deals, savedDealIds, onToggleSave }: ...)`

- [ ] **Step 1: Write failing tests for Lifestyle Hub**

Create `tests/components/lifestyle-page.test.tsx`:
- Defaults to **Public Transport** tab, displays Metro/Bus routes with Nol fare in `AED` and duration in `min`, and filters routes when selecting a residential area and destination hub.
- Switching to **Affordable Eats** tab filters spots by max meal price (e.g., `Under AED 25`).
- Switching to **Student Discounts** tab renders promo codes, toggles `"Saved"` state on a deal, and shows `"Copied"` feedback when clicking copy code.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/components/lifestyle-page.test.tsx`
Expected: FAIL because `src/app/lifestyle/page.tsx` does not exist yet.

- [ ] **Step 3: Implement `TransitExplorer`, `FoodSpotsGrid`, `DiscountDealsGrid`, and `src/app/lifestyle/page.tsx`**

- **Public Transport tab**: From-neighborhood and To-university/work-hub selectors, official-color Metro Red/Green/Tram/Bus step-by-step route timeline, Nol Student Blue Card 50% fare callout, and peak/off-peak frequency.
- **Affordable Eats tab**: Filterable by Emirate/area, max AED budget (`≤ AED 20`, `≤ AED 30`, `All`), and dietary/meal tags (Halal, Veg-friendly, Late-night, Student Combo).
- **Student Discounts tab**: Filterable by category (Groceries, Laundry, Fitness, Cafes, Pharmacy), digital Student Pass preview banner, one-click copy promo code, and save-to-shortlist button.

- [ ] **Step 4: Run Lifestyle tests to verify they pass**

Run: `npx vitest run tests/components/lifestyle-page.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/lifestyle src/components/transit-explorer.tsx src/components/food-spots-grid.tsx src/components/discount-deals-grid.tsx tests/components/lifestyle-page.test.tsx
git commit -m "feat: add UAE everyday living hub for transit, affordable eats, and student discounts"
```

---

### Task 7: Shortlist Drawer, Cross-Feature Polish & Full Verification

**Files:**
- Create: `src/components/shortlist-drawer.tsx`
- Modify: `src/app/layout.tsx` (mount `ShortlistDrawer` globally)
- Test: `tests/components/shortlist-drawer.test.tsx`

**Interfaces:**
- Consumes: `useAppState` from `src/context/app-state.tsx`, `LISTINGS` from `src/data/listings.ts`, `DISCOUNT_STORES` from `src/data/lifestyle.ts`.
- Produces: `ShortlistDrawer()` — slide-over panel showing saved listings (with quick link to detail + remove) and saved student deals.

- [ ] **Step 1: Write failing test for `ShortlistDrawer`**

Create `tests/components/shortlist-drawer.test.tsx`:
- Renders saved listings and saved deals from `AppStateProvider`.
- Clicking remove removes the item and updates the count.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/components/shortlist-drawer.test.tsx`
Expected: FAIL because `src/components/shortlist-drawer.tsx` does not exist yet.

- [ ] **Step 3: Implement `ShortlistDrawer` and mount in `src/app/layout.tsx`**

Include clean empty states with CTA links to `/explore` and `/lifestyle`, plus Escape-key close and backdrop click dismissal.

- [ ] **Step 4: Run full test suite and production build verification**

Run: `npx vitest run`
Expected: All test suites PASS with 0 failures.

Run: `npm run build`
Expected: Next.js production build succeeds with 0 TypeScript or build errors.

- [ ] **Step 5: Commit**

```bash
git add src/components/shortlist-drawer.tsx src/app/layout.tsx tests/components/shortlist-drawer.test.tsx
git commit -m "feat: add global shortlist drawer and verify full prototype build"
```
