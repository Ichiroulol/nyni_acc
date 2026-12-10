"use client";

import Link from "next/link";
import { MapPin, Train } from "lucide-react";
import type { Listing } from "@/lib/types";
import { calculateTrueCost, formatAed } from "@/lib/domain";

export function UaeMapPanel({
  listings,
  activeListingId,
  onSelectListing,
}: {
  listings: Listing[];
  activeListingId: string | null;
  onSelectListing: (id: string) => void;
}) {
  const active = listings.find((item) => item.id === activeListingId) ?? listings[0] ?? null;

  return (
    <div className="flex h-full min-h-[420px] flex-col overflow-hidden rounded-[14px] border border-[#E5E0D8] bg-[#EFECE6]">
      <div className="flex items-center justify-between border-b border-[#E5E0D8] bg-white px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#14191F]">
          <MapPin className="h-4 w-4 text-[#0F5C5C]" aria-hidden="true" />
          <span>UAE Neighborhood Map</span>
        </div>
        <span className="tabular-nums font-mono text-xs text-[#6E7781]">
          {listings.length} pins
        </span>
      </div>

      <div className="relative flex-1 overflow-hidden bg-[#EAE5DC]">
        {/* Subtle UAE coastline & transit corridor backdrop */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        >
          <path d="M 0,0 L 100,0 L 100,26 Q 68,36 44,50 Q 26,64 12,100 L 0,100 Z" fill="#DDE6E6" />
          <path
            d="M 16,86 Q 38,60 58,40 T 86,20"
            fill="none"
            stroke="#E21B22"
            strokeWidth="0.6"
            strokeDasharray="1.8 1.4"
            opacity="0.65"
          />
          <path
            d="M 56,36 Q 66,33 74,28"
            fill="none"
            stroke="#009A44"
            strokeWidth="0.6"
            strokeDasharray="1.5 1.2"
            opacity="0.65"
          />
        </svg>

        <div className="pointer-events-none absolute left-4 top-4 rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#4A525D] border border-[#E5E0D8]">
          Arabian Gulf Coastline · Dubai / Abu Dhabi / Sharjah
        </div>

        {listings.map((item) => {
          const plan = item.conditions.acceptedCheques.includes(4)
            ? 4
            : item.conditions.acceptedCheques[0];
          const monthly = calculateTrueCost(item, plan).trueMonthlyAed;
          const isActive = active?.id === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectListing(item.id)}
              aria-label={`Select ${item.title} at ${formatAed(monthly)} per month`}
              style={{
                left: `${item.coordinates.x}%`,
                top: `${item.coordinates.y}%`,
              }}
              className={`btn-tactile absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums shadow-flat-card focus-visible:outline-2 focus-visible:outline-[#0F5C5C] ${
                isActive
                  ? "z-20 scale-105 border-[#0F5C5C] bg-[#0F5C5C] text-white"
                  : "z-10 border-[#E5E0D8] bg-white text-[#14191F] hover:border-[#0F5C5C]"
              }`}
            >
              {formatAed(monthly)}
            </button>
          );
        })}
      </div>

      {active && (
        <div className="border-t border-[#E5E0D8] bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#14191F]">{active.title}</p>
              <p className="mt-0.5 truncate text-xs text-[#4A525D]">
                {active.neighborhood}, {active.emirate}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6E7781]">
                <Train className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {active.transit.walkMinutes} min to {active.transit.nearestStation}
                </span>
              </p>
            </div>
            <Link
              href={`/listings/${active.id}`}
              className="btn-tactile shrink-0 rounded-lg bg-[#0F5C5C] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0B4747]"
            >
              View home
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
