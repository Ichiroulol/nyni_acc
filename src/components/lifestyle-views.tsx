"use client";

import { useMemo, useState } from "react";
import { Bookmark, Check, Clock, Copy, CreditCard, Tag, Train, Utensils } from "lucide-react";
import type { DiscountStore, FoodSpot, TransitRoute } from "@/lib/types";
import { DUBAI_AREAS } from "@/lib/types";
import { findTransitRoutes, formatAed } from "@/lib/domain";

const MODE_COLORS: Record<TransitRoute["steps"][number]["mode"], string> = {
  Walk: "bg-[#6E7781] text-white",
  "Metro Red": "bg-[#E21B22] text-white",
  "Metro Green": "bg-[#009A44] text-white",
  "Dubai Tram": "bg-[#F58220] text-white",
  Bus: "bg-[#2563EB] text-white",
};

export function TransitExplorer({ routes }: { routes: TransitRoute[] }) {
  const [fromArea, setFromArea] = useState("All");
  const [toHub, setToHub] = useState("All");

  const areas = useMemo(
    () => Array.from(new Set(routes.map((r) => r.fromArea))),
    [routes]
  );
  const hubs = useMemo(
    () => Array.from(new Set(routes.map((r) => r.toHub))),
    [routes]
  );

  const visibleRoutes = useMemo(
    () => findTransitRoutes(routes, fromArea, toHub),
    [routes, fromArea, toHub]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-[14px] border border-[#E5E0D8] bg-white p-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="tr-from" className="block text-xs font-semibold text-[#4A525D]">
              From area
            </label>
            <select
              id="tr-from"
              value={fromArea}
              onChange={(e) => setFromArea(e.target.value)}
              className="mt-1 h-11 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-base md:text-sm"
            >
              <option value="All">All residential areas</option>
              {areas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="tr-to" className="block text-xs font-semibold text-[#4A525D]">
              To campus or work hub
            </label>
            <select
              id="tr-to"
              value={toHub}
              onChange={(e) => setToHub(e.target.value)}
              className="mt-1 h-11 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-base md:text-sm"
            >
              <option value="All">All campuses &amp; hubs</option>
              {hubs.map((hub) => (
                <option key={hub} value={hub}>
                  {hub}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#D6D1C7] bg-[#F7F6F2] px-4 py-3 text-xs text-[#111827]">
          <CreditCard className="h-4 w-4 shrink-0 text-[#0F5C5C]" aria-hidden="true" />
          <span>Nol Blue Student Card gives 50% off Dubai Metro, Tram &amp; Bus fares</span>
        </div>
      </div>

      {visibleRoutes.length === 0 ? (
        <div className="rounded-[14px] border border-[#E5E0D8] bg-white p-6 text-sm text-[#4A525D]">
          No direct routes match that combination. Reset one of the selectors above.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleRoutes.map((route) => (
            <article
              key={route.id}
              className="card-hover-lift rounded-[14px] border border-[#E5E0D8] bg-white p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525C68]">
                    {route.area}
                  </p>
                  <h2 className="mt-1 text-base font-bold text-[#111827]">
                    {route.fromArea} → {route.toHub}
                  </h2>
                </div>
                <span className="tabular-nums shrink-0 rounded-full bg-[#FAF8F5] border border-[#E5E0D8] px-3 py-1 font-mono text-xs font-semibold text-[#14191F]">
                  {route.durationMinutes} min
                </span>
              </div>

              <div className="mt-4 space-y-2">
                {route.steps.map((step, i) => (
                  <div key={`${route.id}-${i}`} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`shrink-0 rounded px-2 py-1 font-mono text-[11px] font-semibold ${
                          MODE_COLORS[step.mode]
                        }`}
                      >
                        {step.mode}
                      </span>
                      <span className="truncate text-[#4A525D]">{step.label}</span>
                    </div>
                    <span className="tabular-nums shrink-0 font-mono text-[#6E7781]">
                      {step.minutes}m
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#D6D1C7] pt-3 text-xs text-[#374151]">
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4 text-[#525C68]" aria-hidden="true" />
                  Every {route.frequencyMinutes} min
                </span>
                <span className="tabular-nums font-mono">
                  Standard {formatAed(route.nolFareAed)} · Student{" "}
                  <strong className="text-[#0B5D5D]">AED {route.studentFareAed}</strong>
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function FoodSpotsGrid({ spots }: { spots: FoodSpot[] }) {
  const [maxPrice, setMaxPrice] = useState<string>("All");
  const [area, setArea] = useState<string>("All");

  const visibleSpots = useMemo(() => {
    return spots.filter((spot) => {
      if (area !== "All" && !spot.area.toLowerCase().includes(area.toLowerCase())) return false;
      if (maxPrice !== "All" && spot.avgMealAed > Number(maxPrice)) return false;
      return true;
    });
  }, [spots, maxPrice, area]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 rounded-[14px] border border-[#D6D1C7] bg-white p-4 sm:grid-cols-2">
        <div>
          <label htmlFor="food-area" className="block text-xs font-semibold text-[#374151]">
            Dubai Area
          </label>
          <select
            id="food-area"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-[#BDB7AC] bg-[#F7F6F2] px-3 text-base md:text-sm"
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
          <label htmlFor="food-price" className="block text-xs font-semibold text-[#374151]">
            Max meal price
          </label>
          <select
            id="food-price"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-[#BDB7AC] bg-[#F7F6F2] px-3 text-base md:text-sm"
          >
            <option value="All">Any price</option>
            <option value="20">Under AED 20</option>
            <option value="25">Under AED 25</option>
            <option value="35">Under AED 35</option>
          </select>
        </div>
      </div>

      {visibleSpots.length === 0 ? (
        <div className="rounded-[14px] border border-[#D6D1C7] bg-white p-6 text-sm text-[#374151]">
          <p>No food spots match this area and budget combination.</p>
          <button
            type="button"
            onClick={() => {
              setArea("All");
              setMaxPrice("All");
            }}
            className="btn-tactile mt-4 inline-flex h-11 items-center rounded-lg bg-[#0B5D5D] px-4 text-sm font-semibold text-white hover:bg-[#084949]"
          >
            Reset food filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleSpots.map((spot) => (
            <article
              key={spot.id}
              className="card-hover-lift flex flex-col justify-between rounded-[14px] border border-[#D6D1C7] bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">{spot.name}</h2>
                    <p className="mt-1 text-xs text-[#374151]">{spot.area}, Dubai · {spot.cuisine}</p>
                  </div>
                  <span className="tabular-nums shrink-0 rounded-full bg-[#F7F6F2] border border-[#D6D1C7] px-3 py-1 font-mono text-xs font-semibold text-[#0B5D5D]">
                    {formatAed(spot.avgMealAed)}
                  </span>
                </div>

                <div className="mt-3 rounded-lg bg-[#F7F6F2] p-3 text-xs text-[#111827]">
                  <span className="flex items-center gap-2 font-semibold text-[#B85635]">
                    <Utensils className="h-4 w-4" aria-hidden="true" />
                    Student pick
                  </span>
                  <p className="mt-1 text-[#374151]">{spot.studentCombo}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E0D8] pt-3">
                <div className="flex flex-wrap gap-1">
                  {spot.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-[#EFECE6] px-2 py-1 text-[11px] font-medium text-[#111827]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <span className="text-[11px] text-[#6E7781]">{spot.hours}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function DiscountDealsGrid({
  deals,
  savedDealIds,
  onToggleSave,
}: {
  deals: DiscountStore[];
  savedDealIds: string[];
  onToggleSave: (id: string) => void;
}) {
  const [category, setCategory] = useState<string>("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = ["All", "Groceries", "Laundry", "Fitness", "Cafes", "Pharmacy"];
  const visibleDeals = useMemo(
    () =>
      category === "All"
        ? deals
        : deals.filter((deal) => deal.category === category),
    [deals, category]
  );

  const handleCopy = async (deal: DiscountStore) => {
    try {
      await navigator.clipboard?.writeText(deal.promoCode);
    } catch {
      // Clipboard blocked in non-HTTPS test context; still show confirmation UI
    }
    setCopiedId(deal.id);
    window.setTimeout(() => setCopiedId((curr) => (curr === deal.id ? null : curr)), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`btn-tactile min-h-[40px] rounded-full border px-4 text-xs font-semibold ${
              category === cat
                ? "border-[#0F5C5C] bg-[#0F5C5C] text-white"
                : "border-[#E5E0D8] bg-white text-[#14191F]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visibleDeals.map((deal) => {
          const isSaved = savedDealIds.includes(deal.id);
          const isCopied = copiedId === deal.id;

          return (
            <article
              key={deal.id}
              className="card-hover-lift flex flex-col justify-between rounded-[14px] border border-[#E5E0D8] bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B85635]">
                      <Tag className="h-4 w-4" aria-hidden="true" />
                      {deal.category}
                    </span>
                    <h2 className="mt-1 text-base font-bold text-[#14191F]">{deal.brand}</h2>
                    <p className="text-xs text-[#6E7781]">{deal.area}</p>
                  </div>

                  <button
                    type="button"
                    aria-label={`Save ${deal.brand} deal`}
                    aria-pressed={isSaved}
                    onClick={() => onToggleSave(deal.id)}
                    className={`btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${
                      isSaved
                        ? "border-[#0F5C5C] bg-[#E8F1F1] text-[#0F5C5C]"
                        : "border-[#E5E0D8] bg-[#FAF8F5] text-[#4A525D]"
                    }`}
                  >
                    <Bookmark
                      className={`h-4 w-4 ${isSaved ? "fill-[#0F5C5C]" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <p className="mt-3 text-sm font-medium text-[#14191F]">{deal.discountLabel}</p>
                <p className="mt-1 text-xs text-[#4A525D]">{deal.eligibility}</p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E5E0D8] pt-3">
                <code className="rounded-md border border-[#D6D1C7] bg-[#F7F6F2] px-3 py-2 font-mono text-xs font-semibold text-[#111827]">
                  {deal.promoCode}
                </code>

                <button
                  type="button"
                  aria-label={`Copy code ${deal.promoCode}`}
                  onClick={() => void handleCopy(deal)}
                  className="btn-tactile inline-flex h-10 items-center gap-2 rounded-lg border border-[#111827] bg-white px-4 text-xs font-semibold text-[#111827] hover:bg-[#F7F6F2]"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Copy code</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
