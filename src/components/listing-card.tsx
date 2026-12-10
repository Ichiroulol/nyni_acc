"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, MapPin, ShieldCheck, Train, Video } from "lucide-react";
import type { Listing, TransitLine } from "@/lib/types";
import { calculateTrueCost, formatAed } from "@/lib/domain";

const LINE_COLORS: Record<TransitLine, string> = {
  Red: "bg-[#E21B22]",
  Green: "bg-[#009A44]",
  Tram: "bg-[#F58220]",
  Bus: "bg-[#2563EB]",
};

export function ListingCard({
  listing,
  isSaved,
  onToggleSave,
  onFocusMap,
  isHighlighted = false,
}: {
  listing: Listing;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onFocusMap?: (id: string) => void;
  isHighlighted?: boolean;
}) {
  const [imgError, setImgError] = useState(false);
  const [popping, setPopping] = useState(false);

  const defaultPlan = listing.conditions.acceptedCheques.includes(4)
    ? 4
    : listing.conditions.acceptedCheques[0];
  const cost = calculateTrueCost(listing, defaultPlan);

  const handleSave = () => {
    setPopping(true);
    onToggleSave(listing.id);
    window.setTimeout(() => setPopping(false), 200);
  };

  return (
    <article
      className={`card-hover-lift clay-card group relative flex flex-col rounded-3xl bg-white p-3 ${
        isHighlighted
          ? "ring-[3px] ring-[#0B5D5D]"
          : ""
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F7EFE6]">
        <Link
          href={`/listings/${listing.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="block h-full w-full focus-visible:outline-none"
        >
          {!imgError ? (
            <img
              src={listing.media.photos[0]}
              alt={listing.title}
              width={640}
              height={480}
              loading="lazy"
              onError={() => setImgError(true)}
              className="photo-hover-zoom h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#F7EFE6] text-xs font-medium text-[#645E6E]">
              {listing.neighborhood}
            </div>
          )}
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
          <span className="clay-mint inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold text-[#0B5D5D]">
            <ShieldCheck className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
            Verified
          </span>
          {listing.verified.hasVideoTour && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#2B2732]/85 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
              <Video className="h-3 w-3" aria-hidden="true" />
              Tour
            </span>
          )}
        </div>

        <button
          type="button"
          aria-label={`Save ${listing.title}`}
          aria-pressed={isSaved}
          onClick={handleSave}
          className={`btn-tactile ${
            popping ? "motion-pop" : ""
          } ${
            isSaved ? "clay-coral text-white" : "bg-white text-[#2B2732] shadow-flat-card"
          } absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#0B5D5D]`}
        >
          <Heart
            className={`h-4 w-4 ${
              isSaved ? "fill-white text-white" : "text-[#2B2732]"
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="mt-3 flex flex-1 flex-col justify-between gap-3 px-2 pb-1">
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/listings/${listing.id}`}
              className="truncate text-base font-semibold tracking-[-0.01em] text-[#2B2732] hover:text-[#0B5D5D] focus-visible:outline-[3px] focus-visible:outline-[#0B5D5D] rounded"
            >
              {listing.title}
            </Link>
          </div>
          <p className="mt-1 truncate text-sm text-[#4B4554]">
            {listing.neighborhood}, Dubai · {listing.housingType}
          </p>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#4B4554]">
            <span
              className={`inline-block h-2 w-2 shrink-0 rounded-full ${LINE_COLORS[listing.transit.line]}`}
              aria-hidden="true"
            />
            <Train className="h-4 w-4 shrink-0 text-[#645E6E]" aria-hidden="true" />
            <span className="truncate">
              {listing.transit.walkMinutes} min walk · {listing.transit.nearestStation}
            </span>
          </div>
        </div>

        <div className="flex items-end justify-between gap-2 border-t border-[#EAE0D5] pt-3">
          <div className="min-w-0">
            <p className="tabular-nums whitespace-nowrap font-mono text-base font-semibold text-[#2B2732]">
              {formatAed(cost.trueMonthlyAed)}
              <span className="font-sans text-xs font-normal text-[#645E6E]">/mo</span>
            </p>
            <p className="truncate text-xs text-[#645E6E]">
              {listing.costs.billsIncluded
                ? "All bills included"
                : `Base ${formatAed(cost.baseMonthlyAed)} + utilities`}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {onFocusMap && (
              <button
                type="button"
                aria-label={`Show ${listing.title} on map`}
                onClick={() => onFocusMap(listing.id)}
                className="btn-tactile clay-sky inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-[#2B2732]"
              >
                <MapPin className="h-3 w-3 text-[#0B5D5D]" aria-hidden="true" />
                <span>Map</span>
              </button>
            )}
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#F7EFE6] px-3 py-1 text-xs font-medium text-[#2B2732]">
              {listing.conditions.genderPolicy}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
