"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, ShieldCheck, Train, Video } from "lucide-react";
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
  isHighlighted = false,
}: {
  listing: Listing;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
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
      className={`card-hover-lift group relative flex flex-col rounded-[14px] border bg-white p-3 ${
        isHighlighted
          ? "border-[#0B5D5D] shadow-flat-card"
          : "border-[#D6D1C7] hover:border-[#BDB7AC]"
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[10px] bg-[#EFECE6]">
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
            <div className="flex h-full w-full items-center justify-center bg-[#EAE4DB] text-xs font-medium text-[#5A636E]">
              {listing.neighborhood}
            </div>
          )}
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#111827] shadow-flat-card">
            <ShieldCheck className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
            Verified
          </span>
          {listing.verified.hasVideoTour && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#111827]/85 px-3 py-1 text-[11px] font-medium text-white">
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
          } absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#111827] shadow-flat-card hover:bg-white focus-visible:outline-2 focus-visible:outline-[#0B5D5D]`}
        >
          <Heart
            className={`h-4 w-4 ${
              isSaved ? "fill-[#B85635] text-[#B85635]" : "text-[#111827]"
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
              className="truncate text-base font-semibold text-[#111827] hover:text-[#0B5D5D] focus-visible:outline-2 focus-visible:outline-[#0B5D5D] rounded"
            >
              {listing.title}
            </Link>
          </div>
          <p className="mt-1 truncate text-sm text-[#374151]">
            {listing.neighborhood}, Dubai · {listing.housingType}
          </p>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#374151]">
            <span
              className={`inline-block h-2 w-2 shrink-0 rounded-full ${LINE_COLORS[listing.transit.line]}`}
              aria-hidden="true"
            />
            <Train className="h-4 w-4 shrink-0 text-[#525C68]" aria-hidden="true" />
            <span className="truncate">
              {listing.transit.walkMinutes} min walk · {listing.transit.nearestStation}
            </span>
          </div>
        </div>

        <div className="flex items-end justify-between border-t border-[#D6D1C7] pt-3">
          <div>
            <p className="tabular-nums font-mono text-base font-semibold text-[#111827]">
              {formatAed(cost.trueMonthlyAed)}
              <span className="font-sans text-xs font-normal text-[#525C68]">/mo</span>
            </p>
            <p className="text-xs text-[#525C68]">
              {listing.costs.billsIncluded
                ? "All bills included"
                : `Base ${formatAed(cost.baseMonthlyAed)} + utilities`}
            </p>
          </div>

          <span className="rounded-md bg-[#EFECE6] px-2 py-1 text-xs font-medium text-[#111827]">
            {listing.conditions.genderPolicy}
          </span>
        </div>
      </div>
    </article>
  );
}
