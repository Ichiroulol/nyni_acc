import { describe, it, expect } from "vitest";
import {
  calculateCompatibility,
  calculateDistanceMeters,
  calculateStayQuote,
  calculateTrueCost,
  filterListings,
  findTransitRoutes,
  formatAed,
  formatDistance,
  getNearestDubaiPlaces,
  getNearestDubaiTransit,
  isDateBlocked,
  rangeHasBlockedDate,
} from "@/lib/domain";
import type { Listing, RoommateProfile, TransitRoute } from "@/lib/types";

const inclusiveListing: Listing = {
  id: "test-inclusive",
  title: "Academic City Private Room",
  area: "Dubai Academic City",
  neighborhood: "Dubai Academic City",
  addressSummary: "Academic City, Dubai",
  coordinates: { x: 64, y: 42, lat: 25.128, lng: 55.414 },
  housingType: "Private Room",
  monthlyRentAed: 2250,
  maxGuests: 1,
  bookedDateRanges: [{ start: "2026-12-20", end: "2026-12-24" }],
  costs: {
    dewaAed: 300,
    chillerAed: 200,
    wifiAed: 150,
    billsIncluded: true,
    chillerFree: true,
    depositAed: 1000,
    agencyFeePercent: 0,
    ejariFeeAed: 0,
  },
  conditions: {
    minStayMonths: 3,
    noticePeriodDays: 30,
    acceptedCheques: [1, 4, 12],
    furnished: true,
    genderPolicy: "Female Only",
    guestsAllowed: "Daytime visitors until 10 PM",
    curfew: "None",
    parkingIncluded: false,
  },
  verified: {
    status: true,
    inspectedAt: "2026-11-28",
    inspectorName: "Tariq Al Mansoori",
    hasVideoTour: true,
    zeroHiddenFees: true,
  },
  media: {
    photos: ["/placeholder.jpg"],
    videoChapters: [{ title: "Entrance", timestamp: "00:00", summary: "Lobby access" }],
  },
  transit: {
    nearestStation: "Academic City Bus Stop",
    line: "Bus",
    walkMinutes: 5,
    hubCommutes: [{ hub: "Knowledge Park", minutes: 28, mode: "Bus 365" }],
  },
  highlights: ["Study desk", "High-speed Wi-Fi"],
  availableFrom: "2026-12-12",
  landlord: {
    threadId: "landlord-test-inclusive",
    name: "Nadia Al Hashimi",
    role: "Verified Host",
    avatarInitials: "NH",
  },
};

const itemizedListing: Listing = {
  ...inclusiveListing,
  id: "test-itemized",
  title: "DIFC Gate Avenue 1BR",
  area: "DIFC",
  neighborhood: "DIFC",
  housingType: "1BR Apartment",
  monthlyRentAed: 6000,
  maxGuests: 2,
  costs: {
    dewaAed: 450,
    chillerAed: 350,
    wifiAed: 300,
    billsIncluded: false,
    chillerFree: false,
    depositAed: 3000,
    agencyFeePercent: 5,
    ejariFeeAed: 220,
  },
  conditions: {
    ...inclusiveListing.conditions,
    acceptedCheques: [1, 4],
    genderPolicy: "Any",
  },
  transit: {
    nearestStation: "Financial Centre Metro",
    line: "Red",
    walkMinutes: 4,
    hubCommutes: [],
  },
};

const candidate: RoommateProfile = {
  id: "rm-1",
  threadId: "roommate-rm-1",
  name: "Layla",
  age: 21,
  role: "CS Student",
  institutionOrCompany: "UOWD",
  neighborhood: "JLT",
  bio: "Quiet weekday study routine.",
  moveInWindow: "January 2027",
  verifiedStudentOrPro: true,
  avatarInitials: "LA",
  avatarTone: "#0F5C5C",
  sleepSchedule: "Early Bird",
  cleanliness: 5,
  noiseLevel: "Quiet",
  smoking: false,
  petsOk: false,
  budgetMaxAed: 3000,
  preferredArea: "JLT",
  interests: ["Running", "Reading", "Coffee"],
};

describe("Domain engines", () => {
  it("computes true monthly cost and stay quotes without double counting bills or NaN", () => {
    const inclusive = calculateTrueCost(inclusiveListing, 4);
    expect(inclusive.utilitiesMonthlyAed).toBe(0);
    expect(inclusive.agencyFeeAed).toBe(0);
    expect(inclusive.trueMonthlyAed).toBe(2250);
    expect(inclusive.upfrontMoveInAed).toBe(3250);

    const itemized4 = calculateTrueCost(itemizedListing, 4);
    expect(itemized4.utilitiesMonthlyAed).toBe(1100);
    expect(itemized4.trueMonthlyAed).toBe(7100);
    expect(itemized4.agencyFeeAed).toBe(3600);
    expect(itemized4.upfrontMoveInAed).toBe(7100 + 3000 + 3600 + 220);

    const itemized1 = calculateTrueCost(itemizedListing, 1);
    expect(itemized1.chequeDiscountAed).toBe(240);
    expect(itemized1.trueMonthlyAed).toBe(6860);

    const stay = calculateStayQuote(itemizedListing, "2026-12-26", "2027-01-25", 4);
    expect(stay.nights).toBe(30);
    expect(stay.totalDueNowAed).toBeGreaterThan(0);
    expect(Number.isNaN(stay.totalDueNowAed)).toBe(false);
    expect(formatAed(4600)).toContain("4,600");
  });

  it("blocks dates before availableFrom and inside bookedDateRanges", () => {
    expect(isDateBlocked("2026-12-10", inclusiveListing)).toBe(true);
    expect(isDateBlocked("2026-12-15", inclusiveListing)).toBe(false);
    expect(isDateBlocked("2026-12-22", inclusiveListing)).toBe(true);
    expect(rangeHasBlockedDate("2026-12-18", "2026-12-25", inclusiveListing)).toBe(true);
    expect(rangeHasBlockedDate("2026-12-26", "2026-12-30", inclusiveListing)).toBe(false);
  });

  it("filters listings by true monthly cost, transit distance, and query", () => {
    const all = [itemizedListing, inclusiveListing];
    expect(filterListings(all, { maxMonthlyAed: 2500 })).toHaveLength(1);
    expect(filterListings(all, { billsIncludedOnly: true })).toHaveLength(1);
    expect(filterListings(all, { nearMetroOnly: true, sortBy: "walk-asc" })[0].id).toBe(
      "test-itemized"
    );
    expect(filterListings(all, { query: "difc" })).toHaveLength(1);
  });

  it("bounds compatibility scores to [0, 100] even for opposite or partial profiles", () => {
    const identical = calculateCompatibility(candidate, candidate);
    expect(identical.score).toBe(100);
    expect(identical.reasons.length).toBeGreaterThan(0);

    const opposite = calculateCompatibility(
      {
        sleepSchedule: "Night Owl",
        cleanliness: 1,
        noiseLevel: "Social",
        smoking: true,
        petsOk: true,
        budgetMaxAed: 1200,
        preferredArea: "Business Bay",
        interests: ["Gaming"],
      },
      candidate
    );
    expect(opposite.score).toBeGreaterThanOrEqual(0);
    expect(opposite.score).toBeLessThanOrEqual(100);

    const partial = calculateCompatibility({ interests: [] }, candidate);
    expect(partial.score).toBeGreaterThanOrEqual(0);
    expect(partial.score).toBeLessThanOrEqual(100);
  });

  it("matches transit routes case-insensitively", () => {
    const routes: TransitRoute[] = [
      {
        id: "r1",
        fromArea: "JLT",
        toHub: "Knowledge Park",
        area: "JLT",
        durationMinutes: 22,
        nolFareAed: 5,
        studentFareAed: 2.5,
        frequencyMinutes: 6,
        steps: [{ mode: "Metro Red", label: "DMCC -> Al Khail", minutes: 10 }],
      },
    ];
    expect(findTransitRoutes(routes, "jlt", "knowledge")).toHaveLength(1);
    expect(findTransitRoutes(routes, "All", "All")).toHaveLength(1);
    expect(findTransitRoutes(routes, "Business Bay", "All")).toHaveLength(0);
  });

  it("computes Haversine distances, formats meters/km, and finds nearest Dubai transit", () => {
    expect(calculateDistanceMeters(25.0695, 55.1413, 25.0695, 55.1413)).toBe(0);
    expect(formatDistance(150)).toBe("150 m");
    expect(formatDistance(1240)).toBe("1.2 km");
    expect(formatDistance(-5)).toBe("0 m");

    const nearestToJlt = getNearestDubaiTransit(25.0695, 55.1413, 3);
    expect(nearestToJlt).toHaveLength(3);
    expect(nearestToJlt[0].station.name).toMatch(/DMCC Metro/i);
    expect(nearestToJlt[0].distanceMeters).toBeLessThanOrEqual(500);
    expect(nearestToJlt[0].walkMinutes).toBeGreaterThanOrEqual(1);
  });

  it("finds nearest real Dubai stores, cafes & services and filters by category", () => {
    const nearbyAll = getNearestDubaiPlaces(25.0695, 55.1413, "All", 3);
    expect(nearbyAll).toHaveLength(3);
    expect(nearbyAll[0].distanceMeters).toBeLessThanOrEqual(300);

    const nearbyGroceries = getNearestDubaiPlaces(25.0695, 55.1413, "Groceries", 3);
    expect(nearbyGroceries).toHaveLength(3);
    expect(nearbyGroceries.every((item) => item.place.category === "Groceries")).toBe(true);
    expect(nearbyGroceries[0].place.name).toMatch(/Carrefour Market JLT/i);
  });
});
