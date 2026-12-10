"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, Map as MapIcon, SlidersHorizontal, X } from "lucide-react";
import { LISTINGS } from "@/data/listings";
import { filterListings, formatAed } from "@/lib/domain";
import type { Emirate, HousingType, ListingFilters } from "@/lib/types";
import { ListingCard } from "@/components/listing-card";
import { UaeMapPanel } from "@/components/uae-map-panel";
import { useAppState } from "@/context/app-state";

function ExploreContent() {
  const router = useRouter();
  const pathname = usePathname() || "/explore";
  const searchParams = useSearchParams();
  const { savedListingIds, toggleSavedListing } = useAppState();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [emirate, setEmirate] = useState<Emirate | "All">(
    (searchParams.get("emirate") as Emirate | "All") || "All"
  );
  const [housingType, setHousingType] = useState<HousingType | "All">(
    (searchParams.get("type") as HousingType | "All") || "All"
  );
  const [maxBudget, setMaxBudget] = useState<string>(searchParams.get("max") ?? "All");
  const [billsIncludedOnly, setBillsIncludedOnly] = useState(
    searchParams.get("bills") === "1"
  );
  const [nearMetroOnly, setNearMetroOnly] = useState(searchParams.get("metro") === "1");
  const [videoTourOnly, setVideoTourOnly] = useState(searchParams.get("video") === "1");
  const [genderPolicy, setGenderPolicy] = useState<"All" | "Any" | "Female Only" | "Male Only">(
    (searchParams.get("gender") as "All" | "Any" | "Female Only" | "Male Only") || "All"
  );
  const [sortBy, setSortBy] = useState<NonNullable<ListingFilters["sortBy"]>>(
    (searchParams.get("sort") as NonNullable<ListingFilters["sortBy"]>) || "recommended"
  );

  const [viewMode, setViewMode] = useState<"split" | "grid">("split");
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [activeListingId, setActiveListingId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (emirate !== "All") params.set("emirate", emirate);
    if (housingType !== "All") params.set("type", housingType);
    if (maxBudget !== "All") params.set("max", maxBudget);
    if (billsIncludedOnly) params.set("bills", "1");
    if (nearMetroOnly) params.set("metro", "1");
    if (videoTourOnly) params.set("video", "1");
    if (genderPolicy !== "All") params.set("gender", genderPolicy);
    if (sortBy !== "recommended") params.set("sort", sortBy);
    const next = params.toString();
    router.replace(`${pathname}${next ? `?${next}` : ""}`, { scroll: false });
  }, [
    query,
    emirate,
    housingType,
    maxBudget,
    billsIncludedOnly,
    nearMetroOnly,
    videoTourOnly,
    genderPolicy,
    sortBy,
    pathname,
    router,
  ]);

  const filters: ListingFilters = useMemo(
    () => ({
      query,
      emirate,
      housingType,
      maxMonthlyAed: maxBudget === "All" ? undefined : Number(maxBudget),
      billsIncludedOnly,
      nearMetroOnly,
      videoTourOnly,
      genderPolicy,
      sortBy,
    }),
    [
      query,
      emirate,
      housingType,
      maxBudget,
      billsIncludedOnly,
      nearMetroOnly,
      videoTourOnly,
      genderPolicy,
      sortBy,
    ]
  );

  const results = useMemo(() => filterListings(LISTINGS, filters), [filters]);

  const activeChips: { label: string; clear: () => void }[] = [];
  if (query.trim()) activeChips.push({ label: `Search: ${query}`, clear: () => setQuery("") });
  if (emirate !== "All") activeChips.push({ label: emirate, clear: () => setEmirate("All") });
  if (housingType !== "All")
    activeChips.push({ label: housingType, clear: () => setHousingType("All") });
  if (maxBudget !== "All")
    activeChips.push({
      label: `Max ${formatAed(Number(maxBudget))}`,
      clear: () => setMaxBudget("All"),
    });
  if (billsIncludedOnly)
    activeChips.push({ label: "Bills included", clear: () => setBillsIncludedOnly(false) });
  if (nearMetroOnly)
    activeChips.push({ label: "≤10 min transit", clear: () => setNearMetroOnly(false) });
  if (videoTourOnly)
    activeChips.push({ label: "Video tour", clear: () => setVideoTourOnly(false) });
  if (genderPolicy !== "All")
    activeChips.push({ label: genderPolicy, clear: () => setGenderPolicy("All") });

  const resetAllFilters = () => {
    setQuery("");
    setEmirate("All");
    setHousingType("All");
    setMaxBudget("All");
    setBillsIncludedOnly(false);
    setNearMetroOnly(false);
    setVideoTourOnly(false);
    setGenderPolicy("All");
    setSortBy("recommended");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14191F] md:text-3xl">
            Accommodation in the UAE
          </h1>
          <p className="mt-1 text-sm text-[#4A525D]">
            <span className="tabular-nums font-semibold text-[#14191F]">
              {results.length} verified {results.length === 1 ? "home" : "homes"}
            </span>{" "}
            filtered by true monthly AED cost.
          </p>
        </div>

        {/* Desktop view toggle */}
        <div className="hidden md:flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode("split")}
            className={`btn-tactile inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium ${
              viewMode === "split"
                ? "border-[#0F5C5C] bg-[#0F5C5C] text-white"
                : "border-[#E5E0D8] bg-white text-[#14191F]"
            }`}
          >
            <MapIcon className="h-4 w-4" aria-hidden="true" />
            <span>Split Map</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`btn-tactile inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium ${
              viewMode === "grid"
                ? "border-[#0F5C5C] bg-[#0F5C5C] text-white"
                : "border-[#E5E0D8] bg-white text-[#14191F]"
            }`}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            <span>Grid</span>
          </button>
        </div>
      </div>

      {/* Mobile compact filter + sort bar */}
      <div className="mt-4 flex items-center gap-2 md:hidden">
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className="btn-tactile inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-4 text-sm font-semibold text-[#14191F]"
        >
          <SlidersHorizontal className="h-4 w-4 text-[#0F5C5C]" aria-hidden="true" />
          <span>Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ""}</span>
        </button>

        <label className="sr-only" htmlFor="mobile-sort">
          Sort homes
        </label>
        <select
          id="mobile-sort"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as NonNullable<ListingFilters["sortBy"]>)}
          className="h-11 rounded-lg border border-[#E5E0D8] bg-white px-3 text-base font-medium text-[#14191F]"
        >
          <option value="recommended">Recommended</option>
          <option value="price-asc">Lowest true cost</option>
          <option value="price-desc">Highest cost</option>
          <option value="walk-asc">Closest to transit</option>
        </select>
      </div>

      {/* Desktop inline filter bar */}
      <div className="mt-5 hidden md:block rounded-[14px] border border-[#E5E0D8] bg-white p-4">
        <div className="grid grid-cols-5 gap-3">
          <div>
            <label htmlFor="filter-query" className="block text-xs font-semibold text-[#4A525D]">
              Search area or station
            </label>
            <input
              id="filter-query"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="JLT, DMCC, Academic City…"
              className="mt-1 h-10 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-sm text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
            />
          </div>

          <div>
            <label htmlFor="filter-emirate" className="block text-xs font-semibold text-[#4A525D]">
              Emirate
            </label>
            <select
              id="filter-emirate"
              value={emirate}
              onChange={(e) => setEmirate(e.target.value as Emirate | "All")}
              className="mt-1 h-10 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-sm text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
            >
              <option value="All">All Emirates</option>
              <option value="Dubai">Dubai</option>
              <option value="Abu Dhabi">Abu Dhabi</option>
              <option value="Sharjah">Sharjah</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-type" className="block text-xs font-semibold text-[#4A525D]">
              Housing Type
            </label>
            <select
              id="filter-type"
              value={housingType}
              onChange={(e) => setHousingType(e.target.value as HousingType | "All")}
              className="mt-1 h-10 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-sm text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
            >
              <option value="All">All types</option>
              <option value="Studio">Studio</option>
              <option value="Private Room">Private Room</option>
              <option value="Shared Room">Shared Room</option>
              <option value="1BR Apartment">1BR Apartment</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-budget" className="block text-xs font-semibold text-[#4A525D]">
              Max Monthly Budget
            </label>
            <select
              id="filter-budget"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-sm text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
            >
              <option value="All">Any budget</option>
              <option value="1500">AED 1,500</option>
              <option value="2500">AED 2,500</option>
              <option value="3800">AED 3,800</option>
              <option value="5000">AED 5,000</option>
              <option value="7500">AED 7,500</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-xs font-semibold text-[#4A525D]">
              Sort by
            </label>
            <select
              id="filter-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as NonNullable<ListingFilters["sortBy"]>)}
              className="mt-1 h-10 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-sm text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
            >
              <option value="recommended">Recommended</option>
              <option value="price-asc">Lowest true cost</option>
              <option value="price-desc">Highest cost</option>
              <option value="walk-asc">Closest to Metro/Tram</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E5E0D8] pt-3">
          <button
            type="button"
            aria-pressed={billsIncludedOnly}
            onClick={() => setBillsIncludedOnly((v) => !v)}
            className={`btn-tactile rounded-full border px-3 py-1.5 text-xs font-medium ${
              billsIncludedOnly
                ? "border-[#0F5C5C] bg-[#0F5C5C] text-white"
                : "border-[#E5E0D8] bg-[#FAF8F5] text-[#14191F]"
            }`}
          >
            Bills included
          </button>
          <button
            type="button"
            aria-pressed={nearMetroOnly}
            onClick={() => setNearMetroOnly((v) => !v)}
            className={`btn-tactile rounded-full border px-3 py-1.5 text-xs font-medium ${
              nearMetroOnly
                ? "border-[#0F5C5C] bg-[#0F5C5C] text-white"
                : "border-[#E5E0D8] bg-[#FAF8F5] text-[#14191F]"
            }`}
          >
            ≤10 min to transit
          </button>
          <button
            type="button"
            aria-pressed={videoTourOnly}
            onClick={() => setVideoTourOnly((v) => !v)}
            className={`btn-tactile rounded-full border px-3 py-1.5 text-xs font-medium ${
              videoTourOnly
                ? "border-[#0F5C5C] bg-[#0F5C5C] text-white"
                : "border-[#E5E0D8] bg-[#FAF8F5] text-[#14191F]"
            }`}
          >
            Verified video tour
          </button>

          <select
            aria-label="Gender policy"
            value={genderPolicy}
            onChange={(e) =>
              setGenderPolicy(e.target.value as "All" | "Any" | "Female Only" | "Male Only")
            }
            className="rounded-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#14191F]"
          >
            <option value="All">Gender: Any policy</option>
            <option value="Any">Mixed / Any</option>
            <option value="Female Only">Female Only</option>
            <option value="Male Only">Male Only</option>
          </select>
        </div>
      </div>

      {/* Active filter pills */}
      {activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.clear}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[#E5E0D8] bg-white px-3 py-1 text-xs font-medium text-[#14191F] hover:border-[#0F5C5C]"
            >
              <span>{chip.label}</span>
              <X className="h-3.5 w-3.5 text-[#6E7781]" aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs font-semibold text-[#0F5C5C] underline px-2 py-1"
          >
            Reset all
          </button>
        </div>
      )}

      {/* Results area */}
      {results.length === 0 ? (
        <div className="mt-8 rounded-[14px] border border-[#E5E0D8] bg-white p-8 text-left">
          <h2 className="text-lg font-bold text-[#14191F]">No homes match these filters</h2>
          <p className="mt-1 text-sm text-[#4A525D]">
            Try increasing your monthly AED budget or clearing one of your active filters.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="btn-tactile mt-4 inline-flex h-11 items-center rounded-lg bg-[#0F5C5C] px-4 text-sm font-semibold text-white hover:bg-[#0B4747]"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="mt-6">
          {/* Mobile Map View */}
          {mobileView === "map" && (
            <div className="md:hidden h-[68dvh]">
              <UaeMapPanel
                listings={results}
                activeListingId={activeListingId}
                onSelectListing={setActiveListingId}
              />
            </div>
          )}

          {/* Grid / Split Layout */}
          <div
            className={`${mobileView === "map" ? "hidden md:grid" : "grid"} gap-6 ${
              viewMode === "split" ? "lg:grid-cols-12" : "lg:grid-cols-1"
            }`}
          >
            <div
              className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
                viewMode === "split" ? "lg:col-span-7" : "lg:grid-cols-3"
              }`}
            >
              {results.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  isSaved={savedListingIds.includes(listing.id)}
                  onToggleSave={toggleSavedListing}
                  isHighlighted={activeListingId === listing.id}
                />
              ))}
            </div>

            {viewMode === "split" && (
              <div className="hidden lg:block lg:col-span-5">
                <div className="sticky top-24 h-[calc(100dvh-120px)]">
                  <UaeMapPanel
                    listings={results}
                    activeListingId={activeListingId}
                    onSelectListing={setActiveListingId}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Floating Map/List Toggle Pill */}
      {results.length > 0 && (
        <div className="fixed bottom-20 left-1/2 z-30 -translate-x-1/2 md:hidden">
          <button
            type="button"
            onClick={() => setMobileView((v) => (v === "list" ? "map" : "list"))}
            className="btn-tactile inline-flex h-11 items-center gap-2 rounded-full bg-[#14191F] px-5 text-sm font-semibold text-white shadow-flat-card"
          >
            {mobileView === "list" ? (
              <>
                <MapIcon className="h-4 w-4" aria-hidden="true" />
                <span>Map</span>
              </>
            ) : (
              <>
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                <span>List</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Mobile Filter Bottom Sheet */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter homes"
        >
          <div
            aria-hidden="true"
            onClick={() => setMobileSheetOpen(false)}
            className="motion-scrim fixed inset-0 bg-[#14191F]/40"
          />
          <div className="motion-sheet-up relative z-10 flex max-h-[85dvh] w-full flex-col rounded-t-2xl bg-white">
            <div className="flex items-center justify-between border-b border-[#E5E0D8] px-4 py-3">
              <h2 className="text-base font-semibold text-[#14191F]">Filter homes</h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileSheetOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-[#4A525D]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
              <div>
                <label htmlFor="m-query" className="block text-xs font-semibold text-[#4A525D]">
                  Search area or station
                </label>
                <input
                  id="m-query"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="JLT, DMCC, Academic City…"
                  className="mt-1 h-11 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-base text-[#14191F]"
                />
              </div>
              <div>
                <label htmlFor="m-emirate" className="block text-xs font-semibold text-[#4A525D]">
                  Emirate
                </label>
                <select
                  id="m-emirate"
                  value={emirate}
                  onChange={(e) => setEmirate(e.target.value as Emirate | "All")}
                  className="mt-1 h-11 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-base text-[#14191F]"
                >
                  <option value="All">All Emirates</option>
                  <option value="Dubai">Dubai</option>
                  <option value="Abu Dhabi">Abu Dhabi</option>
                  <option value="Sharjah">Sharjah</option>
                </select>
              </div>
              <div>
                <label htmlFor="m-type" className="block text-xs font-semibold text-[#4A525D]">
                  Housing Type
                </label>
                <select
                  id="m-type"
                  value={housingType}
                  onChange={(e) => setHousingType(e.target.value as HousingType | "All")}
                  className="mt-1 h-11 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-base text-[#14191F]"
                >
                  <option value="All">All types</option>
                  <option value="Studio">Studio</option>
                  <option value="Private Room">Private Room</option>
                  <option value="Shared Room">Shared Room</option>
                  <option value="1BR Apartment">1BR Apartment</option>
                </select>
              </div>
              <div>
                <label htmlFor="m-budget" className="block text-xs font-semibold text-[#4A525D]">
                  Max Monthly Budget
                </label>
                <select
                  id="m-budget"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-base text-[#14191F]"
                >
                  <option value="All">Any budget</option>
                  <option value="1500">AED 1,500</option>
                  <option value="2500">AED 2,500</option>
                  <option value="3800">AED 3,800</option>
                  <option value="5000">AED 5,000</option>
                  <option value="7500">AED 7,500</option>
                </select>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setBillsIncludedOnly((v) => !v)}
                  className={`min-h-[44px] rounded-full border px-4 text-sm font-medium ${
                    billsIncludedOnly
                      ? "border-[#0F5C5C] bg-[#0F5C5C] text-white"
                      : "border-[#E5E0D8] bg-[#FAF8F5] text-[#14191F]"
                  }`}
                >
                  Bills included
                </button>
                <button
                  type="button"
                  onClick={() => setNearMetroOnly((v) => !v)}
                  className={`min-h-[44px] rounded-full border px-4 text-sm font-medium ${
                    nearMetroOnly
                      ? "border-[#0F5C5C] bg-[#0F5C5C] text-white"
                      : "border-[#E5E0D8] bg-[#FAF8F5] text-[#14191F]"
                  }`}
                >
                  ≤10 min transit
                </button>
                <button
                  type="button"
                  onClick={() => setVideoTourOnly((v) => !v)}
                  className={`min-h-[44px] rounded-full border px-4 text-sm font-medium ${
                    videoTourOnly
                      ? "border-[#0F5C5C] bg-[#0F5C5C] text-white"
                      : "border-[#E5E0D8] bg-[#FAF8F5] text-[#14191F]"
                  }`}
                >
                  Video tour
                </button>
              </div>
            </div>
            <div className="flex items-center gap-3 border-t border-[#E5E0D8] p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={resetAllFilters}
                className="h-12 rounded-lg border border-[#E5E0D8] px-4 text-sm font-semibold text-[#14191F]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="h-12 flex-1 rounded-lg bg-[#0F5C5C] px-4 text-sm font-semibold text-white"
              >
                Show {results.length} {results.length === 1 ? "home" : "homes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8 text-sm text-[#4A525D]">Loading homes…</div>}>
      <ExploreContent />
    </Suspense>
  );
}
