"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink, MapPin, Navigation, Train } from "lucide-react";
import type { Listing, TransitLine } from "@/lib/types";
import { calculateTrueCost, formatAed, getNearestDubaiTransit } from "@/lib/domain";

const LINE_BADGE_CLASSES: Record<TransitLine, string> = {
  Red: "bg-[#E21B22] text-white",
  Green: "bg-[#009A44] text-white",
  Tram: "bg-[#F58220] text-white",
  Bus: "bg-[#2563EB] text-white",
};

export function UaeMapPanel({
  listings,
  activeListingId,
  onSelectListing,
  singleListingMode = false,
}: {
  listings: Listing[];
  activeListingId: string | null;
  onSelectListing?: (id: string) => void;
  singleListingMode?: boolean;
}) {
  const active = listings.find((item) => item.id === activeListingId) ?? listings[0] ?? null;
  const lat = active?.coordinates.lat ?? 25.135;
  const lng = active?.coordinates.lng ?? 55.22;
  const zoom = active ? 15 : 12;

  const nearbyTransit = getNearestDubaiTransit(lat, lng, 3);
  const [routeState, setRouteState] = useState<{ listingId: string; stationId: string } | null>(
    null
  );

  const selectedStation =
    active && routeState?.listingId === active.id
      ? nearbyTransit.find((item) => item.station.id === routeState.stationId)?.station ?? null
      : null;

  const mapSrc = selectedStation
    ? `https://maps.google.com/maps?saddr=${lat},${lng}&daddr=${selectedStation.lat},${selectedStation.lng}&dirflg=r&output=embed`
    : `https://maps.google.com/maps?q=${lat},${lng}&hl=en&z=${zoom}&output=embed`;

  const externalDirectionsHref = selectedStation
    ? `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${selectedStation.lat},${selectedStation.lng}&travelmode=transit`
    : null;

  const toggleStationRoute = (stationId: string) => {
    if (!active) return;
    setRouteState((prev) =>
      prev?.listingId === active.id && prev.stationId === stationId
        ? null
        : { listingId: active.id, stationId }
    );
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[14px] border border-[#D6D1C7] bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-[#D6D1C7] bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-[#111827]">
          <MapPin className="h-4 w-4 shrink-0 text-[#0B5D5D]" aria-hidden="true" />
          <span className="truncate">
            {selectedStation ? `Transit to ${selectedStation.name}` : "Dubai Google Map"}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {selectedStation && externalDirectionsHref ? (
            <>
              <button
                type="button"
                onClick={() => setRouteState(null)}
                className="rounded-lg border border-[#D6D1C7] bg-[#F7F6F2] px-2 py-1 text-xs font-medium text-[#111827] transition-colors hover:border-[#0B5D5D]"
              >
                Pin view
              </button>
              <a
                href={externalDirectionsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D5D] px-2 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#084949]"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </>
          ) : (
            <span className="tabular-nums font-mono text-xs text-[#525C68]">
              {singleListingMode ? active?.area ?? "Dubai" : `${listings.length} pins`}
            </span>
          )}
        </div>
      </div>

      {!singleListingMode && listings.length > 0 && (
        <div
          aria-label="Dubai listing locations"
          className="flex gap-2 overflow-x-auto border-b border-[#D6D1C7] bg-[#F7F6F2] px-4 py-2"
        >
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
                aria-pressed={isActive}
                onClick={() => onSelectListing?.(item.id)}
                className={`btn-tactile shrink-0 rounded-full border px-3 py-1 font-mono text-xs font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-[#0B5D5D] ${
                  isActive
                    ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                    : "border-[#D6D1C7] bg-white text-[#111827] hover:border-[#0B5D5D]"
                }`}
              >
                {formatAed(monthly)} · {item.area}
              </button>
            );
          })}
        </div>
      )}

      <div className="relative min-h-[240px] flex-1 bg-[#EFECE6]">
        <iframe
          title="Dubai Google Map"
          src={mapSrc}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full min-h-[240px] w-full border-0"
        />
      </div>

      <div className="border-t border-[#D6D1C7] bg-white p-4">
        {!singleListingMode && active && (
          <div className="mb-3 flex items-center justify-between gap-3 border-b border-[#D6D1C7] pb-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#111827]">{active.title}</p>
              <p className="truncate text-xs text-[#374151]">{active.neighborhood}, Dubai</p>
            </div>
            <Link
              href={`/listings/${active.id}`}
              className="btn-tactile shrink-0 rounded-lg bg-[#0B5D5D] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#084949]"
            >
              View home
            </Link>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#374151]">
            <Train className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
            <span>Nearest Dubai Public Transport</span>
          </h3>
          {active && (
            <span className="truncate text-xs text-[#525C68]">{active.area}</span>
          )}
        </div>

        <ul className="mt-2 space-y-2">
          {nearbyTransit.map(({ station, distanceLabel, walkMinutes }) => {
            const isSelected = selectedStation?.id === station.id;
            return (
              <li
                key={station.id}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                  isSelected
                    ? "border-[#0B5D5D] bg-[#F7F6F2]"
                    : "border-[#D6D1C7] bg-[#F7F6F2]"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`shrink-0 rounded px-2 py-0 text-[11px] font-semibold leading-5 ${
                        LINE_BADGE_CLASSES[station.line]
                      }`}
                    >
                      {station.line}
                    </span>
                    <p className="truncate text-xs font-semibold text-[#111827]">
                      {station.name}
                    </p>
                  </div>
                  <p className="mt-1 tabular-nums text-[11px] text-[#525C68]">
                    {distanceLabel} · {walkMinutes} min walk · Every {station.frequencyMinutes} min ·{" "}
                    {station.nolZone}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleStationRoute(station.id)}
                  aria-pressed={isSelected}
                  className={`btn-tactile inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#0B5D5D] ${
                    isSelected
                      ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                      : "border-[#D6D1C7] bg-white text-[#111827] hover:border-[#0B5D5D]"
                  }`}
                >
                  <Navigation className="h-3 w-3" aria-hidden="true" />
                  <span>{isSelected ? "Active" : "Transit route"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
