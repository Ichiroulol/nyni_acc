import type {
  ChequePlan,
  Listing,
  ListingFilters,
  RoommateProfile,
  TransitRoute,
  UserLifestyleProfile,
} from "./types";

const AED_FORMATTER = new Intl.NumberFormat("en-AE", {
  maximumFractionDigits: 0,
});

export function formatAed(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `AED ${AED_FORMATTER.format(safe)}`;
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "now";
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return new Intl.DateTimeFormat("en-AE", { month: "short", day: "numeric" }).format(date);
}

export function calculateTrueCost(listing: Listing, cheques: ChequePlan) {
  const baseMonthlyAed = listing.monthlyRentAed;
  const utilitiesMonthlyAed = listing.costs.billsIncluded
    ? 0
    : listing.costs.dewaAed +
      (listing.costs.chillerFree ? 0 : listing.costs.chillerAed) +
      listing.costs.wifiAed;

  const chequeDiscountAed = cheques === 1 ? Math.round(baseMonthlyAed * 0.04) : 0;
  const chequePremiumAed = cheques === 12 ? Math.round(baseMonthlyAed * 0.02) : 0;
  const adjustedRentAed = baseMonthlyAed - chequeDiscountAed + chequePremiumAed;
  const trueMonthlyAed = adjustedRentAed + utilitiesMonthlyAed;

  const annualRentAed = adjustedRentAed * 12;
  const agencyFeeAed = Math.round((annualRentAed * listing.costs.agencyFeePercent) / 100);
  const depositAed = listing.costs.depositAed;
  const ejariFeeAed = listing.costs.ejariFeeAed;
  const upfrontMoveInAed = trueMonthlyAed + depositAed + agencyFeeAed + ejariFeeAed;

  return {
    baseMonthlyAed,
    utilitiesMonthlyAed,
    chequeDiscountAed,
    chequePremiumAed,
    trueMonthlyAed,
    agencyFeeAed,
    depositAed,
    ejariFeeAed,
    upfrontMoveInAed,
  };
}

export function calculateStayQuote(
  listing: Listing,
  checkInIso: string,
  checkOutIso: string,
  cheques: ChequePlan
) {
  const start = new Date(`${checkInIso}T00:00:00Z`).getTime();
  const end = new Date(`${checkOutIso}T00:00:00Z`).getTime();
  const rawNights = Number.isFinite(start) && Number.isFinite(end) ? Math.round((end - start) / 86400000) : 30;
  const nights = Math.max(1, rawNights);
  const monthsEquivalent = Math.max(0.1, Number((nights / 30).toFixed(2)));
  const monthly = calculateTrueCost(listing, cheques);

  const stayRentAed = Math.round((monthly.baseMonthlyAed - monthly.chequeDiscountAed + monthly.chequePremiumAed) * (nights / 30));
  const utilitiesAed = Math.round(monthly.utilitiesMonthlyAed * (nights / 30));
  const totalDueNowAed =
    stayRentAed + utilitiesAed + monthly.depositAed + monthly.agencyFeeAed + monthly.ejariFeeAed;

  return {
    nights,
    monthsEquivalent,
    stayRentAed,
    utilitiesAed,
    depositAed: monthly.depositAed,
    agencyFeeAed: monthly.agencyFeeAed,
    ejariFeeAed: monthly.ejariFeeAed,
    totalDueNowAed,
    monthlyEffectiveAed: monthly.trueMonthlyAed,
  };
}

export function isDateBlocked(dateIso: string, listing: Listing): boolean {
  if (dateIso < listing.availableFrom) return true;
  return listing.bookedDateRanges.some(
    (range) => dateIso >= range.start && dateIso <= range.end
  );
}

export function rangeHasBlockedDate(startIso: string, endIso: string, listing: Listing): boolean {
  if (!startIso || !endIso || endIso <= startIso) return true;
  if (startIso < listing.availableFrom) return true;
  return listing.bookedDateRanges.some(
    (range) => startIso <= range.end && endIso >= range.start
  );
}

export function filterListings(listings: Listing[], filters: ListingFilters): Listing[] {
  const query = (filters.query ?? "").trim().toLowerCase();

  const filtered = listings.filter((item) => {
    if (filters.emirate && filters.emirate !== "All" && item.emirate !== filters.emirate) {
      return false;
    }
    if (
      filters.housingType &&
      filters.housingType !== "All" &&
      item.housingType !== filters.housingType
    ) {
      return false;
    }
    if (filters.billsIncludedOnly && !item.costs.billsIncluded) {
      return false;
    }
    if (filters.nearMetroOnly && item.transit.walkMinutes > 10) {
      return false;
    }
    if (filters.videoTourOnly && !item.verified.hasVideoTour) {
      return false;
    }
    if (
      filters.genderPolicy &&
      filters.genderPolicy !== "All" &&
      item.conditions.genderPolicy !== filters.genderPolicy
    ) {
      return false;
    }
    if (typeof filters.maxMonthlyAed === "number") {
      const defaultCheque = item.conditions.acceptedCheques.includes(4)
        ? 4
        : item.conditions.acceptedCheques[0];
      if (calculateTrueCost(item, defaultCheque).trueMonthlyAed > filters.maxMonthlyAed) {
        return false;
      }
    }
    if (query) {
      const haystack = `${item.title} ${item.neighborhood} ${item.emirate} ${item.transit.nearestStation} ${item.housingType}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  const getDisplayMonthly = (item: Listing) =>
    calculateTrueCost(
      item,
      item.conditions.acceptedCheques.includes(4) ? 4 : item.conditions.acceptedCheques[0]
    ).trueMonthlyAed;

  if (filters.sortBy === "price-asc") {
    sorted.sort((a, b) => getDisplayMonthly(a) - getDisplayMonthly(b));
  } else if (filters.sortBy === "price-desc") {
    sorted.sort((a, b) => getDisplayMonthly(b) - getDisplayMonthly(a));
  } else if (filters.sortBy === "walk-asc") {
    sorted.sort((a, b) => a.transit.walkMinutes - b.transit.walkMinutes);
  }

  return sorted;
}

export function calculateCompatibility(
  user: Partial<UserLifestyleProfile>,
  candidate: RoommateProfile
): { score: number; reasons: string[] } {
  let score = 45;
  const reasons: string[] = [];

  if (user.sleepSchedule) {
    if (user.sleepSchedule === candidate.sleepSchedule) {
      score += 18;
      reasons.push(`Same sleep rhythm (${candidate.sleepSchedule})`);
    } else if (
      user.sleepSchedule === "Balanced" ||
      candidate.sleepSchedule === "Balanced"
    ) {
      score += 8;
    } else {
      score -= 10;
    }
  }

  if (typeof user.cleanliness === "number") {
    const diff = Math.abs(user.cleanliness - candidate.cleanliness);
    if (diff === 0) {
      score += 15;
      reasons.push("Matches cleanliness standards");
    } else if (diff === 1) {
      score += 9;
    } else if (diff >= 3) {
      score -= 10;
    }
  }

  if (user.noiseLevel) {
    if (user.noiseLevel === candidate.noiseLevel) {
      score += 12;
      reasons.push(`${candidate.noiseLevel} home atmosphere`);
    } else if (user.noiseLevel === "Moderate" || candidate.noiseLevel === "Moderate") {
      score += 4;
    } else {
      score -= 8;
    }
  }

  if (typeof user.smoking === "boolean") {
    if (user.smoking === candidate.smoking) {
      score += 8;
      if (!candidate.smoking) reasons.push("Non-smoking household");
    } else {
      score -= 12;
    }
  }

  if (typeof user.petsOk === "boolean" && user.petsOk === candidate.petsOk) {
    score += 4;
  }

  if (user.preferredEmirate && user.preferredEmirate === candidate.preferredEmirate) {
    score += 6;
    reasons.push(`Looking in ${candidate.preferredEmirate}`);
  }

  if (typeof user.budgetMaxAed === "number") {
    if (Math.abs(user.budgetMaxAed - candidate.budgetMaxAed) <= 600) {
      score += 6;
      reasons.push(`Aligned AED ${candidate.budgetMaxAed.toLocaleString()} budget`);
    } else if (Math.abs(user.budgetMaxAed - candidate.budgetMaxAed) > 1500) {
      score -= 5;
    }
  }

  const userInterests = new Set((user.interests ?? []).map((i) => i.toLowerCase()));
  const shared = candidate.interests.filter((interest) =>
    userInterests.has(interest.toLowerCase())
  );
  if (shared.length > 0) {
    score += Math.min(12, shared.length * 5);
    reasons.push(`Shared interest: ${shared[0]}`);
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  if (reasons.length === 0) {
    reasons.push(`Move-in window: ${candidate.moveInWindow}`);
  }

  return { score: clamped, reasons: reasons.slice(0, 3) };
}

export function findTransitRoutes(
  routes: TransitRoute[],
  fromArea: string,
  toHub: string
): TransitRoute[] {
  const fromNeedle = fromArea.trim().toLowerCase();
  const toNeedle = toHub.trim().toLowerCase();

  return routes.filter((route) => {
    const fromMatch =
      !fromNeedle ||
      fromNeedle === "all" ||
      route.fromArea.toLowerCase().includes(fromNeedle);
    const toMatch =
      !toNeedle ||
      toNeedle === "all" ||
      route.toHub.toLowerCase().includes(toNeedle);
    return fromMatch && toMatch;
  });
}
