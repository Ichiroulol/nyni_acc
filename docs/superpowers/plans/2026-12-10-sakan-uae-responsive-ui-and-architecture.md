# Sakan UAE — Lean Responsive UI (PC & Mobile) & Real-Time Chat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **Sakan**, a high-craft PC + Mobile UAE student & young-professional housing and lifestyle prototype with 10 verified UAE accommodations, transparent AED true-cost math, roommate matching, everyday UAE living guides, and a **fully real-time Instagram-style DM chat system**.

**Architecture:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4. Keep the architecture ruthlessly lean: showcase modules (`Explore`, `Listing Detail`, `Roommates`, `Lifestyle`) consume curated local TypeScript datasets and one pure `src/lib/domain.ts` engine directly (zero redundant CRUD routes, zero loading flashes, `localStorage` for user state). **Only the real-time Instagram-style DM system** runs a real backend: 2 Next.js route handlers (`/api/chat` + `/api/chat/stream` SSE) over a `globalThis`-safe pub/sub broker (`src/lib/chat-broker.ts`) plus `BroadcastChannel` for instant multi-tab sync.

**Tech Stack:** Next.js 16, React 19, TypeScript 5, Tailwind CSS v4, `lucide-react`, Google Fonts (`Plus Jakarta Sans`, `Instrument Serif`, `JetBrains Mono`), Vitest, React Testing Library.

**Spec:** User concept brief + 12 strict anti-slop rules + 10 UAE accommodations + full real-time Instagram-style DM requirement + PC/Mobile best practices + minimal tactile micro-motion.

---

## Global Constraints

- **12 Non-Negotiable Visual Rules:**
  1. No purple gradient (zero violet/lavender anywhere).
  2. No gradient text.
  3. No glow (at most 1 flat shadow tier: `0 1px 2px rgba(20,25,31,0.04), 0 4px 12px rgba(20,25,31,0.06)`).
  4. No glossy blobs.
  5. No emoji in nav or UI chrome (`lucide-react` icons only, decorative icons `aria-hidden="true"`).
  6. No pill/badge above the hero headline.
  7. Say what the website does plainly in the hero headline and subtitle.
  8. Cut hype words (no "revolutionary", "seamless", "elevate", "reimagine", "all-in-one").
  9. Don't center everything — left-aligned editorial layouts and asymmetric grids.
  10. Keep 1 main button per hero/section (secondary actions are plain text links or 1px outline controls).
  11. No fake reviews, star ratings, or fabricated testimonials.
  12. Strict 4-point spacing grid (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64px`).
- **Palette & Typography:**
  - Canvas `#FAF8F5` | Surface `#FFFFFF` | Surface Soft `#F2EEE8` | Hairline `#E5E0D8`
  - Ink `#14191F` | Secondary `#4A525D` | Muted `#6E7781`
  - Brand Gulf Teal `#0F5C5C` (active `#0B4747`) | Terracotta Accent `#C86D4B`
  - RTA Transit Official Colors: Red `#E21B22`, Green `#009A44`, Tram `#F58220`, Bus `#2563EB`
  - Fonts: `Plus Jakarta Sans` (UI/body), `Instrument Serif` (editorial display accents), `JetBrains Mono` (`tabular-nums` for AED currency, cheque math, timestamps, transit badges).
- **PC & Mobile Best Practices (Airbnb DESIGN.md + Taste Skill 2.5 + Vercel Web Interface Guidelines):**
  - **Viewports:** Verified at PC (`1440×900`, `1024×768`), Tablet (`768×1024`), and Phone (`390×844`, `320px` zero horizontal overflow).
  - **Touch & Mobile Ergonomics:** `≥44×44px` tap targets with `≥8px` gap, `touch-action: manipulation`, `overscroll-behavior: contain` on drawers/sheets/chat scrollers, `env(safe-area-inset-bottom)` on fixed mobile bars & chat composer, `16px` (`text-base`) input font size on mobile to prevent iOS Safari focus-zoom, hover effects scoped to `@media (hover: hover)` so mobile never gets stuck hover states, and tap-to-reveal alternatives for every hover action (e.g., DM reply/react).
  - **Accessibility & Craft:** Semantic `<button>`/`<Link>`/`<label>`, skip-to-content link, `aria-label` on icon buttons, visible `:focus-visible` ring (never bare `outline-none`), `aria-live="polite"` for chat & form errors, `Intl.NumberFormat`/`Intl.DateTimeFormat`, `min-w-0` + `truncate`/`break-words` on flex text children, URL query sync for Explore filters, Lifestyle tabs, and `/messages?thread=<id>`.
- **Minimal Tactile Micro-Motion:**
  - Compositor-only (`transform`, `opacity`, plus explicit `background-color`/`border-color` — **never** `transition-all`) using `cubic-bezier(0.22, 1, 0.36, 1)`:
    - Route entry (`src/app/template.tsx`): `150ms` opacity + `4px` upward settle.
    - Buttons: `120ms` press (`active:scale-[0.98]`).
    - Cards & photos: `2px` lift (`hover:-translate-y-0.5`, `180ms`), `1.02` framed photo zoom (`220ms`), `180ms` save-heart micro-pop.
    - Drawers/sheets: `200ms` slide + `150ms` scrim fade.
    - DM bubbles & reactions: `150ms` bubble settle (`translateY(6px) -> 0`), gentle reaction pop, calm 3-dot typing cadence.
  - Zero tilt, zero scroll-jacking, zero fade-in-on-scroll spam, fully disabled under `@media (prefers-reduced-motion: reduce)`.
- **Known Prototype Shortcuts (documented inline via `shortcut:` comments):**
  - Static seed data + `localStorage` for listings, roommates, viewings, and saved items (swap for DB/API later).
  - In-memory `globalThis` pub/sub store for real-time chat (swap for Redis/WebSockets when scaling multi-instance).

## Review Focus

1. **Zero-match filter combinations (PC & Mobile):** Combining incompatible filters (`Abu Dhabi` + `Max AED 1,500` + `Studio`) must show a clean empty state with removable chips and a one-click `"Reset all filters"` button. *(Pinned in Task 3)*
2. **True-cost arithmetic edge cases:** Listings with `billsIncluded: true`, `chillerFree: true`, or `agencyFeePercent: 0` must compute exact AED monthly & move-in totals across `1`, `4`, and `12` cheques without `NaN`, negatives, or double-counting. *(Pinned in Task 2 & Task 4)*
3. **Roommate compatibility bounds & partial profiles:** `calculateCompatibility()` must stay strictly in `[0, 100]` with deterministic match reasons for identical, opposite, and partial profiles. *(Pinned in Task 2 & Task 5)*
4. **Unknown listing IDs & stale `?thread=` params:** `/listings/non-existent-id` must render a branded `not-found.tsx` with a link to `/explore`; `/messages?thread=unknown` must fall back cleanly to the inbox without crashing. *(Pinned in Task 4 & Task 5)*
5. **Blank submissions, blocked dates & mobile chat ergonomics:** Whitespace-only DM messages or incomplete booking requests must show inline `aria-live="polite"` validation errors and never proceed; selecting already-booked/blocked dates or clicking final `"Book & Pay"` without a payment gateway must fail gracefully with a clear `"Payment gateway unavailable"` error state (never crash or fake-succeed); mobile DM active thread must provide tap-accessible Reply/React controls and safe-area composer padding. *(Pinned in Task 4 & Task 5)*

---

## PC vs Mobile UI Contract

| Surface | PC (`1024px – 1440px+`) | Phone (`320px – 767px`) |
|---|---|---|
| **Shell** | `72px` sticky top nav (`Sakan`, 4 links, `Saved (N)`). Max `1280px` (`px-8`). | `56px` compact top bar (`Sakan`, `Saved`) + fixed `60px + safe-area` bottom tab bar (4 tabs, unread dot). Auto-hides inside active DM thread & Listing Detail. |
| **Home (`/`)** | Single-screen asymmetric 12-col hero (7 cols left-aligned copy + 3-segment search bar + 1 Gulf-Teal CTA; 5 cols single `4:5` interior photo, no caption). Below: 3-up homes, DM preview, 3-up lifestyle. | Single-column left-aligned hero + compact `48px` search trigger (opens search sheet) + `16:10` photo; 1-up stacked cards (`px-4`). |
| **Explore (`/explore`)** | Inline sticky filter bar (`?emirate=&type=&max=...`) + `Grid / Split Map` toggle (58% 2-up cards / 42% sticky UAE pin map). | Sticky `"Filters (N)"` + `"Sort"` bar; Filters open in bottom sheet (`85dvh`, `overscroll-contain`); 1-up cards; floating `"Map"`/`"List"` pill above bottom tab bar. |
| **Listing Detail (`/listings/[id]`)** | `1120px` max; 3-photo mosaic + Video Tour toggle; 62/38 split with sticky **Hotel/Airbnb-style Booking & True-Cost rail** (Move-in/Move-out date calendar, guests stepper, 1/4/12 cheque selector, itemized AED total, `"Reserve & Pay"` checkout that fails cleanly at payment gateway + `"Message Landlord"` link). | Full-width `4:3` photo/video switcher; 1-col details + inline calendar & cost breakdown; sticky bottom bar (`True Monthly AED` + `48px` `"Reserve"` CTA opening bottom-sheet checkout). |
| **Messages (`/messages`)** | `calc(100dvh - 72px)` Instagram DM 2-pane (`320px` inbox rail + active thread + toggleable `280px` info panel) + `"Acting as: You / Partner"` demo switcher. | Native Instagram push-navigation: Inbox list first; tapping a thread opens `100dvh` full-screen chat (`56px` back-arrow header, `min-h-0 flex-1` scroller, tap-to-reveal Reply/React bar, sticky `16px`-font composer with safe-area bottom padding). |
| **Roommates & Lifestyle** | 3-col compatibility cards (`/roommates`); 3-tab Lifestyle hub (`?tab=transit\|food\|deals`) in 2–3 cols. | 1-col stacked cards, horizontal `44px` filter chips, bottom-sheet Match Profile editor. |

---

## Lean File Structure

```text
d:\DSA\
├── .gitignore, package.json, tsconfig.json, next.config.ts, postcss.config.mjs, vitest.config.ts
├── src/
│   ├── app/
│   │   ├── globals.css                    # 4-pt tokens, palette, hover-gated micro-motion, safe-area helpers
│   │   ├── layout.tsx                     # Root layout, Google Fonts, skip-link, AppStateProvider, Shell
│   │   ├── template.tsx                   # 150ms subtle route-entry settle (reduced-motion safe)
│   │   ├── page.tsx                       # Editorial Hero + Featured Homes + Pillar Previews
│   │   ├── explore/page.tsx               # PC Split-Map/Grid & Mobile Filter Sheet + Map Toggle
│   │   ├── listings/[id]/page.tsx         # Media/Video Tour, True-Cost Rail, Mobile Sticky Bar
│   │   ├── listings/[id]/not-found.tsx    # Branded 404 for unknown listing IDs
│   │   ├── roommates/page.tsx             # Compatibility-scored Roommate Hub + Match Profile Sheet
│   │   ├── messages/page.tsx              # Real-Time Instagram-Style DM (PC 2/3-pane, Mobile Push-Nav)
│   │   ├── lifestyle/page.tsx             # Transit, Affordable Eats, Student Discounts (?tab=)
│   │   └── api/chat/
│   │       ├── route.ts                   # GET threads/messages, POST send | react | typing | read
│   │       └── stream/route.ts            # GET SSE real-time stream (EventSource)
│   ├── lib/
│   │   ├── types.ts                       # Shared domain & real-time DM event types
│   │   ├── domain.ts                      # Pure engines: calculateTrueCost, filterListings, calculateCompatibility, findTransitRoutes, formatAed, formatRelativeTime
│   │   └── chat-broker.ts                 # globalThis-safe in-memory DM store + SSE pub/sub broker
│   ├── data/
│   │   ├── listings.ts                    # 10 verified UAE accommodations (Dubai, Abu Dhabi, Sharjah)
│   │   ├── roommates.ts                   # 8 UAE student & young-pro profiles
│   │   ├── messages.ts                    # Seeded roommate & landlord DM threads
│   │   └── lifestyle.ts                   # 8 transit routes, 8 food spots, 8 student discount stores
│   ├── context/
│   │   └── app-state.tsx                  # Client state (shortlist, deals, profile, unreadCount, isMobileThreadOpen)
│   └── components/
│       ├── shell.tsx                      # PC TopNav, Mobile TopBar, Mobile BottomTabBar, Footer, ShortlistDrawer
│       ├── listing-card.tsx               # Photo-first card with true-cost AED, transit walk, save micro-pop
│       ├── uae-map-panel.tsx              # Interactive UAE neighborhood pin map (PC split & Mobile full-screen)
│       ├── media-tour-gallery.tsx         # Photo mosaic + chaptered Verified Video Walkthrough player
│       ├── cost-breakdown-card.tsx        # Hotel/Airbnb date-range calendar, 1/4/12-cheque AED math, Mobile sticky CTA & Payment-Gateway failure checkout
│       ├── messages-shell.tsx             # Instagram-style real-time DM workspace + Share Listing + Info Panel
│       ├── chat-bubble.tsx                # Grouped DM bubble (tap/hover React & Reply, quote, shared listing card)
│       ├── roommate-card.tsx              # Compatibility-scored card + Match Profile modal/sheet
│       └── lifestyle-views.tsx            # TransitExplorer, FoodSpotsGrid, DiscountDealsGrid
└── tests/
    ├── setup.ts
    ├── domain.test.ts                     # Cost math, filters, compatibility, transit
    ├── chat-api.test.ts                   # Real-time SSE broker + /api/chat validation & actions
    └── ui.test.tsx                        # Shell, Explore empty-state, Detail cost/booking, Messages DM, Lifestyle
```

---

### Task 1: Project Scaffold, Responsive Shell (`shell.tsx`), Micro-Motion & Test Harness

**Files:**
- Create: `.gitignore`, `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`
- Create: `src/app/globals.css`, `src/app/layout.tsx`, `src/app/template.tsx`
- Create: `src/context/app-state.tsx`, `src/components/shell.tsx`
- Create: `tests/setup.ts`, `tests/shell.test.tsx`

**Interfaces:**
- Produces `AppStateProvider` & `useAppState()` in `src/context/app-state.tsx` (`savedListingIds`, `toggleSavedListing`, `savedDealIds`, `toggleSavedDeal`, `userProfile`, `setUserProfile`, `unreadMessagesCount`, `setUnreadMessagesCount`, `isMobileThreadOpen`, `setMobileThreadOpen`, `isShortlistOpen`, `setShortlistOpen`).
- Produces `Shell` in `src/components/shell.tsx` (PC `72px` top nav, Mobile `56px` top bar + `60px` safe-area bottom tab bar that auto-hides when `isMobileThreadOpen` is true or on `/listings/[id]`, clean footer hidden on `/messages`, and responsive `ShortlistDrawer` — right slide-over on PC, bottom sheet on Mobile).

- [ ] **Step 1: Initialize Git, install dependencies, and configure Next.js + Vitest**

Initialize git in `d:\DSA`, create `package.json` (`next`, `react`, `react-dom`, `lucide-react`, `tailwindcss`, `@tailwindcss/postcss`, `typescript`, `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`), `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `tests/setup.ts`, and run `npm install`.

- [ ] **Step 2: Write failing test for `Shell` & `ShortlistDrawer` (`tests/shell.test.tsx`)**

Assert: skip-to-content link exists, `Sakan` wordmark + 4 links (`Explore`, `Roommates`, `Messages`, `Lifestyle`) render with zero emojis, `Saved` opens the shortlist drawer and displays saved items/empty state, and mobile bottom nav hides when `isMobileThreadOpen` is true.

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run tests/shell.test.tsx`
Expected: FAIL because `src/components/shell.tsx` does not exist.

- [ ] **Step 4: Implement `globals.css` (palette, 4-pt tokens, hover-gated micro-motion, reduced-motion), `template.tsx`, `app-state.tsx`, `shell.tsx`, and `layout.tsx`**

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run tests/shell.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add .gitignore package.json package-lock.json tsconfig.json next.config.ts postcss.config.mjs vitest.config.ts src/app/globals.css src/app/layout.tsx src/app/template.tsx src/context/app-state.tsx src/components/shell.tsx tests/setup.ts tests/shell.test.tsx
git commit -m "chore: scaffold Next.js app, PC/mobile shell, micro-motion tokens, and test harness"
```

---

### Task 2: Domain Types, Pure Engines (`domain.ts`) & Curated UAE Seed Data (10 Accommodations)

**Files:**
- Create: `src/lib/types.ts`, `src/lib/domain.ts`
- Create: `src/data/listings.ts`, `src/data/roommates.ts`, `src/data/messages.ts`, `src/data/lifestyle.ts`
- Test: `tests/domain.test.ts`

**Interfaces:**
- Produces in `src/lib/types.ts`: `Emirate`, `HousingType`, `ChequePlan`, `Listing` (including `bookedDateRanges: { start: string; end: string }[]` and `maxGuests: number`), `ListingFilters`, `UserLifestyleProfile`, `RoommateProfile`, `ChatThread`, `ChatMessage`, `ChatRealtimeEvent`, `TransitRoute`, `FoodSpot`, `DiscountStore`.
- Produces in `src/lib/domain.ts`:
  - `calculateTrueCost(listing: Listing, cheques: ChequePlan)`
  - `calculateStayQuote(listing: Listing, checkIn: string, checkOut: string, cheques: ChequePlan): { nights: number; monthsEquivalent: number; stayRentAed: number; utilitiesAed: number; depositAed: number; agencyFeeAed: number; ejariFeeAed: number; totalDueNowAed: number; monthlyEffectiveAed: number }`
  - `isDateBlocked(dateIso: string, listing: Listing): boolean` & `rangeHasBlockedDate(startIso: string, endIso: string, listing: Listing): boolean`
  - `filterListings(listings: Listing[], filters: ListingFilters)`
  - `calculateCompatibility(user: Partial<UserLifestyleProfile>, candidate: RoommateProfile)`
  - `findTransitRoutes(routes: TransitRoute[], fromArea: string, toHub: string)`
  - `formatAed(amount: number): string`, `formatRelativeTime(iso: string): string`

- [ ] **Step 1: Write failing unit tests in `tests/domain.test.ts`**

Pin Review Focus #2 and #3:
- `calculateTrueCost` & `calculateStayQuote`: `billsIncluded: true` + `chillerFree: true` + `agencyFeePercent: 0` returns `utilitiesMonthlyAed === 0`, `agencyFeeAed === 0`, no `NaN`; non-inclusive listing sums base + DEWA + chiller + Wi-Fi, applies 4% 1-cheque discount, and computes upfront move-in total + exact multi-night/month stay quote.
- `isDateBlocked` & `rangeHasBlockedDate`: returns `true` for dates before `availableFrom` or inside `bookedDateRanges`, and prevents selecting a range that spans a booked block.
- `filterListings`: filters by emirate, housingType, true-cost maxMonthlyAed, nearMetroOnly (`<= 10 min`), videoTourOnly, genderPolicy, and search query; sorts by `price-asc` and `walk-asc`.
- `calculateCompatibility`: returns integer in `[0, 100]` + non-empty `reasons` for identical, opposite, and partial profiles.
- `findTransitRoutes`: case-insensitive match by area and hub.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/domain.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/types.ts`, `src/lib/domain.ts`, and all 4 UAE datasets**

Author the **10 verified UAE accommodations** in `src/data/listings.ts`:
1. `dubai-jlt-cluster-d-studio` — JLT Cluster D Studio (AED 4,600, chiller-free, 4 min DMCC Metro Red, 1/4/12 cheques, Any, Video)
2. `dubai-academic-city-private` — Academic City Private Room (AED 2,250, all bills, 0% fee, 5 min Bus 365, 1/4/12 cheques, Female Only, Video)
3. `dubai-barsha-heights-ensuite` — Barsha Heights En-Suite (AED 3,100, all bills + chiller-free, 6 min Internet City Metro Red, 4/12 cheques, Any, Video)
4. `dubai-marina-shared-twin` — Marina Walk Shared Twin (AED 2,400, all bills, 3 min Marina Tram, 12 cheques, Female Only, Video)
5. `dubai-al-nahda-budget-shared` — Al Nahda 1 Budget Shared (AED 1,650, all bills, 7 min Stadium Metro Green, 12 cheques, Male Only, Photos)
6. `dubai-knowledge-park-private` — Knowledge Park Private Room (AED 3,450, chiller-free, 5 min Knowledge Village Tram, 1/4 cheques, Any, Video)
7. `dubai-difc-1br-modern` — DIFC Gate Avenue 1BR (AED 6,400, separate DEWA/chiller + 5% agency + Ejari, 4 min Financial Centre Metro Red, 1/4 cheques, Any, Video)
8. `dubai-discovery-gardens-studio` — Discovery Gardens Studio (AED 3,550, chiller-free, 6 min The Gardens Metro Red, 1/4/12 cheques, Any, Video)
9. `abudhabi-reem-island-studio` — Al Reem Island Waterfront Studio (AED 4,200, chiller-free, 4 min Bus 63/67, 1/4 cheques, Any, Video)
10. `sharjah-university-city-private` — Muwaileh / University City Private Room (AED 1,850, all bills, 5 min Bus E307, 4/12 cheques, Male Only, Video)

Also author 8 UAE roommate profiles (`roommates.ts`), 5 seeded Instagram DM threads (`messages.ts`), and 8 transit routes / 8 affordable food spots / 8 student discount stores (`lifestyle.ts`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/domain.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/domain.ts src/data tests/domain.test.ts
git commit -m "feat: add pure UAE domain engines and 10 verified accommodations dataset"
```

---

### Task 3: Responsive Home (`/`) & Accommodation Discovery (`/explore`) — PC Split-Map + Mobile Filter Sheet

**Files:**
- Create: `src/app/page.tsx`, `src/app/explore/page.tsx`
- Create: `src/components/listing-card.tsx`, `src/components/uae-map-panel.tsx`
- Test: `tests/explore.test.tsx`

**Interfaces:**
- Consumes: `LISTINGS`, `filterListings`, `calculateTrueCost`, `formatAed`, `useAppState`.
- Produces: `ListingCard` (photo-first `aspect-[4/3]`, zero caption under photo, hover `1.02` photo zoom + `2px` lift, `44×44px` save heart with `180ms` pop), `UaeMapPanel` (clickable AED price pins).

- [ ] **Step 1: Write failing tests in `tests/explore.test.tsx`**

Assert: renders 10 listings with `tabular-nums` true monthly AED; filtering by `Abu Dhabi` narrows list; incompatible filters (`Abu Dhabi` + `Max AED 1,500` + `Studio`) render zero-match empty state and clicking `"Reset all filters"` restores all 10 (Review Focus #1); clicking Save toggles `aria-pressed="true"`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/explore.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `ListingCard`, `UaeMapPanel`, Home (`/`), and Explore (`/explore`)**

- **Home:** Left-aligned asymmetric PC hero (no pill above `h1`, plain headline + subtitle, 3-segment search bar with 1 Gulf-Teal button, single `4:5` interior photo) and mobile `48px` search trigger + `16:10` photo.
- **Explore:** URL query-param sync; PC inline filter bar + `Grid / Split Map` toggle; Mobile `"Filters"` bottom sheet (`overscroll-contain`) + floating `"Map"`/`"List"` pill above bottom tab bar.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/explore.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx src/app/explore/page.tsx src/components/listing-card.tsx src/components/uae-map-panel.tsx tests/explore.test.tsx
git commit -m "feat: build PC and mobile home and explore pages with split-map and filter sheet"
```

---

### Task 4: Listing Detail (`/listings/[id]`) — Verified Video Tour, Hotel-Style Booking Calendar & Payment-Fail Checkout

**Files:**
- Create: `src/app/listings/[id]/page.tsx`, `src/app/listings/[id]/not-found.tsx`
- Create: `src/components/media-tour-gallery.tsx`, `src/components/cost-breakdown-card.tsx`
- Test: `tests/listing-detail.test.tsx`

**Interfaces:**
- Consumes: `LISTINGS`, `calculateTrueCost`, `calculateStayQuote`, `isDateBlocked`, `rangeHasBlockedDate`, `formatAed`, `useAppState`.
- Produces: `MediaTourGallery` (photo mosaic + chaptered Verified Video Walkthrough), `CostBreakdownCard` (PC sticky right-rail + Mobile sticky bottom bar featuring:
  - **Interactive Availability Calendar** (`40×40px` day cells, month navigation, disabled/crossed-out `bookedDateRanges`, click Check-in -> click Check-out range highlighting)
  - **Guests stepper** (1 to `maxGuests`) + **Cheque Plan (`1 / 4 / 12`)** switcher
  - **Itemized Stay & True-Cost Breakdown** (stay rent, DEWA/chiller/Wi-Fi, deposit, agency fee, Ejari, total due now)
  - **Booking Checkout Modal/Sheet:** validates Name, Email, Phone; clicking **"Confirm & Pay AED X"** runs a brief `500ms` `"Connecting to UAE payment gateway…"` state and **fails cleanly with a clear error banner** (`"Booking failed: Payment gateway unavailable (503). No charge was made."`), offering `"Retry"`, `"Message Landlord"`, or `"Save to Shortlist"`).

- [ ] **Step 1: Write failing tests in `tests/listing-detail.test.tsx`**

Assert: `CostBreakdownCard` computes exact true monthly AED & stay total across `1 / 4 / 12` cheques and displays `"Included"` when `billsIncluded: true` (Review Focus #2); calendar disables booked dates and lets user pick a valid check-in/check-out range; `MediaTourGallery` switches to Video Tour and changes chapters; submitting checkout with blank name/email displays inline `aria-live="polite"` validation errors (Review Focus #5); submitting valid checkout details and clicking `"Confirm & Pay"` transitions cleanly to the `"Payment gateway unavailable"` failure state (`role="alert"`) without fake-confirming.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/listing-detail.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `MediaTourGallery`, `CostBreakdownCard`, `/listings/[id]/page.tsx` (calling `notFound()` for unknown IDs — Review Focus #4), and `not-found.tsx`**

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/listing-detail.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/listings src/components/media-tour-gallery.tsx src/components/cost-breakdown-card.tsx tests/listing-detail.test.tsx
git commit -m "feat: build listing detail page with video tour, booking calendar, and payment-fail checkout"
```

---

### Task 5: Full Real-Time Instagram-Style DM Chat (`/messages` + SSE) & Roommates Hub (`/roommates`)

**Files:**
- Create: `src/lib/chat-broker.ts`
- Create: `src/app/api/chat/route.ts`, `src/app/api/chat/stream/route.ts`
- Create: `src/app/messages/page.tsx`, `src/app/roommates/page.tsx`
- Create: `src/components/chat-bubble.tsx`, `src/components/messages-shell.tsx`, `src/components/roommate-card.tsx`
- Test: `tests/chat-api.test.ts`, `tests/messages-and-roommates.test.tsx`

**Interfaces:**
- Produces `chatBroker` in `src/lib/chat-broker.ts` (`globalThis`-backed in-memory thread/message store + `subscribe(fn)` / `publish(event)` for `message | reaction | typing | read`).
- Produces `GET/POST /api/chat` and `GET /api/chat/stream` (SSE with heartbeat + abort cleanup).
- Produces `MessagesShell({ initialThreadId })`:
  - **PC:** `calc(100dvh - 72px)` 2-pane (`320px` inbox + active thread) + toggleable `280px` info panel + `"Acting as: You / Partner"` demo switcher + optional `"Auto-reply"` toggle.
  - **Mobile (`< 768px`):** Native push-navigation (Inbox -> `100dvh` full-screen Active Thread with `56px` back header, `overscroll-contain` scroller, tap-to-reveal Reply/React toolbar, `16px` font composer with `env(safe-area-inset-bottom)`).
  - Instagram DM details: grouped bubble clusters (dynamic radii + tail avatar), date dividers, quoted Reply-to-message, double-click & tap reactions, Share Listing Card attachment, live 3-dot typing indicator, `"Seen"`/`"Delivered"` receipts, live `EventSource("/api/chat/stream")` + `BroadcastChannel("sakan-chat")`.

- [ ] **Step 1: Write failing tests in `tests/chat-api.test.ts` and `tests/messages-and-roommates.test.tsx`**

- `tests/chat-api.test.ts`: whitespace-only `send` returns `400` (Review Focus #5); valid `send` stores and publishes `message` event; `react` toggles reaction and publishes `reaction`; `read` marks messages `"seen"` and publishes `read`.
- `tests/messages-and-roommates.test.tsx`: Roommates Hub sorts by compatibility `[0, 100]%` and live re-scores on profile edit (Review Focus #3); Messages page handles unknown `?thread=invalid` cleanly (Review Focus #4), blocks blank sends with `"Please write a message before sending."` (Review Focus #5), supports quoted Reply, toggles Reactions (accessible via button click for touch), and embeds a clickable Shared Listing Card.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/chat-api.test.ts tests/messages-and-roommates.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `chat-broker.ts`, `/api/chat/route.ts`, `/api/chat/stream/route.ts`, `ChatBubble`, `MessagesShell`, `/messages`, `RoommateCard`, and `/roommates`**

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/chat-api.test.ts tests/messages-and-roommates.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/chat-broker.ts src/app/api/chat src/app/messages src/app/roommates src/components/chat-bubble.tsx src/components/messages-shell.tsx src/components/roommate-card.tsx tests/chat-api.test.ts tests/messages-and-roommates.test.tsx
git commit -m "feat: implement full real-time Instagram-style DM chat system and roommate hub"
```

---

### Task 6: Everyday UAE Living Hub (`/lifestyle`) & Final Responsive + Build Verification

**Files:**
- Create: `src/app/lifestyle/page.tsx`, `src/components/lifestyle-views.tsx`
- Test: `tests/lifestyle.test.tsx`

**Interfaces:**
- Consumes: `TRANSIT_ROUTES`, `FOOD_SPOTS`, `DISCOUNT_STORES`, `findTransitRoutes`, `formatAed`, `useAppState`.
- Produces: `/lifestyle` with URL-synced `?tab=transit|food|deals` tabs (`TransitExplorer`, `FoodSpotsGrid`, `DiscountDealsGrid`).

- [ ] **Step 1: Write failing tests in `tests/lifestyle.test.tsx`**

Assert: defaults to Public Transport with RTA badges & Nol AED fares and filters by area/hub; Affordable Eats filters by max AED meal price; Student Discounts toggles Saved state and shows `"Copied"` when copying promo code.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/lifestyle.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `src/components/lifestyle-views.tsx` and `src/app/lifestyle/page.tsx`**

- [ ] **Step 4: Run full test suite, `web-design-guidelines` audit, and `npm run build`**

Run: `npx vitest run` -> Expected: 100% PASS.
Run: `npm run build` -> Expected: Clean Next.js production build with 0 errors.
Audit: confirm zero `transition-all`, zero purple/violet, zero emojis in nav, `aria-label` on icon buttons, `tabular-nums` on AED figures, `16px` mobile inputs, `≥44px` tap targets, and live two-tab SSE messaging on `/messages`.

- [ ] **Step 5: Commit**

```bash
git add src/app/lifestyle src/components/lifestyle-views.tsx tests/lifestyle.test.tsx
git commit -m "feat: add UAE everyday living hub and verify full responsive build"
```
