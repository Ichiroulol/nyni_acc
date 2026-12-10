import { createHash, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { dbRepo } from "@/db/repo";
import { filterListings } from "@/lib/domain";
import {
  DUBAI_AREAS,
  type HousingType,
  type Listing,
  type ListingFilters,
  type TransitLine,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_HOUSING_TYPES: HousingType[] = [
  "Studio",
  "Private Room",
  "Shared Room",
  "1BR Apartment",
];

const VALID_GENDER_POLICIES = ["Any", "Female Only", "Male Only"] as const;
const VALID_TRANSIT_LINES: TransitLine[] = ["Red", "Green", "Tram", "Bus"];

const DEFAULT_DUBAI_PHOTOS = [
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
];

const AREA_COORDINATES: Record<string, { x: number; y: number; lat: number; lng: number }> = {
  JLT: { x: 34, y: 66, lat: 25.0695, lng: 55.1413 },
  "Dubai Marina": { x: 28, y: 70, lat: 25.0772, lng: 55.1348 },
  "Barsha Heights": { x: 40, y: 58, lat: 25.0985, lng: 55.1742 },
  "Business Bay": { x: 54, y: 46, lat: 25.1865, lng: 55.2644 },
  DIFC: { x: 56, y: 42, lat: 25.2116, lng: 55.2815 },
  "Dubai Academic City": { x: 64, y: 58, lat: 25.1212, lng: 55.4126 },
  "Knowledge Park": { x: 35, y: 62, lat: 25.1029, lng: 55.1624 },
  "Al Nahda 1": { x: 74, y: 24, lat: 25.2869, lng: 55.3679 },
  "Discovery Gardens": { x: 30, y: 76, lat: 25.0419, lng: 55.1381 },
  "Dubai Silicon Oasis": { x: 68, y: 52, lat: 25.1257, lng: 55.3821 },
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function parseSessionTokenFromHeader(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === "propsearch_session") {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

async function getOptionalSessionUserId(request: Request): Promise<string | null> {
  let token: string | null = null;
  try {
    const store = await cookies();
    token = store.get("propsearch_session")?.value ?? null;
  } catch {
    token = parseSessionTokenFromHeader(request.headers.get("cookie"));
  }
  if (!token) return null;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const user = await dbRepo.getUserBySessionTokenHash(tokenHash);
  return user?.id ?? null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const maxRaw = searchParams.get("max");
  const parsedMax =
    maxRaw && maxRaw !== "All" && Number.isFinite(Number(maxRaw))
      ? Number(maxRaw)
      : undefined;

  const filters: ListingFilters = {
    query: searchParams.get("q") ?? undefined,
    area: (searchParams.get("area") as ListingFilters["area"]) ?? undefined,
    housingType:
      (searchParams.get("type") as ListingFilters["housingType"]) ?? undefined,
    maxMonthlyAed: parsedMax,
    billsIncludedOnly:
      searchParams.get("bills") === "1" || searchParams.get("bills") === "true",
    nearMetroOnly:
      searchParams.get("metro") === "1" || searchParams.get("metro") === "true",
    videoTourOnly:
      searchParams.get("video") === "1" || searchParams.get("video") === "true",
    genderPolicy:
      (searchParams.get("gender") as ListingFilters["genderPolicy"]) ?? undefined,
    sortBy: (searchParams.get("sort") as ListingFilters["sortBy"]) ?? undefined,
  };

  const allListings = await dbRepo.listListings();
  const listings = filterListings(allListings, filters);
  return NextResponse.json({ listings }, { status: 200 });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const area = typeof body.area === "string" ? body.area.trim() : "";
  const neighborhood =
    typeof body.neighborhood === "string" ? body.neighborhood.trim() : "";
  const housingType = body.housingType as HousingType;
  const monthlyRentAed = body.monthlyRentAed;

  const billsIncluded = Boolean(body.billsIncluded);
  const chillerFree = Boolean(body.chillerFree);

  const dewaAed = body.dewaAed ?? 0;
  const chillerAed = body.chillerAed ?? 0;
  const wifiAed = body.wifiAed ?? 0;
  const depositAed = body.depositAed ?? 0;
  const agencyFeePercent = body.agencyFeePercent ?? 0;
  const ejariFeeAed = body.ejariFeeAed ?? 0;

  const nearestStation =
    typeof body.nearestStation === "string" ? body.nearestStation.trim() : "";
  const walkMinutes = body.walkMinutes;
  const genderPolicy = body.genderPolicy as (typeof VALID_GENDER_POLICIES)[number];

  if (!title) {
    return NextResponse.json({ error: "Title is required." }, { status: 400 });
  }
  if (!(DUBAI_AREAS as readonly string[]).includes(area)) {
    return NextResponse.json(
      { error: "Area must be a valid Dubai neighborhood." },
      { status: 400 }
    );
  }
  if (!neighborhood) {
    return NextResponse.json(
      { error: "Neighborhood is required." },
      { status: 400 }
    );
  }
  if (!VALID_HOUSING_TYPES.includes(housingType)) {
    return NextResponse.json(
      { error: "Invalid housing type." },
      { status: 400 }
    );
  }
  if (
    typeof monthlyRentAed !== "number" ||
    !Number.isFinite(monthlyRentAed) ||
    monthlyRentAed <= 0
  ) {
    return NextResponse.json(
      { error: "Monthly rent must be a positive number in AED." },
      { status: 400 }
    );
  }
  if (
    !isNonNegativeNumber(dewaAed) ||
    !isNonNegativeNumber(chillerAed) ||
    !isNonNegativeNumber(wifiAed) ||
    !isNonNegativeNumber(depositAed) ||
    !isNonNegativeNumber(agencyFeePercent) ||
    !isNonNegativeNumber(ejariFeeAed)
  ) {
    return NextResponse.json(
      { error: "Utility and move-in fees must be non-negative numbers." },
      { status: 400 }
    );
  }
  if (!nearestStation) {
    return NextResponse.json(
      { error: "Nearest transit station is required." },
      { status: 400 }
    );
  }
  if (!isNonNegativeNumber(walkMinutes)) {
    return NextResponse.json(
      { error: "Walk minutes must be a non-negative number." },
      { status: 400 }
    );
  }
  if (!VALID_GENDER_POLICIES.includes(genderPolicy)) {
    return NextResponse.json(
      { error: "Invalid gender policy." },
      { status: 400 }
    );
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const id = `dubai-${slugify(area)}-${slugify(title).slice(0, 24)}-${randomUUID().slice(0, 6)}`;
  const transitLine: TransitLine = VALID_TRANSIT_LINES.includes(
    body.transitLine as TransitLine
  )
    ? (body.transitLine as TransitLine)
    : "Red";

  const photos =
    Array.isArray(body.photos) &&
    body.photos.every((p) => typeof p === "string" && p.trim().length > 0) &&
    body.photos.length > 0
      ? (body.photos as string[])
      : DEFAULT_DUBAI_PHOTOS;

  const landlordName =
    typeof body.landlordName === "string" && body.landlordName.trim()
      ? body.landlordName.trim()
      : "Dubai Verified Host";
  const initials = landlordName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "DH";

  const highlights: string[] = [];
  if (billsIncluded) {
    highlights.push("All bills included (DEWA, chiller & Wi-Fi)");
  } else if (chillerFree) {
    highlights.push("Chiller-free AC");
  }
  highlights.push(`${Math.round(walkMinutes)} min walk to ${nearestStation}`);
  highlights.push(`${housingType} in ${area}`);

  const listing: Listing = {
    id,
    title,
    area,
    neighborhood,
    addressSummary:
      typeof body.addressSummary === "string" && body.addressSummary.trim()
        ? body.addressSummary.trim()
        : `${neighborhood}, ${area}, Dubai`,
    coordinates: AREA_COORDINATES[area] ?? { x: 50, y: 50, lat: 25.1865, lng: 55.2644 },
    housingType,
    monthlyRentAed: Math.round(monthlyRentAed),
    maxGuests:
      typeof body.maxGuests === "number" &&
      Number.isFinite(body.maxGuests) &&
      body.maxGuests >= 1
        ? Math.round(body.maxGuests)
        : housingType === "1BR Apartment"
        ? 3
        : housingType === "Studio"
        ? 2
        : 1,
    bookedDateRanges: [],
    costs: {
      dewaAed: billsIncluded ? 0 : Math.round(dewaAed),
      chillerAed: billsIncluded || chillerFree ? 0 : Math.round(chillerAed),
      wifiAed: billsIncluded ? 0 : Math.round(wifiAed),
      billsIncluded,
      chillerFree,
      depositAed: Math.round(depositAed),
      agencyFeePercent,
      ejariFeeAed: Math.round(ejariFeeAed),
    },
    conditions: {
      minStayMonths:
        typeof body.minStayMonths === "number" &&
        Number.isFinite(body.minStayMonths) &&
        body.minStayMonths >= 1
          ? Math.round(body.minStayMonths)
          : 3,
      noticePeriodDays: 30,
      acceptedCheques: [1, 4, 12],
      furnished: true,
      genderPolicy,
      guestsAllowed: "Overnight guests permitted with building registration",
      curfew: "None",
      parkingIncluded: Boolean(body.parkingIncluded),
    },
    verified: {
      status: true,
      inspectedAt: todayIso,
      inspectorName: "PropSearch Dubai Desk",
      hasVideoTour: false,
      zeroHiddenFees: true,
    },
    media: {
      photos,
      videoChapters: [],
    },
    transit: {
      nearestStation,
      line: transitLine,
      walkMinutes: Math.round(walkMinutes),
      hubCommutes: [
        {
          hub: "Knowledge Park / Media City",
          minutes: Math.round(walkMinutes) + 14,
          mode: transitLine === "Bus" ? "RTA Bus" : `Metro ${transitLine}`,
        },
        {
          hub: "DIFC / Downtown",
          minutes: Math.round(walkMinutes) + 22,
          mode: transitLine === "Bus" ? "RTA Bus" : `Metro ${transitLine}`,
        },
      ],
    },
    highlights,
    availableFrom: todayIso,
    landlord: {
      threadId: `landlord-${id}`,
      name: landlordName,
      role: `Verified Landlord · ${area}`,
      avatarInitials: initials,
    },
  };

  const ownerUserId = await getOptionalSessionUserId(request);
  const created = await dbRepo.createListing(listing, ownerUserId);
  return NextResponse.json({ listing: created }, { status: 201 });
}
