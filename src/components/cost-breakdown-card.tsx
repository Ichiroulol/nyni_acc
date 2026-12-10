"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import type { ChequePlan, Listing } from "@/lib/types";
import {
  calculateStayQuote,
  calculateTrueCost,
  formatAed,
  isDateBlocked,
  rangeHasBlockedDate,
} from "@/lib/domain";
import { useAppState } from "@/context/app-state";

const MONTHS = [
  { year: 2026, monthIndex: 11, label: "December 2026" },
  { year: 2027, monthIndex: 0, label: "January 2027" },
  { year: 2027, monthIndex: 1, label: "February 2027" },
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function findInitialAvailablePair(listing: Listing): { checkIn: string; checkOut: string } {
  const base = listing.availableFrom >= "2026-12-12" ? listing.availableFrom : "2026-12-12";
  for (let offset = 0; offset < 25; offset++) {
    const start = addDaysIso(base, offset);
    const end = addDaysIso(start, 4);
    if (!rangeHasBlockedDate(start, end, listing)) {
      return { checkIn: start, checkOut: end };
    }
  }
  return { checkIn: "2026-12-12", checkOut: "2026-12-16" };
}

export function CostBreakdownCard({ listing }: { listing: Listing }) {
  const { savedListingIds, toggleSavedListing } = useAppState();
  const isSaved = savedListingIds.includes(listing.id);

  const defaultCheque: ChequePlan = listing.conditions.acceptedCheques.includes(4)
    ? 4
    : listing.conditions.acceptedCheques[0];
  const initialRange = useMemo(() => findInitialAvailablePair(listing), [listing]);

  const [cheques, setCheques] = useState<ChequePlan>(defaultCheque);
  const [monthCursor, setMonthCursor] = useState(0);
  const [checkIn, setCheckIn] = useState<string>(initialRange.checkIn);
  const [checkOut, setCheckOut] = useState<string>(initialRange.checkOut);
  const [guests, setGuests] = useState<number>(1);
  const [calendarNote, setCalendarNote] = useState<string>("");

  // Checkout Modal / Mobile Sheet State
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    email?: string;
    phone?: string;
  }>({});
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "processing" | "failed">("idle");

  useEffect(() => {
    if (!checkoutOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCheckoutOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [checkoutOpen]);

  const monthlyCost = calculateTrueCost(listing, cheques);
  const stayQuote = calculateStayQuote(listing, checkIn, checkOut, cheques);
  const currentMonth = MONTHS[monthCursor];

  const daysInMonth = new Date(
    Date.UTC(currentMonth.year, currentMonth.monthIndex + 1, 0)
  ).getUTCDate();
  const firstWeekday = new Date(
    Date.UTC(currentMonth.year, currentMonth.monthIndex, 1)
  ).getUTCDay();

  const handleDayClick = (iso: string) => {
    setCalendarNote("");
    if (!checkIn || (checkIn && checkOut)) {
      setCheckIn(iso);
      setCheckOut("");
      return;
    }
    if (iso <= checkIn) {
      setCheckIn(iso);
      setCheckOut("");
      return;
    }
    if (rangeHasBlockedDate(checkIn, iso, listing)) {
      setCalendarNote("Selected range includes booked dates. Please pick open dates.");
      setCheckIn(iso);
      setCheckOut("");
      return;
    }
    setCheckOut(iso);
  };

  const openCheckout = () => {
    setFormErrors({});
    setPaymentStatus("idle");
    setCheckoutOpen(true);
  };

  const handleConfirmAndPay = async (event: React.FormEvent) => {
    event.preventDefault();
    const errors: { name?: string; email?: string; phone?: string } = {};
    if (!guestName.trim()) errors.name = "Please enter your full name.";
    if (!guestEmail.trim() || !guestEmail.includes("@")) {
      errors.email = "Please enter a valid email address.";
    }
    if (!guestPhone.trim()) errors.phone = "Please enter a Dubai phone number.";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setPaymentStatus("processing");

    try {
      await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: listing.id,
          guestName,
          guestEmail,
          guestPhone,
          checkIn,
          checkOut,
          guests,
          cheques,
        }),
      });
    } catch {
      // Gateway unavailable or offline test environment; transition cleanly to failed state.
    } finally {
      setPaymentStatus("failed");
    }
  };

  const readyToReserve = Boolean(checkIn && checkOut);

  return (
    <>
      <aside className="rounded-[14px] border border-[#E5E0D8] bg-white p-5 shadow-flat-card">
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E0D8] pb-4">
          <div>
            <p className="tabular-nums font-mono text-2xl font-bold text-[#14191F]">
              {formatAed(monthlyCost.trueMonthlyAed)}
              <span className="font-sans text-sm font-normal text-[#6E7781]"> /mo true cost</span>
            </p>
            <p className="mt-1 flex items-center gap-2 text-xs font-medium text-[#0B5D5D]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Zero hidden fees · Verified math</span>
            </p>
          </div>
          <button
            type="button"
            aria-label={`Save ${listing.title}`}
            aria-pressed={isSaved}
            onClick={() => toggleSavedListing(listing.id)}
            className="btn-tactile flex h-11 w-11 items-center justify-center rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] text-[#14191F] hover:border-[#0F5C5C]"
          >
            <Bookmark
              className={`h-4 w-4 ${isSaved ? "fill-[#0F5C5C] text-[#0F5C5C]" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Cheque Plan Selector */}
        <div className="mt-4">
          <p className="text-xs font-semibold text-[#4A525D]">Cheque payment plan</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {listing.conditions.acceptedCheques.map((plan) => (
              <button
                key={plan}
                type="button"
                aria-pressed={cheques === plan}
                onClick={() => setCheques(plan)}
                className={`btn-tactile h-10 rounded-lg border text-xs font-semibold ${
                  cheques === plan
                    ? "border-[#0F5C5C] bg-[#0F5C5C] text-white"
                    : "border-[#E5E0D8] bg-[#FAF8F5] text-[#14191F] hover:border-[#0F5C5C]"
                }`}
              >
                {plan} {plan === 1 ? "cheque" : "cheques"}
              </button>
            ))}
          </div>
        </div>

        {/* Hotel/Airbnb-Style Interactive Availability Calendar */}
        <div className="mt-5 rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
              <Calendar className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
              <span>{currentMonth.label}</span>
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous month"
                disabled={monthCursor === 0}
                onClick={() => setMonthCursor((c) => Math.max(0, c - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E0D8] bg-white text-[#14191F] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                disabled={monthCursor === MONTHS.length - 1}
                onClick={() => setMonthCursor((c) => Math.min(MONTHS.length - 1, c + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E0D8] bg-white text-[#14191F] disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((day) => (
              <span key={day} className="py-1 text-[11px] font-medium text-[#6E7781]">
                {day}
              </span>
            ))}
            {Array.from({ length: firstWeekday }).map((_, idx) => (
              <span key={`empty-${idx}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const iso = toIsoDate(currentMonth.year, currentMonth.monthIndex, dayNum);
              const blocked = isDateBlocked(iso, listing);
              const isEndpoint = iso === checkIn || iso === checkOut;
              const inRange = Boolean(checkIn && checkOut && iso > checkIn && iso < checkOut);

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={blocked}
                  aria-label={iso}
                  onClick={() => handleDayClick(iso)}
                  className={`tabular-nums flex h-10 w-full items-center justify-center rounded-full font-mono text-xs font-medium focus-visible:outline-2 focus-visible:outline-[#0F5C5C] ${
                    blocked
                      ? "cursor-not-allowed text-[#B0ABA2] line-through"
                      : isEndpoint
                      ? "bg-[#14191F] font-semibold text-white"
                      : inRange
                      ? "bg-[#E2ECEC] text-[#0F5C5C]"
                      : "text-[#14191F] hover:bg-white"
                  }`}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#E5E0D8] pt-2 text-xs text-[#4A525D]">
            <span className="tabular-nums font-mono">
              {checkIn || "Pick check-in"} → {checkOut || "Pick check-out"}
            </span>
            {checkIn && checkOut && (
              <span className="tabular-nums font-semibold text-[#14191F]">
                {stayQuote.nights} nights
              </span>
            )}
          </div>
          {calendarNote && (
            <p aria-live="polite" className="mt-1 text-xs font-medium text-[#C86D4B]">
              {calendarNote}
            </p>
          )}
        </div>

        {/* Guests Stepper */}
        <div className="mt-4 flex items-center justify-between rounded-lg border border-[#E5E0D8] px-3 py-2">
          <div>
            <p className="text-xs font-semibold text-[#14191F]">Occupants</p>
            <p className="text-[11px] text-[#6E7781]">Max {listing.maxGuests} allowed</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease occupants"
              disabled={guests <= 1}
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E0D8] text-[#14191F] disabled:opacity-40"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="tabular-nums w-5 text-center font-mono text-sm font-semibold">
              {guests}
            </span>
            <button
              type="button"
              aria-label="Increase occupants"
              disabled={guests >= listing.maxGuests}
              onClick={() => setGuests((g) => Math.min(listing.maxGuests, g + 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E0D8] text-[#14191F] disabled:opacity-40"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Itemized AED Breakdown */}
        <dl className="mt-4 space-y-2 border-t border-[#E5E0D8] pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-[#4A525D]">Base monthly rent</dt>
            <dd className="tabular-nums font-mono font-medium text-[#14191F]">
              {formatAed(monthlyCost.baseMonthlyAed)}
            </dd>
          </div>
          {monthlyCost.chequeDiscountAed > 0 && (
            <div className="flex justify-between text-[#0F5C5C]">
              <dt>1-cheque discount (4%)</dt>
              <dd className="tabular-nums font-mono font-medium">
                -{formatAed(monthlyCost.chequeDiscountAed)}
              </dd>
            </div>
          )}
          {monthlyCost.chequePremiumAed > 0 && (
            <div className="flex justify-between text-[#4A525D]">
              <dt>Monthly cheque flexibility (2%)</dt>
              <dd className="tabular-nums font-mono font-medium">
                +{formatAed(monthlyCost.chequePremiumAed)}
              </dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-[#4A525D]">Utilities</dt>
            <dd className="tabular-nums font-mono font-medium text-[#14191F]">
              {listing.costs.billsIncluded
                ? "Included (DEWA, chiller & Wi-Fi)"
                : formatAed(monthlyCost.utilitiesMonthlyAed)}
            </dd>
          </div>
          {!listing.costs.billsIncluded && (
            <div className="pl-3 text-xs text-[#6E7781] space-y-1">
              <div className="flex justify-between">
                <span>DEWA est.</span>
                <span className="tabular-nums font-mono">{formatAed(listing.costs.dewaAed)}</span>
              </div>
              <div className="flex justify-between">
                <span>Chiller / AC</span>
                <span className="tabular-nums font-mono">
                  {listing.costs.chillerFree ? "Free" : formatAed(listing.costs.chillerAed)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Home Wi-Fi</span>
                <span className="tabular-nums font-mono">{formatAed(listing.costs.wifiAed)}</span>
              </div>
            </div>
          )}
          <div className="flex justify-between border-t border-[#E5E0D8] pt-2">
            <dt className="text-[#4A525D]">Refundable deposit</dt>
            <dd className="tabular-nums font-mono text-[#14191F]">
              {formatAed(monthlyCost.depositAed)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#4A525D]">Agency &amp; Ejari fees</dt>
            <dd className="tabular-nums font-mono text-[#14191F]">
              {formatAed(monthlyCost.agencyFeeAed + monthlyCost.ejariFeeAed)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-[#E5E0D8] pt-2 font-semibold text-[#14191F]">
            <dt>
              {readyToReserve ? `Total due (${stayQuote.nights} nights + deposit)` : "Move-in total"}
            </dt>
            <dd className="tabular-nums font-mono">
              {formatAed(readyToReserve ? stayQuote.totalDueNowAed : monthlyCost.upfrontMoveInAed)}
            </dd>
          </div>
        </dl>

        <div className="mt-5 space-y-3">
          <button
            type="button"
            disabled={!readyToReserve}
            onClick={openCheckout}
            className="btn-tactile h-12 w-full rounded-lg bg-[#0F5C5C] px-4 text-sm font-semibold text-white hover:bg-[#0B4747] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
          >
            Reserve home
          </button>

          <Link
            href={`/messages?thread=${listing.landlord.threadId}`}
            className="btn-tactile flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-4 text-sm font-semibold text-[#14191F] hover:bg-[#FAF8F5]"
          >
            <MessageCircle className="h-4 w-4 text-[#0F5C5C]" aria-hidden="true" />
            <span>Message {listing.landlord.name}</span>
          </Link>
        </div>
      </aside>

      {/* Mobile Sticky Booking Bar */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-[#E5E0D8] bg-white/95 px-4 py-3 backdrop-blur-sm pb-[max(12px,env(safe-area-inset-bottom))]">
        <div>
          <p className="tabular-nums font-mono text-base font-bold text-[#14191F]">
            {formatAed(monthlyCost.trueMonthlyAed)}
            <span className="font-sans text-xs font-normal text-[#6E7781]">/mo</span>
          </p>
          <p className="tabular-nums text-xs text-[#4A525D]">
            {readyToReserve ? `${stayQuote.nights} nights selected` : "Select dates above"}
          </p>
        </div>
        <button
          type="button"
          disabled={!readyToReserve}
          onClick={openCheckout}
          className="btn-tactile h-12 rounded-lg bg-[#0F5C5C] px-5 text-sm font-semibold text-white disabled:opacity-50"
        >
          Reserve home
        </button>
      </div>

      {/* Booking Checkout Modal / Mobile Sheet (fails cleanly at payment gateway) */}
      {checkoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Complete booking"
        >
          <div
            aria-hidden="true"
            onClick={() => setCheckoutOpen(false)}
            className="motion-scrim fixed inset-0 bg-[#14191F]/45"
          />
          <div className="motion-sheet-up relative z-10 flex max-h-[90dvh] w-full flex-col rounded-t-2xl bg-white shadow-flat-card md:max-w-lg md:rounded-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E0D8] px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-[#14191F]">Complete booking</h2>
                <p className="text-xs text-[#4A525D]">
                  {checkIn} to {checkOut} · {stayQuote.nights} nights · {guests}{" "}
                  {guests === 1 ? "occupant" : "occupants"}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close booking dialog"
                onClick={() => setCheckoutOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-[#4A525D] hover:bg-[#F2EEE8]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleConfirmAndPay}
              noValidate
              className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 pb-[max(20px,env(safe-area-inset-bottom))]"
            >
              <div className="rounded-xl border border-[#D6D1C7] bg-[#F7F6F2] p-4 text-sm">
                <p className="font-semibold text-[#14191F]">{listing.title}</p>
                <p className="mt-1 flex justify-between text-xs text-[#4A525D]">
                  <span>Total due at payment ({cheques} cheque plan)</span>
                  <span className="tabular-nums font-mono font-bold text-[#14191F]">
                    {formatAed(stayQuote.totalDueNowAed)}
                  </span>
                </p>
              </div>

              <div>
                <label htmlFor="bk-name" className="block text-xs font-semibold text-[#14191F]">
                  Full Name
                </label>
                <input
                  id="bk-name"
                  name="name"
                  autoComplete="name"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Amina Tariq…"
                  className="mt-1 h-11 w-full rounded-lg border border-[#E5E0D8] bg-white px-3 text-base sm:text-sm text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
                />
                {formErrors.name && (
                  <p aria-live="polite" className="mt-1 text-xs font-medium text-[#C13515]">
                    {formErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="bk-email" className="block text-xs font-semibold text-[#14191F]">
                  Email Address
                </label>
                <input
                  id="bk-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="name@university.ac.ae…"
                  className="mt-1 h-11 w-full rounded-lg border border-[#E5E0D8] bg-white px-3 text-base sm:text-sm text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
                />
                {formErrors.email && (
                  <p aria-live="polite" className="mt-1 text-xs font-medium text-[#C13515]">
                    {formErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="bk-phone" className="block text-xs font-semibold text-[#111827]">
                  Dubai Phone
                </label>
                <input
                  id="bk-phone"
                  name="tel"
                  type="tel"
                  autoComplete="tel"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="+971 50 123 4567…"
                  className="mt-1 h-11 w-full rounded-lg border border-[#E5E0D8] bg-white px-3 text-base sm:text-sm text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
                />
                {formErrors.phone && (
                  <p aria-live="polite" className="mt-1 text-xs font-medium text-[#C13515]">
                    {formErrors.phone}
                  </p>
                )}
              </div>

              {paymentStatus === "failed" && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#E5B8AF] bg-[#FDF4F2] p-4 text-sm text-[#7A2011]"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-[#C13515]" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">
                        Booking failed: Payment gateway unavailable (503)
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[#7A2011]/90">
                        Online card and Apple Pay processing is disabled in this prototype. No
                        charge was made. Message the verified host directly to hold these dates.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link
                          href={`/messages?thread=${listing.landlord.threadId}`}
                          className="btn-tactile inline-flex h-9 items-center rounded-lg bg-[#14191F] px-3 text-xs font-semibold text-white"
                        >
                          Message {listing.landlord.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleSavedListing(listing.id)}
                          className="btn-tactile inline-flex h-9 items-center rounded-lg border border-[#C8C0B4] bg-white px-3 text-xs font-semibold text-[#14191F]"
                        >
                          {isSaved ? "Saved in shortlist" : "Save to shortlist"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={paymentStatus === "processing"}
                className="btn-tactile h-12 w-full rounded-lg bg-[#0F5C5C] px-4 text-sm font-semibold text-white hover:bg-[#0B4747] disabled:opacity-60"
              >
                {paymentStatus === "processing"
                  ? "Connecting to Dubai payment gateway…"
                  : `Confirm & pay ${formatAed(stayQuote.totalDueNowAed)}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
