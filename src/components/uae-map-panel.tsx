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

const LINE_BADGE_CLASSES: Record<TransitLine, string> = {
  Red: "bg-[#E21B22] text-white",
  Green: "bg-[#009A44] text-white",
  Tram: "bg-[#F58220] text-white",
  Bus: "bg-[#2563EB] text-white",
};

const PLACE_CATEGORY_BADGES: Record<NearbyPlaceCategory, string> = {
  Groceries: "bg-[#ECF5F5] text-[#0B5D5D]",
  "Cafe & Food": "bg-[#F7EBE6] text-[#B85635]",
  Pharmacy: "bg-[#EEF2F6] text-[#111827]",
  Services: "bg-[#F2F1EE] text-[#4B5563]",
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
  const nearbyPlaces = getNearestDubaiPlaces(lat, lng, placeCategory, 4);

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
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#E6E4DF] bg-white shadow-corporate-card">
      <div className="flex items-center justify-between gap-2 border-b border-[#E6E4DF] bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-[#111827]">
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
                className="rounded-lg border border-[#E6E4DF] bg-[#F7F7F5] px-2 py-1 text-xs font-medium text-[#111827] transition-colors hover:border-[#0B5D5D]"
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
            <span className="tabular-nums font-mono text-xs text-[#6B7280]">
              {singleListingMode ? active?.area ?? "Dubai" : `${listings.length} pins`}
            </span>
          )}
        </div>
      </div>

      {!singleListingMode && listings.length > 0 && (
        <div className="border-b border-[#E6E4DF] bg-[#F7F7F5] px-4 py-2 space-y-2">
          <div className="flex items-center gap-2">
            <select
              aria-label="Select listing on map"
              value={active?.id ?? ""}
              onChange={(e) => {
                onSelectListing?.(e.target.value);
                setRouteState(null);
              }}
              className="h-9 w-full rounded-lg border border-[#D1CEC7] bg-white px-3 text-xs font-semibold text-[#111827] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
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

          <div
            aria-label="Dubai listing locations"
            className="flex gap-2 overflow-x-auto pb-1"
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
                  onClick={() => {
                    onSelectListing?.(item.id);
                    setRouteState(null);
                  }}
                  className={`btn-tactile shrink-0 rounded-full border px-3 py-1 font-mono text-xs font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-[#0B5D5D] ${
                    isActive
                      ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                      : "border-[#E6E4DF] bg-white text-[#111827] hover:border-[#0B5D5D]"
                  }`}
                >
                  {formatAed(monthly)} · {item.area}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="relative min-h-[240px] flex-1 bg-[#F2F1EE]">
        <iframe
          title="Dubai Google Map"
          src={mapSrc}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full min-h-[240px] w-full border-0"
        />
      </div>

      <div className="border-t border-[#E6E4DF] bg-white p-4 lg:max-h-[48%] lg:overflow-y-auto">
        {!singleListingMode && active && (
          <div className="mb-3 flex items-center justify-between gap-3 border-b border-[#E6E4DF] pb-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#111827]">{active.title}</p>
              <p className="truncate text-xs text-[#4B5563]">{active.neighborhood}, Dubai</p>
            </div>
            <Link
              href={`/listings/${active.id}`}
              className="btn-tactile shrink-0 rounded-lg bg-[#0B5D5D] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#084949]"
            >
              View home
            </Link>
          </div>
        )}

        <div
          role="tablist"
          aria-label="Nearby map details"
          className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-[#E6E4DF] bg-[#F2F1EE] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={detailsTab === "transit"}
            onClick={() => setDetailsTab("transit")}
            className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg px-2 text-xs font-semibold transition-colors ${
              detailsTab === "transit"
                ? "bg-white text-[#111827] shadow-corporate-card"
                : "text-[#4B5563] hover:text-[#111827]"
            }`}
          >
            <Train className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
            <span>Public Transport</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={detailsTab === "places"}
            onClick={() => setDetailsTab("places")}
            className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg px-2 text-xs font-semibold transition-colors ${
              detailsTab === "places"
                ? "bg-white text-[#111827] shadow-corporate-card"
                : "text-[#4B5563] hover:text-[#111827]"
            }`}
          >
            <Store className="h-4 w-4 text-[#B85635]" aria-hidden="true" />
            <span>Stores, Cafes &amp; Services</span>
          </button>
        </div>

        {detailsTab === "transit" ? (
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-semibold text-[#4B5563]">
                <Train className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
                <span>Nearest Dubai Public Transport</span>
              </h3>
              {active && (
                <span className="truncate text-xs text-[#6B7280]">{active.area}</span>
              )}
            </div>

            <ul className="mt-2 space-y-2">
              {nearbyTransit.map(({ station, distanceLabel, walkMinutes }) => {
                const isSelected =
                  activeRoute?.kind === "transit" && activeRoute.targetId === station.id;
                return (
                  <li
                    key={station.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                      isSelected
                        ? "border-[#0B5D5D] bg-[#ECF5F5]"
                        : "border-[#E6E4DF] bg-[#F7F7F5]"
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
                      <p className="mt-1 tabular-nums text-[11px] text-[#6B7280]">
                        {distanceLabel} · {walkMinutes} min walk · Every {station.frequencyMinutes}{" "}
                        min · {station.nolZone}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        toggleRoute("transit", station.id, station.name, station.lat, station.lng)
                      }
                      aria-pressed={isSelected}
                      className={`btn-tactile inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#0B5D5D] ${
                        isSelected
                          ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                          : "border-[#E6E4DF] bg-white text-[#111827] hover:border-[#0B5D5D]"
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
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-semibold text-[#4B5563]">
                <Store className="h-4 w-4 text-[#B85635]" aria-hidden="true" />
                <span>Nearby Stores, Cafes &amp; Services</span>
              </h3>
              {active && (
                <span className="truncate text-xs text-[#6B7280]">{active.area}</span>
              )}
            </div>

            <div className="mt-2 flex flex-wrap gap-1">
              {PLACE_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={placeCategory === category}
                  onClick={() => setPlaceCategory(category)}
                  className={`rounded-full border px-2 py-1 text-[11px] font-semibold transition-colors ${
                    placeCategory === category
                      ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                      : "border-[#E6E4DF] bg-[#F7F7F5] text-[#4B5563] hover:text-[#111827]"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <ul className="mt-2 space-y-2">
              {nearbyPlaces.map(({ place, distanceLabel, walkMinutes }) => {
                const isSelected =
                  activeRoute?.kind === "place" && activeRoute.targetId === place.id;
                return (
                  <li
                    key={place.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                      isSelected
                        ? "border-[#0B5D5D] bg-[#ECF5F5]"
                        : "border-[#E6E4DF] bg-[#F7F7F5]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`shrink-0 rounded px-2 py-0 text-[11px] font-semibold leading-5 ${
                            PLACE_CATEGORY_BADGES[place.category]
                          }`}
                        >
                          {place.category}
                        </span>
                        <p className="truncate text-xs font-semibold text-[#111827]">
                          {place.name}
                        </p>
                      </div>
                      <p className="mt-1 tabular-nums text-[11px] text-[#6B7280]">
                        {distanceLabel} · {walkMinutes} min walk · {place.note}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        toggleRoute("place", place.id, place.name, place.lat, place.lng)
                      }
                      aria-pressed={isSelected}
                      className={`btn-tactile inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#0B5D5D] ${
                        isSelected
                          ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                          : "border-[#E6E4DF] bg-white text-[#111827] hover:border-[#0B5D5D]"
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
  );
}
