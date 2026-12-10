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
      className={`card-hover-lift clay-card group relative flex flex-col rounded-3xl border bg-white p-3 ${
        isHighlighted
          ? "border-[#0B5D5D]"
          : "border-[#DDD6C9] hover:border-[#C9C0B0]"
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#EFECE4]">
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
            <div className="flex h-full w-full items-center justify-center bg-[#EFECE4] text-xs font-medium text-[#57534E]">
              {listing.neighborhood}
            </div>
          )}
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#18181B] backdrop-blur-sm shadow-corporate-card">
            <ShieldCheck className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
            Verified
          </span>
          {listing.verified.hasVideoTour && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#18181B]/80 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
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
          } absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#18181B] backdrop-blur-sm shadow-corporate-card hover:bg-white focus-visible:outline-2 focus-visible:outline-[#0B5D5D]`}
        >
          <Heart
            className={`h-4 w-4 ${
              isSaved ? "fill-[#C24D32] text-[#C24D32]" : "text-[#18181B]"
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="mt-3 flex flex-1 flex-col justify-between gap-3 px-1">
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/listings/${listing.id}`}
              className="truncate text-base font-semibold tracking-[-0.01em] text-[#18181B] hover:text-[#0B5D5D] focus-visible:outline-2 focus-visible:outline-[#0B5D5D] rounded"
            >
              {listing.title}
            </Link>
          </div>
          <p className="mt-1 truncate text-sm text-[#3F3F46]">
            {listing.neighborhood}, Dubai · {listing.housingType}
          </p>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#3F3F46]">
            <span
              className={`inline-block h-2 w-2 shrink-0 rounded-full ${LINE_COLORS[listing.transit.line]}`}
              aria-hidden="true"
            />
            <Train className="h-4 w-4 shrink-0 text-[#57534E]" aria-hidden="true" />
            <span className="truncate">
              {listing.transit.walkMinutes} min walk · {listing.transit.nearestStation}
            </span>
          </div>
        </div>

        <div className="flex items-end justify-between gap-2 border-t border-[#EBEBEB] pt-3">
          <div className="min-w-0">
            <p className="tabular-nums whitespace-nowrap font-mono text-base font-semibold text-[#18181B]">
              {formatAed(cost.trueMonthlyAed)}
              <span className="font-sans text-xs font-normal text-[#57534E]">/mo</span>
            </p>
            <p className="truncate text-xs text-[#57534E]">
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
                className="btn-tactile inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-lg border border-[#DDD6C9] bg-white px-2 py-1 text-xs font-semibold text-[#18181B] hover:border-[#0B5D5D] hover:text-[#0B5D5D]"
              >
                <MapPin className="h-3 w-3 text-[#0B5D5D]" aria-hidden="true" />
                <span>Map</span>
              </button>
            )}
            <span className="shrink-0 whitespace-nowrap rounded-lg bg-[#F3EFE7] border border-[#DDD6C9] px-2 py-1 text-xs font-medium text-[#18181B]">
              {listing.conditions.genderPolicy}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
