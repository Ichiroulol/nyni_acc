import { describe, expect, it } from "vitest";
import {
  GET as getListings,
  POST as createListing,
} from "@/app/api/listings/route";
import { GET as getListingById } from "@/app/api/listings/[id]/route";
import {
  GET as getBookings,
  POST as createBooking,
} from "@/app/api/bookings/route";
import { PATCH as cancelBooking } from "@/app/api/bookings/[id]/route";

describe("Listings & Bookings API routes", () => {
  it("GET /api/listings returns >= 10 Dubai homes and supports area filter", async () => {
    const allRes = await getListings(
      new Request("http://localhost/api/listings")
    );
    expect(allRes.status).toBe(200);
    const allData = await allRes.json();
    expect(allData.listings.length).toBeGreaterThanOrEqual(10);

    const jltRes = await getListings(
      new Request("http://localhost/api/listings?area=JLT")
    );
    expect(jltRes.status).toBe(200);
    const jltData = await jltRes.json();
    expect(jltData.listings.length).toBeGreaterThan(0);
    expect(
      jltData.listings.every((l: { area: string }) => l.area === "JLT")
    ).toBe(true);
  });

  it("GET /api/listings/nonexistent returns 404", async () => {
    const res = await getListingById(
      new Request("http://localhost/api/listings/nonexistent"),
      { params: Promise.resolve({ id: "nonexistent" }) }
    );
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toMatch(/not found/i);
  });

  it("POST /api/listings returns 400 on invalid input and 201 on valid input (immediately fetchable)", async () => {
    const badRes = await createListing(
      new Request("http://localhost/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "",
          area: "Abu Dhabi",
          monthlyRentAed: -100,
        }),
      })
    );
    expect(badRes.status).toBe(400);

    const goodRes = await createListing(
      new Request("http://localhost/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Bright Studio in Dubai Marina",
          area: "Dubai Marina",
          neighborhood: "Marina Promenade",
          housingType: "Studio",
          monthlyRentAed: 5200,
          billsIncluded: false,
          chillerFree: true,
          dewaAed: 400,
          chillerAed: 0,
          wifiAed: 220,
          depositAed: 3000,
          agencyFeePercent: 5,
          ejariFeeAed: 220,
          nearestStation: "Sobha Realty Metro Station",
          walkMinutes: 6,
          genderPolicy: "Any",
        }),
      })
    );
    expect(goodRes.status).toBe(201);
    const createdData = await goodRes.json();
    expect(createdData.listing.id).toBeTruthy();
    expect(createdData.listing.area).toBe("Dubai Marina");

    const fetchRes = await getListingById(
      new Request(`http://localhost/api/listings/${createdData.listing.id}`),
      { params: Promise.resolve({ id: createdData.listing.id }) }
    );
    expect(fetchRes.status).toBe(200);
    const fetchedData = await fetchRes.json();
    expect(fetchedData.listing.title).toBe("Bright Studio in Dubai Marina");
  });

  it("POST /api/bookings validates fields (400), rejects blocked dates (409), persists payment_failed on 503, and PATCH cancels", async () => {
    // 400 missing fields
    const badRes = await createBooking(
      new Request("http://localhost/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId: "dubai-jlt-cluster-d-studio" }),
      })
    );
    expect(badRes.status).toBe(400);

    // 409 blocked date overlap (JLT studio has 2026-12-18..2026-12-22 booked)
    const overlapRes = await createBooking(
      new Request("http://localhost/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: "dubai-jlt-cluster-d-studio",
          guestName: "Amina Tariq",
          guestEmail: "amina@student.ac.ae",
          guestPhone: "+971 50 123 4567",
          checkIn: "2026-12-19",
          checkOut: "2026-12-23",
          guests: 1,
          cheques: 4,
        }),
      })
    );
    expect(overlapRes.status).toBe(409);

    // 503 payment gateway unavailable + persists payment_failed inquiry
    const failRes = await createBooking(
      new Request("http://localhost/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: "dubai-jlt-cluster-d-studio",
          guestName: "Amina Tariq",
          guestEmail: "amina.wave3@student.ac.ae",
          guestPhone: "+971 50 123 4567",
          checkIn: "2027-02-10",
          checkOut: "2027-02-14",
          guests: 1,
          cheques: 4,
        }),
      })
    );
    expect(failRes.status).toBe(503);
    const failData = await failRes.json();
    expect(failData.error).toMatch(/503/);
    expect(failData.booking.status).toBe("payment_failed");
    expect(failData.booking.totalDueAed).toBeGreaterThan(0);

    // Verify persisted via GET /api/bookings?email=...
    const listRes = await getBookings(
      new Request(
        "http://localhost/api/bookings?email=amina.wave3@student.ac.ae"
      )
    );
    expect(listRes.status).toBe(200);
    const listData = await listRes.json();
    expect(
      listData.bookings.some(
        (b: { id: string; status: string }) =>
          b.id === failData.booking.id && b.status === "payment_failed"
      )
    ).toBe(true);

    // PATCH /api/bookings/[id] -> cancelled
    const cancelRes = await cancelBooking(
      new Request(`http://localhost/api/bookings/${failData.booking.id}`, {
        method: "PATCH",
      }),
      { params: Promise.resolve({ id: failData.booking.id }) }
    );
    expect(cancelRes.status).toBe(200);
    const cancelData = await cancelRes.json();
    expect(cancelData.booking.status).toBe("cancelled");
  });

  it("GET /api/bookings rejects unauthenticated requests without email (401) and POST /api/bookings rejects impossible dates or excess guests (400)", async () => {
    const unauthListRes = await getBookings(
      new Request("http://localhost/api/bookings")
    );
    expect(unauthListRes.status).toBe(401);

    const invalidDateRes = await createBooking(
      new Request("http://localhost/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: "dubai-jlt-cluster-d-studio",
          guestName: "Amina Tariq",
          guestEmail: "amina@student.ac.ae",
          guestPhone: "+971 50 123 4567",
          checkIn: "2026-02-31",
          checkOut: "2026-03-05",
          guests: 1,
          cheques: 4,
        }),
      })
    );
    expect(invalidDateRes.status).toBe(400);

    const tooManyGuestsRes = await createBooking(
      new Request("http://localhost/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: "dubai-jlt-cluster-d-studio",
          guestName: "Amina Tariq",
          guestEmail: "amina@student.ac.ae",
          guestPhone: "+971 50 123 4567",
          checkIn: "2027-02-15",
          checkOut: "2027-02-20",
          guests: 99,
          cheques: 4,
        }),
      })
    );
    expect(tooManyGuestsRes.status).toBe(400);
  });
});
