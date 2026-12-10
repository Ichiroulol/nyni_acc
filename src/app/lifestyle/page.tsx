"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tag, Train, Utensils } from "lucide-react";
import { DISCOUNT_STORES, FOOD_SPOTS, TRANSIT_ROUTES } from "@/data/lifestyle";
import { useAppState } from "@/context/app-state";
import {
  DiscountDealsGrid,
  FoodSpotsGrid,
  TransitExplorer,
} from "@/components/lifestyle-views";

type LifestyleTab = "transit" | "food" | "deals";

function LifestyleContent() {
  const router = useRouter();
  const pathname = usePathname() || "/lifestyle";
  const searchParams = useSearchParams();
  const { savedDealIds, toggleSavedDeal } = useAppState();

  const initialTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<LifestyleTab>(
    initialTab === "food" || initialTab === "deals" ? initialTab : "transit"
  );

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

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111827] md:text-3xl">
          Everyday Dubai Living
        </h1>
        <p className="mt-1 text-sm text-[#4B5563]">
          Public transport routes with Nol student fares, affordable eats, and nearby student
          discounts.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Dubai everyday living categories"
        className="mt-6 flex flex-wrap gap-2 border-b border-[#E6E4DF] pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "transit"}
          onClick={() => selectTab("transit")}
          className={`btn-tactile inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ${
            activeTab === "transit"
              ? "bg-[#0B5D5D] text-white"
              : "border border-[#E6E4DF] bg-white text-[#111827] hover:border-[#111827]"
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
              : "border border-[#E6E4DF] bg-white text-[#111827] hover:border-[#111827]"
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
              : "border border-[#E6E4DF] bg-white text-[#111827] hover:border-[#111827]"
          }`}
        >
          <Tag className="h-4 w-4" aria-hidden="true" />
          <span>Student Discounts</span>
        </button>
      </div>

      <div className="mt-6">
        {activeTab === "transit" && <TransitExplorer routes={TRANSIT_ROUTES} />}
        {activeTab === "food" && <FoodSpotsGrid spots={FOOD_SPOTS} />}
        {activeTab === "deals" && (
          <DiscountDealsGrid
            deals={DISCOUNT_STORES}
            savedDealIds={savedDealIds}
            onToggleSave={toggleSavedDeal}
          />
        )}
      </div>
    </div>
  );
}

export default function LifestylePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-8 text-sm text-[#4B5563]">Loading Dubai guides…</div>}>
      <LifestyleContent />
    </Suspense>
  );
}
