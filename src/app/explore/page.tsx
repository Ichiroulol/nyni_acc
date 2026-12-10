"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, Map as MapIcon, SlidersHorizontal, X } from "lucide-react";
import { LISTINGS } from "@/data/listings";
import { filterListings, formatAed } from "@/lib/domain";
import type { DubaiArea, HousingType, Listing, ListingFilters } from "@/lib/types";
import { DUBAI_AREAS } from "@/lib/types";
import { ListingCard } from "@/components/listing-card";
import { UaeMapPanel } from "@/components/uae-map-panel";
import { useAppState } from "@/context/app-state";

function ExploreContent() {
  const router = useRouter();
  const pathname = usePathname() || "/explore";
  const searchParams = useSearchParams();
  const { savedListingIds, toggleSavedListing } = useAppState();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [area, setArea] = useState<DubaiArea | "All">(
    (searchParams.get("area") as DubaiArea | "All") || "All"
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

  const [allListings, setAllListings] = useState<Listing[]>(LISTINGS);
  const [viewMode, setViewMode] = useState<"split" | "grid">("grid");
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [activeListingId, setActiveListingId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof fetch !== "function") return;
    let active = true;
    void fetch("/api/listings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { listings?: Listing[] } | null) => {
        if (active && data && Array.isArray(data.listings) && data.listings.length > 0) {
          setAllListings(data.listings);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (area !== "All") params.set("area", area);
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
    area,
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
      area,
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
      area,
      housingType,
      maxBudget,
      billsIncludedOnly,
      nearMetroOnly,
      videoTourOnly,
      genderPolicy,
      sortBy,
    ]
  );

  const results = useMemo(() => filterListings(allListings, filters), [allListings, filters]);

  const activeChips: { label: string; clear: () => void }[] = [];
  if (query.trim()) activeChips.push({ label: `Search: ${query}`, clear: () => setQuery("") });
  if (area !== "All") activeChips.push({ label: area, clear: () => setArea("All") });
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
    setArea("All");
    setHousingType("All");
    setMaxBudget("All");
    setBillsIncludedOnly(false);
    setNearMetroOnly(false);
    setVideoTourOnly(false);
    setGenderPolicy("All");
    setSortBy("recommended");
  };

  const handleFocusMap = (id: string) => {
    setActiveListingId(id);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileView("map");
    } else if (viewMode === "grid") {
      setViewMode("split");
    }
  };

  const secondaryCount =
    (billsIncludedOnly ? 1 : 0) +
    (nearMetroOnly ? 1 : 0) +
    (videoTourOnly ? 1 : 0) +
    (genderPolicy !== "All" ? 1 : 0);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 md:px-8 md:py-10">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#2B2732] md:text-3xl">
            Accommodation in Dubai
          </h1>
          <p className="mt-1 text-sm text-[#4B4554]">
            <span className="tabular-nums font-semibold text-[#2B2732]">
              {results.length} verified {results.length === 1 ? "home" : "homes"}
            </span>{" "}
            filtered by true monthly AED cost.
          </p>
        </div>

        {/* Desktop view toggle: Grid default on left, Split Map secondary */}
        <div className="hidden md:inline-flex items-center gap-1 rounded-full bg-[#F7EFE6] p-1 shadow-[inset_2px_2px_5px_rgba(176,146,118,0.16),inset_-2px_-2px_5px_rgba(255,255,255,0.8)]">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`btn-tactile inline-flex h-9 items-center gap-2 rounded-full px-4 text-xs font-semibold whitespace-nowrap ${
              viewMode === "grid"
                ? "clay-teal text-white"
                : "text-[#4B4554] hover:bg-white hover:text-[#2B2732]"
            }`}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("split")}
            className={`btn-tactile inline-flex h-9 items-center gap-2 rounded-full px-4 text-xs font-semibold whitespace-nowrap ${
              viewMode === "split"
                ? "clay-teal text-white"
                : "text-[#4B4554] hover:bg-white hover:text-[#2B2732]"
            }`}
          >
            <MapIcon className="h-4 w-4" aria-hidden="true" />
            <span>Split Map</span>
          </button>
        </div>
      </div>

      {/* Mobile compact filter + sort + [List | Map] bar */}
      <div className="mt-4 flex items-center gap-2 md:hidden">
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className="btn-tactile inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#EAE0D5] bg-white px-3 text-sm font-semibold text-[#2B2732] transition-colors hover:border-[#0B5D5D]"
        >
          <SlidersHorizontal className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
          <span>Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ""}</span>
        </button>

        <label className="sr-only" htmlFor="mobile-sort">
          Sort homes
        </label>
        <select
          id="mobile-sort"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as NonNullable<ListingFilters["sortBy"]>)}
          className="h-11 min-w-0 flex-1 rounded-lg border border-[#D5C8BA] bg-white px-3 text-sm font-medium text-[#2B2732]"
        >
          <option value="recommended">Recommended</option>
          <option value="price-asc">Lowest true cost</option>
          <option value="price-desc">Highest cost</option>
          <option value="walk-asc">Closest to transit</option>
        </select>

        <div
          role="group"
          aria-label="Mobile view mode"
          className="inline-flex h-11 shrink-0 items-center rounded-full border border-[#EAE0D5] bg-[#F7EFE6] p-1"
        >
          <button
            type="button"
            aria-pressed={mobileView === "list"}
            onClick={() => setMobileView("list")}
            className={`inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors ${
              mobileView === "list"
                ? "bg-white text-[#2B2732] shadow-corporate-card"
                : "text-[#4B4554] hover:text-[#2B2732]"
            }`}
          >
            <LayoutGrid className="h-3 w-3" aria-hidden="true" />
            <span>List</span>
          </button>
          <button
            type="button"
            aria-pressed={mobileView === "map"}
            onClick={() => setMobileView("map")}
            className={`inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors ${
              mobileView === "map"
                ? "bg-white text-[#2B2732] shadow-corporate-card"
                : "text-[#4B4554] hover:text-[#2B2732]"
            }`}
          >
            <MapIcon className="h-3 w-3" aria-hidden="true" />
            <span>Map</span>
          </button>
        </div>
      </div>

      {/* Desktop uncluttered single-row clay filter bar + collapsible More filters */}
      <div className="clay-card mt-5 hidden md:block rounded-3xl bg-white p-4">
        <div className="flex items-end gap-3">
          <div className="grid flex-1 grid-cols-5 gap-3">
            <div>
              <label htmlFor="filter-query" className="block text-xs font-semibold text-[#4B4554]">
                Search
              </label>
              <input
                id="filter-query"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="JLT, DMCC, DIAC…"
                className="mt-1 h-10 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 text-sm text-[#2B2732] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
              />
            </div>

            <div>
              <label htmlFor="filter-area" className="block text-xs font-semibold text-[#4B4554]">
                Dubai Area
              </label>
              <select
                id="filter-area"
                value={area}
                onChange={(e) => setArea(e.target.value as DubaiArea | "All")}
                className="mt-1 h-10 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 text-sm text-[#2B2732] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
              >
                <option value="All">All Dubai Areas</option>
                {DUBAI_AREAS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-type" className="block text-xs font-semibold text-[#4B4554]">
                Housing Type
              </label>
              <select
                id="filter-type"
                value={housingType}
                onChange={(e) => setHousingType(e.target.value as HousingType | "All")}
                className="mt-1 h-10 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 text-sm text-[#2B2732] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
              >
                <option value="All">All types</option>
                <option value="Studio">Studio</option>
                <option value="Private Room">Private Room</option>
                <option value="Shared Room">Shared Room</option>
                <option value="1BR Apartment">1BR Apartment</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-budget" className="block text-xs font-semibold text-[#4B4554]">
                Max Monthly Budget
              </label>
              <select
                id="filter-budget"
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 text-sm text-[#2B2732] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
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
              <label htmlFor="filter-sort" className="block text-xs font-semibold text-[#4B4554]">
                Sort by
              </label>
              <select
                id="filter-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as NonNullable<ListingFilters["sortBy"]>)}
                className="mt-1 h-10 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 text-sm text-[#2B2732] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
              >
                <option value="recommended">Recommended</option>
                <option value="price-asc">Lowest true cost</option>
                <option value="price-desc">Highest cost</option>
                <option value="walk-asc">Closest to Metro/Tram</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            aria-expanded={showMoreFilters}
            onClick={() => setShowMoreFilters((prev) => !prev)}
            className={`btn-tactile inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors ${
              showMoreFilters || secondaryCount > 0
                ? "border-[#0B5D5D] bg-white text-[#0B5D5D]"
                : "border-[#EAE0D5] bg-white text-[#2B2732] hover:border-[#2B2732]"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>More{secondaryCount > 0 ? ` (${secondaryCount})` : ""}</span>
          </button>
        </div>

        {showMoreFilters && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#EAE0D5] pt-3">
            <button
              type="button"
              aria-pressed={billsIncludedOnly}
              onClick={() => setBillsIncludedOnly((v) => !v)}
              className={`btn-tactile rounded-full border px-3 py-1 text-xs font-medium ${
                billsIncludedOnly
                  ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                  : "border-[#EAE0D5] bg-white text-[#2B2732]"
              }`}
            >
              Bills included
            </button>
            <button
              type="button"
              aria-pressed={nearMetroOnly}
              onClick={() => setNearMetroOnly((v) => !v)}
              className={`btn-tactile rounded-full border px-3 py-1 text-xs font-medium ${
                nearMetroOnly
                  ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                  : "border-[#EAE0D5] bg-white text-[#2B2732]"
              }`}
            >
              ≤10 min to transit
            </button>
            <button
              type="button"
              aria-pressed={videoTourOnly}
              onClick={() => setVideoTourOnly((v) => !v)}
              className={`btn-tactile rounded-full border px-3 py-1 text-xs font-medium ${
                videoTourOnly
                  ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                  : "border-[#EAE0D5] bg-white text-[#2B2732]"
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
              className="rounded-full border border-[#EAE0D5] bg-white px-3 py-1 text-xs font-medium text-[#2B2732]"
            >
              <option value="All">Gender: Any policy</option>
              <option value="Any">Mixed / Any</option>
              <option value="Female Only">Female Only</option>
              <option value="Male Only">Male Only</option>
            </select>
          </div>
        )}
      </div>

      {/* Active filter pills */}
      {activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.clear}
              className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[#EAE0D5] bg-white px-3 py-1 text-xs font-medium text-[#2B2732] hover:border-[#0B5D5D]"
            >
              <span>{chip.label}</span>
              <X className="h-4 w-4 text-[#645E6E]" aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs font-semibold text-[#0B5D5D] underline px-2 py-1"
          >
            Reset all
          </button>
        </div>
      )}

      {/* Results area */}
      {results.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#EAE0D5] bg-white p-8 text-left">
          <h2 className="text-lg font-bold text-[#2B2732]">No homes match these filters</h2>
          <p className="mt-1 text-sm text-[#4B4554]">
            Try increasing your monthly AED budget or clearing one of your active filters.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="btn-tactile mt-4 inline-flex h-11 items-center rounded-lg bg-[#0B5D5D] px-4 text-sm font-semibold text-white hover:bg-[#084949]"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="mt-6">
          {/* Mobile Map View */}
          {mobileView === "map" && (
            <div className="md:hidden">
              <UaeMapPanel
                listings={results}
                activeListingId={activeListingId}
                onSelectListing={setActiveListingId}
              />
            </div>
          )}

          {/* Grid / Split Layout */}
          <div
            className={`${mobileView === "map" ? "hidden md:grid" : "grid"} gap-8 ${
              viewMode === "split" ? "lg:grid-cols-12" : "lg:grid-cols-1"
            }`}
          >
            <div
              className={`grid grid-cols-1 gap-6 sm:grid-cols-2 ${
                viewMode === "split" ? "lg:col-span-7" : "lg:grid-cols-3"
              }`}
            >
              {results.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  isSaved={savedListingIds.includes(listing.id)}
                  onToggleSave={toggleSavedListing}
                  onFocusMap={handleFocusMap}
                  isHighlighted={activeListingId === listing.id}
                />
              ))}
            </div>

            {viewMode === "split" && (
              <div className="hidden lg:block lg:col-span-5">
                <div className="sticky top-24 max-h-[calc(100dvh-112px)] overflow-y-auto overscroll-contain rounded-2xl">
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
            className="motion-scrim fixed inset-0 bg-[#2B2732]/40"
          />
          <div className="motion-sheet-up relative z-10 flex max-h-[85dvh] w-full flex-col rounded-t-2xl bg-white">
            <div className="flex items-center justify-between border-b border-[#EAE0D5] px-4 py-3">
              <h2 className="text-base font-semibold text-[#2B2732]">Filter homes</h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileSheetOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-[#4B4554]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
              <div>
                <label htmlFor="m-query" className="block text-xs font-semibold text-[#4B4554]">
                  Search area or station
                </label>
                <input
                  id="m-query"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="JLT, DMCC, Academic City…"
                  className="mt-1 h-11 w-full rounded-lg border border-[#D5C8BA] bg-[#FDF6EE] px-3 text-base text-[#2B2732]"
                />
              </div>
              <div>
                <label htmlFor="m-area" className="block text-xs font-semibold text-[#4B4554]">
                  Dubai Area
                </label>
                <select
                  id="m-area"
                  value={area}
                  onChange={(e) => setArea(e.target.value as DubaiArea | "All")}
                  className="mt-1 h-11 w-full rounded-lg border border-[#D5C8BA] bg-[#FDF6EE] px-3 text-base text-[#2B2732]"
                >
                  <option value="All">All Dubai Areas</option>
                  {DUBAI_AREAS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="m-type" className="block text-xs font-semibold text-[#4B4554]">
                  Housing Type
                </label>
                <select
                  id="m-type"
                  value={housingType}
                  onChange={(e) => setHousingType(e.target.value as HousingType | "All")}
                  className="mt-1 h-11 w-full rounded-lg border border-[#D5C8BA] bg-[#FDF6EE] px-3 text-base text-[#2B2732]"
                >
                  <option value="All">All types</option>
                  <option value="Studio">Studio</option>
                  <option value="Private Room">Private Room</option>
                  <option value="Shared Room">Shared Room</option>
                  <option value="1BR Apartment">1BR Apartment</option>
                </select>
              </div>
              <div>
                <label htmlFor="m-budget" className="block text-xs font-semibold text-[#4B4554]">
                  Max Monthly Budget
                </label>
                <select
                  id="m-budget"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-[#D5C8BA] bg-[#FDF6EE] px-3 text-base text-[#2B2732]"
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
                      ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                      : "border-[#EAE0D5] bg-[#FDF6EE] text-[#2B2732]"
                  }`}
                >
                  Bills included
                </button>
                <button
                  type="button"
                  onClick={() => setNearMetroOnly((v) => !v)}
                  className={`min-h-[44px] rounded-full border px-4 text-sm font-medium ${
                    nearMetroOnly
                      ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                      : "border-[#EAE0D5] bg-[#FDF6EE] text-[#2B2732]"
                  }`}
                >
                  ≤10 min transit
                </button>
                <button
                  type="button"
                  onClick={() => setVideoTourOnly((v) => !v)}
                  className={`min-h-[44px] rounded-full border px-4 text-sm font-medium ${
                    videoTourOnly
                      ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                      : "border-[#EAE0D5] bg-[#FDF6EE] text-[#2B2732]"
                  }`}
                >
                  Video tour
                </button>
              </div>
            </div>
            <div className="flex items-center gap-3 border-t border-[#EAE0D5] p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={resetAllFilters}
                className="h-12 rounded-lg border border-[#EAE0D5] px-4 text-sm font-semibold text-[#2B2732]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="h-12 flex-1 rounded-lg bg-[#0B5D5D] px-4 text-sm font-semibold text-white"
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
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8 text-sm text-[#4B4554]">Loading homes…</div>}>
      <ExploreContent />
    </Suspense>
  );
}
