"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tag, Train, Utensils } from "lucide-react";
import { DISCOUNT_STORES, FOOD_SPOTS, TRANSIT_ROUTES } from "@/data/lifestyle";
import { useAppState } from "@/context/app-state";
import {
  dealToMapTarget,
  DiscountDealsGrid,
  FoodSpotsGrid,
  foodToMapTarget,
  LifestyleMapPanel,
  type LifestyleMapTarget,
  routeToMapTarget,
  TransitExplorer,
} from "@/components/lifestyle-views";

type LifestyleTab = "transit" | "food" | "deals";

function getDefaultTargetForTab(tab: LifestyleTab): LifestyleMapTarget {
  if (tab === "food") return foodToMapTarget(FOOD_SPOTS[0]);
  if (tab === "deals") return dealToMapTarget(DISCOUNT_STORES[0]);
  return routeToMapTarget(TRANSIT_ROUTES[0]);
}

function LifestyleContent() {
  const router = useRouter();
  const pathname = usePathname() || "/lifestyle";
  const searchParams = useSearchParams();
  const { savedDealIds, toggleSavedDeal } = useAppState();
  const mapRef = useRef<HTMLDivElement | null>(null);

  const initialTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<LifestyleTab>(
    initialTab === "food" || initialTab === "deals" ? initialTab : "transit"
  );
  const [customTargets, setCustomTargets] = useState<
    Partial<Record<LifestyleTab, LifestyleMapTarget>>
  >({});

  useEffect(() => {
    const param = searchParams.get("tab");
    if (param === "transit" || param === "food" || param === "deals") {
      setActiveTab(param);
    }
  }, [searchParams]);

  const selectTab = (tab: LifestyleTab) => {
    setActiveTab(tab);
    router.replace(`${pathname}?tab=${tab}`, { scroll: false });
  };

  const activeMapTarget = useMemo(
    () => customTargets[activeTab] ?? getDefaultTargetForTab(activeTab),
    [customTargets, activeTab]
  );

  const handleSelectOnMap = (target: LifestyleMapTarget) => {
    setCustomTargets((prev) => ({ ...prev, [activeTab]: target }));
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      mapRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 md:px-8 md:py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#18181B] md:text-3xl">
          Everyday Dubai Living
        </h1>
        <p className="mt-1 text-sm text-[#3F3F46]">
          Public transport routes with Nol student fares, affordable eats, and nearby student
          discounts with interactive Google Maps.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Dubai everyday living categories"
        className="mt-6 flex flex-wrap gap-2 border-b border-[#DDD6C9] pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "transit"}
          onClick={() => selectTab("transit")}
          className={`btn-tactile inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ${
            activeTab === "transit"
              ? "bg-[#0B5D5D] text-white"
              : "border border-[#DDD6C9] bg-white text-[#18181B] hover:border-[#18181B]"
          }`}
        >
          <Train className="h-4 w-4" aria-hidden="true" />
          <span>Public Transport</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "food"}
          onClick={() => selectTab("food")}
          className={`btn-tactile inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ${
            activeTab === "food"
              ? "bg-[#0B5D5D] text-white"
              : "border border-[#DDD6C9] bg-white text-[#18181B] hover:border-[#18181B]"
          }`}
        >
          <Utensils className="h-4 w-4" aria-hidden="true" />
          <span>Affordable Eats</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "deals"}
          onClick={() => selectTab("deals")}
          className={`btn-tactile inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ${
            activeTab === "deals"
              ? "bg-[#0B5D5D] text-white"
              : "border border-[#DDD6C9] bg-white text-[#18181B] hover:border-[#18181B]"
          }`}
        >
          <Tag className="h-4 w-4" aria-hidden="true" />
          <span>Student Discounts</span>
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="order-2 lg:order-1 lg:col-span-7">
          {activeTab === "transit" && (
            <TransitExplorer
              routes={TRANSIT_ROUTES}
              selectedMapId={activeMapTarget.id}
              onSelectOnMap={handleSelectOnMap}
            />
          )}
          {activeTab === "food" && (
            <FoodSpotsGrid
              spots={FOOD_SPOTS}
              selectedMapId={activeMapTarget.id}
              onSelectOnMap={handleSelectOnMap}
            />
          )}
          {activeTab === "deals" && (
            <DiscountDealsGrid
              deals={DISCOUNT_STORES}
              savedDealIds={savedDealIds}
              onToggleSave={toggleSavedDeal}
              selectedMapId={activeMapTarget.id}
              onSelectOnMap={handleSelectOnMap}
            />
          )}
        </div>

        <div ref={mapRef} className="order-1 lg:order-2 lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <LifestyleMapPanel target={activeMapTarget} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LifestylePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 text-sm text-[#3F3F46]">
          Loading Dubai guides…
        </div>
      }
    >
      <LifestyleContent />
    </Suspense>
  );
}
