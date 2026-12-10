import { createHash, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { dbRepo } from "@/db/repo";
import { calculateStayQuote, rangeHasBlockedDate } from "@/lib/domain";
import type { ChequePlan } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_CHEQUES: ChequePlan[] = [1, 4, 12];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidIsoDate(iso: string): boolean {
  if (!ISO_DATE_RE.test(iso)) return false;
  const parsed = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === iso;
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
  const email = searchParams.get("email")?.trim() || undefined;
  const userId = (await getOptionalSessionUserId(request)) ?? undefined;

  if (!userId && !email) {
    return NextResponse.json(
      { error: "Authentication or email filter required." },
      { status: 401 }
    );
  }

  const bookings = await dbRepo.listBookings({ userId, email });
  return NextResponse.json({ bookings }, { status: 200 });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const listingId =
    typeof body.listingId === "string" ? body.listingId.trim() : "";
  const guestName =
    typeof body.guestName === "string" ? body.guestName.trim() : "";
  const guestEmail =
    typeof body.guestEmail === "string" ? body.guestEmail.trim() : "";
  const guestPhone =
    typeof body.guestPhone === "string" ? body.guestPhone.trim() : "";
  const checkIn = typeof body.checkIn === "string" ? body.checkIn.trim() : "";
  const checkOut =
    typeof body.checkOut === "string" ? body.checkOut.trim() : "";
  const guests = body.guests;
  const cheques = body.cheques as ChequePlan;

  if (!listingId) {
    return NextResponse.json(
      { error: "Listing ID is required." },
      { status: 400 }
    );
  }
  if (!guestName) {
    return NextResponse.json(
      { error: "Guest name is required." },
      { status: 400 }
    );
  }
  if (!EMAIL_RE.test(guestEmail)) {
    return NextResponse.json(
      { error: "Valid guest email is required." },
      { status: 400 }
    );
  }
  if (!guestPhone) {
    return NextResponse.json(
      { error: "Guest phone is required." },
      { status: 400 }
    );
  }
  if (
    !isValidIsoDate(checkIn) ||
    !isValidIsoDate(checkOut) ||
    checkIn >= checkOut
  ) {
    return NextResponse.json(
      { error: "Check-out date must be after check-in date." },
      { status: 400 }
    );
  }
  if (typeof guests !== "number" || !Number.isFinite(guests) || guests < 1) {
    return NextResponse.json(
      { error: "Guests must be at least 1." },
      { status: 400 }
    );
  }
  if (!VALID_CHEQUES.includes(cheques)) {
    return NextResponse.json(
      { error: "Cheques must be 1, 4, or 12." },
      { status: 400 }
    );
  }

  const listing = await dbRepo.getListingById(listingId);
  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  if (Math.round(guests) > listing.maxGuests) {
    return NextResponse.json(
      { error: `This listing allows at most ${listing.maxGuests} guests.` },
      { status: 400 }
    );
  }

  if (rangeHasBlockedDate(checkIn, checkOut, listing)) {
    return NextResponse.json(
      { error: "Selected dates overlap with an existing booking." },
      { status: 409 }
    );
  }

  const quote = calculateStayQuote(listing, checkIn, checkOut, cheques);
  const userId = await getOptionalSessionUserId(request);

  const booking = await dbRepo.createBooking({
    id: `bk-${randomUUID()}`,
    listingId,
    userId,
    guestName,
    guestEmail: guestEmail.toLowerCase(),
    guestPhone,
    checkIn,
    checkOut,
    guests: Math.round(guests),
    cheques,
    totalDueAed: quote.totalDueNowAed,
    status: "payment_failed",
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json(
    {
      error:
        "Booking failed: Payment gateway unavailable (503). Your inquiry has been saved — no charge was made.",
      booking,
    },
    { status: 503 }
  );
}
