"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink, MapPin, Navigation, Store, Train } from "lucide-react";
import type { Listing, NearbyPlaceCategory, TransitLine } from "@/lib/types";
import {
  calculateTrueCost,
  formatAed,
  getNearestDubaiPlaces,
  getNearestDubaiTransit,
} from "@/lib/domain";

const LINE_DOT_CLASSES: Record<TransitLine, string> = {
  Red: "bg-[#E21B22]",
  Green: "bg-[#009A44]",
  Tram: "bg-[#F58220]",
  Bus: "bg-[#2563EB]",
};

const PLACE_CATEGORIES: (NearbyPlaceCategory | "All")[] = [
  "All",
  "Groceries",
  "Cafe & Food",
  "Pharmacy",
  "Services",
];

type ActiveMapRoute = {
  listingId: string;
  kind: "transit" | "place";
  targetId: string;
  targetName: string;
  lat: number;
  lng: number;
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

  const [detailsTab, setDetailsTab] = useState<"transit" | "places">("transit");
  const [placeCategory, setPlaceCategory] = useState<NearbyPlaceCategory | "All">("All");
  const [routeState, setRouteState] = useState<ActiveMapRoute | null>(null);

  const nearbyTransit = getNearestDubaiTransit(lat, lng, 3);
  const nearbyPlaces = getNearestDubaiPlaces(lat, lng, placeCategory, 3);

  const activeRoute = active && routeState?.listingId === active.id ? routeState : null;

  const mapSrc = activeRoute
    ? `https://maps.google.com/maps?saddr=${lat},${lng}&daddr=${activeRoute.lat},${activeRoute.lng}&dirflg=${
        activeRoute.kind === "transit" ? "r" : "w"
      }&output=embed`
    : `https://maps.google.com/maps?q=${lat},${lng}&hl=en&z=${zoom}&output=embed`;

  const externalDirectionsHref = activeRoute
    ? `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${activeRoute.lat},${activeRoute.lng}&travelmode=${
        activeRoute.kind === "transit" ? "transit" : "walking"
      }`
    : null;

  const toggleRoute = (
    kind: "transit" | "place",
    targetId: string,
    targetName: string,
    targetLat: number,
    targetLng: number
  ) => {
    if (!active) return;
    setRouteState((prev) =>
      prev?.listingId === active.id && prev.kind === kind && prev.targetId === targetId
        ? null
        : {
            listingId: active.id,
            kind,
            targetId,
            targetName,
            lat: targetLat,
            lng: targetLng,
          }
    );
  };

  return (
    <div className="clay-card flex h-full flex-col overflow-hidden rounded-3xl border border-[#DDD6C9] bg-white">
      {/* Pinned compact header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#DDD6C9] bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-[#18181B]">
          <MapPin className="h-4 w-4 shrink-0 text-[#0B5D5D]" aria-hidden="true" />
          <span className="truncate">
            {activeRoute
              ? `${activeRoute.kind === "transit" ? "Transit" : "Walk"} to ${activeRoute.targetName}`
              : "Dubai Google Map"}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {activeRoute && externalDirectionsHref ? (
            <>
              <button
                type="button"
                onClick={() => setRouteState(null)}
                className="whitespace-nowrap rounded-full border border-[#C9C0B0] bg-[#EFECE4] px-3 py-1 text-xs font-semibold text-[#18181B] hover:border-[#18181B]"
              >
                Pin view
              </button>
              <a
                href={externalDirectionsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-[#0B5D5D] px-3 py-1 text-xs font-semibold text-white hover:bg-[#084949]"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </>
          ) : (
            !singleListingMode &&
            active && (
              <Link
                href={`/listings/${active.id}`}
                className="whitespace-nowrap rounded-full border border-[#C9C0B0] bg-[#F3EFE7] px-3 py-1 text-xs font-semibold text-[#0B5D5D] hover:border-[#0B5D5D]"
              >
                View home
              </Link>
            )
          )}
        </div>
      </div>

      {/* Pinned listing selector */}
      {!singleListingMode && listings.length > 0 && (
        <div className="shrink-0 border-b border-[#DDD6C9] bg-[#F3EFE7] px-4 py-2">
          <select
            aria-label="Select listing on map"
            value={active?.id ?? ""}
            onChange={(e) => {
              onSelectListing?.(e.target.value);
              setRouteState(null);
            }}
            className="h-9 w-full rounded-xl border border-[#C9C0B0] bg-white px-3 text-xs font-semibold text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
          >
            {listings.map((item) => {
              const plan = item.conditions.acceptedCheques.includes(4)
                ? 4
                : item.conditions.acceptedCheques[0];
              const monthly = calculateTrueCost(item, plan).trueMonthlyAed;
              return (
                <option key={item.id} value={item.id}>
                  {item.area} — {item.title} ({formatAed(monthly)}/mo)
                </option>
              );
            })}
          </select>
        </div>
      )}

      {/* Scrollable body: spacious Google Map + calm hairline transit/places section */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <div className="h-[280px] sm:h-[320px] w-full bg-[#EFECE4]">
          <iframe
            title="Dubai Google Map"
            src={mapSrc}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full w-full border-0"
          />
        </div>

        <div className="border-t border-[#DDD6C9] bg-white p-4">
          <div
            role="tablist"
            aria-label="Nearby map details"
            className="mb-3 flex items-center gap-1 rounded-full border border-[#DDD6C9] bg-[#EFECE4] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={detailsTab === "transit"}
              onClick={() => setDetailsTab("transit")}
              className={`inline-flex flex-1 h-8 items-center justify-center gap-1 rounded-full px-3 whitespace-nowrap text-[11px] sm:text-xs font-semibold transition-colors ${
                detailsTab === "transit"
                  ? "bg-white text-[#18181B] shadow-corporate-card"
                  : "text-[#3F3F46] hover:text-[#18181B]"
              }`}
            >
              <Train className="h-3 w-3 shrink-0 text-[#0B5D5D]" aria-hidden="true" />
              <span>Public Transport</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={detailsTab === "places"}
              onClick={() => setDetailsTab("places")}
              className={`inline-flex flex-[1.35] h-8 items-center justify-center gap-1 rounded-full px-3 whitespace-nowrap text-[11px] sm:text-xs font-semibold transition-colors ${
                detailsTab === "places"
                  ? "bg-white text-[#18181B] shadow-corporate-card"
                  : "text-[#3F3F46] hover:text-[#18181B]"
              }`}
            >
              <Store className="h-3 w-3 shrink-0 text-[#C24D32]" aria-hidden="true" />
              <span>Stores, Cafes &amp; Services</span>
            </button>
          </div>

          {detailsTab === "transit" ? (
            <div>
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <h3 className="font-semibold text-[#3F3F46]">Nearest Dubai Public Transport</h3>
                {active && <span className="truncate">{active.area}</span>}
              </div>

              <ul className="mt-2 divide-y divide-[#DDD6C9]">
                {nearbyTransit.map(({ station, distanceLabel, walkMinutes }) => {
                  const isSelected =
                    activeRoute?.kind === "transit" && activeRoute.targetId === station.id;
                  return (
                    <li
                      key={station.id}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${LINE_DOT_CLASSES[station.line]}`}
                            aria-hidden="true"
                          />
                          <p className="truncate text-xs font-semibold text-[#18181B]">
                            {station.name}
                          </p>
                        </div>
                        <p className="mt-1 tabular-nums text-[11px] text-[#57534E]">
                          {station.line} · {distanceLabel} · {walkMinutes} min walk · Every{" "}
                          {station.frequencyMinutes}m
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          toggleRoute("transit", station.id, station.name, station.lat, station.lng)
                        }
                        aria-pressed={isSelected}
                        className={`btn-tactile inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#0B5D5D] ${
                          isSelected
                            ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                            : "border-[#C9C0B0] bg-[#F3EFE7] text-[#18181B] hover:border-[#0B5D5D]"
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
          ) : (
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#57534E]">
                <h3 className="font-semibold text-[#3F3F46]">Nearby Stores, Cafes &amp; Services</h3>
                {active && <span className="truncate">{active.area}</span>}
              </div>

              <div className="mt-2 flex flex-wrap gap-1">
                {PLACE_CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={placeCategory === category}
                    onClick={() => setPlaceCategory(category)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      placeCategory === category
                        ? "border-[#18181B] bg-[#18181B] text-white"
                        : "border-[#DDD6C9] bg-[#F3EFE7] text-[#3F3F46] hover:text-[#18181B]"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              <ul className="mt-2 divide-y divide-[#DDD6C9]">
                {nearbyPlaces.map(({ place, distanceLabel, walkMinutes }) => {
                  const isSelected =
                    activeRoute?.kind === "place" && activeRoute.targetId === place.id;
                  return (
                    <li
                      key={place.id}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#18181B]">
                          {place.name}
                        </p>
                        <p className="mt-1 tabular-nums text-[11px] text-[#57534E]">
                          {place.category} · {distanceLabel} · {walkMinutes} min walk
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          toggleRoute("place", place.id, place.name, place.lat, place.lng)
                        }
                        aria-pressed={isSelected}
                        className={`btn-tactile inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#0B5D5D] ${
                          isSelected
                            ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                            : "border-[#C9C0B0] bg-[#F3EFE7] text-[#18181B] hover:border-[#0B5D5D]"
                        }`}
                      >
                        <Navigation className="h-3 w-3" aria-hidden="true" />
                        <span>{isSelected ? "Active" : "Walk route"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
