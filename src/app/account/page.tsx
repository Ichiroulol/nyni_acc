"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  LogOut,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { LISTINGS } from "@/data/listings";
import { useAppState } from "@/context/app-state";
import { formatAed } from "@/lib/domain";
import type { AuthUser, BookingRecord } from "@/lib/types";

type AuthMode = "login" | "register";
type AccountRole = "student" | "host";

const LISTING_TITLE_MAP: Record<string, string> = Object.fromEntries(
  LISTINGS.map((item) => [item.id, `${item.title} (${item.area})`])
);

function getBookingStatusLabel(status: BookingRecord["status"]): string {
  if (status === "inquiry_hold") return "Inquiry Saved";
  if (status === "payment_failed") return "Payment Gateway 503 · Saved";
  return "Cancelled";
}

function getBookingStatusStyle(status: BookingRecord["status"]): string {
  if (status === "cancelled") {
    return "border-[#E6E4DF] bg-[#F2F1EE] text-[#6B7280]";
  }
  if (status === "payment_failed") {
    return "border-[#B85635]/30 bg-[#B85635]/10 text-[#B85635]";
  }
  return "border-[#0B5D5D]/30 bg-[#0B5D5D]/10 text-[#0B5D5D]";
}

export default function AccountPage() {
  const router = useRouter();
  const { refreshAuth } = useAppState();
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<AuthMode>("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AccountRole>("student");
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setBookingsLoading(true);
    setBookingError(null);
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      if (!res.ok) {
        setBookings([]);
        return;
      }
      const data = await res.json();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.bookings)
          ? data.bookings
          : [];
      setBookings(list as BookingRecord[]);
    } catch {
      setBookingError("Unable to load booking inquiries right now.");
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  const loadSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        return;
      }
      const data = (await res.json()) as { user: AuthUser | null };
      setUser(data.user ?? null);
      if (data.user) {
        await loadBookings();
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [loadBookings]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const rawNext = new URLSearchParams(window.location.search).get("next");
      if (rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")) {
        setNextPath(rawNext);
      }
    }
    void loadSession();
  }, [loadSession]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);

    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { name: name.trim(), email: email.trim(), password, role }
          : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { user?: AuthUser; error?: string };
      if (!res.ok || !data.user) {
        setAuthError(data.error ?? "Authentication failed. Please try again.");
        return;
      }

      setUser(data.user);
      setPassword("");
      await Promise.all([loadBookings(), refreshAuth()]);
      if (nextPath) {
        router.push(nextPath);
      }
    } catch {
      setAuthError("Network error while contacting PropSearch auth.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    setSubmitting(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      setBookings([]);
      await refreshAuth();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelBooking(id: string) {
    setCancellingId(id);
    setBookingError(null);
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setBookingError(data.error ?? "Could not cancel booking inquiry.");
        return;
      }
      setBookings((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: "cancelled" } : item
        )
      );
    } catch {
      setBookingError("Network error while cancelling inquiry.");
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#111827]">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-col gap-2 border-b border-[#E6E4DF] pb-6">
          <div className="flex items-center gap-3">
            <img
              src="/brand/propsearch-logo.png"
              alt=""
              width={44}
              height={44}
              className="h-11 w-11 rounded-xl border border-[#E6E4DF] bg-white object-cover"
            />
            <p className="text-xs font-semibold text-[#0B5D5D]">
              PropSearch Dubai · Account
            </p>
          </div>
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-[#111827] sm:text-4xl">
            {user ? `Welcome, ${user.name}` : "Sign in to PropSearch"}
          </h1>
          <p className="text-sm text-[#6B7280]">
            Manage your Dubai student verification, saved properties, and booking inquiries.
          </p>
        </header>

        {loading ? (
          <div className="rounded-xl border border-[#E6E4DF] bg-[#FFFFFF] p-6">
            <p className="text-sm text-[#6B7280]">Checking session...</p>
          </div>
        ) : !user ? (
          <div className="mx-auto max-w-lg rounded-xl border border-[#E6E4DF] bg-[#FFFFFF] p-6 shadow-flat-card">
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="mb-6 grid grid-cols-2 gap-2 rounded-lg border border-[#E6E4DF] bg-[#F7F7F5] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                onClick={() => {
                  setMode("login");
                  setAuthError(null);
                }}
                className={`h-11 rounded-md text-sm font-semibold transition-colors ${
                  mode === "login"
                    ? "bg-[#FFFFFF] text-[#111827] shadow-sm"
                    : "text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                onClick={() => {
                  setMode("register");
                  setAuthError(null);
                }}
                className={`h-11 rounded-md text-sm font-semibold transition-colors ${
                  mode === "register"
                    ? "bg-[#FFFFFF] text-[#111827] shadow-sm"
                    : "text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                Create Account
              </button>
            </div>

            {authError ? (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-[#B85635]/40 bg-[#B85635]/10 p-3 text-sm font-medium text-[#B85635]"
              >
                {authError}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {mode === "register" ? (
                <>
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="account-name"
                      className="text-sm font-medium text-[#111827]"
                    >
                      Full Name
                    </label>
                    <input
                      id="account-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Amina Al Mansoori"
                      className="h-11 rounded-lg border border-[#D1CEC7] bg-[#FFFFFF] px-3 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#0B5D5D] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium text-[#111827]">
                      Account Role
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRole("student")}
                        className={`flex h-11 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors ${
                          role === "student"
                            ? "border-[#0B5D5D] bg-[#0B5D5D]/10 text-[#0B5D5D]"
                            : "border-[#D1CEC7] bg-[#FFFFFF] text-[#4B5563] hover:bg-[#F7F7F5]"
                        }`}
                      >
                        <UserCheck className="h-4 w-4" />
                        Student
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole("host")}
                        className={`flex h-11 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors ${
                          role === "host"
                            ? "border-[#0B5D5D] bg-[#0B5D5D]/10 text-[#0B5D5D]"
                            : "border-[#D1CEC7] bg-[#FFFFFF] text-[#4B5563] hover:bg-[#F7F7F5]"
                        }`}
                      >
                        <Building2 className="h-4 w-4" />
                        Host
                      </button>
                    </div>
                  </div>
                </>
              ) : null}

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="account-email"
                  className="text-sm font-medium text-[#111827]"
                >
                  Email Address
                </label>
                <input
                  id="account-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@hw.ac.ae"
                  className="h-11 rounded-lg border border-[#D1CEC7] bg-[#FFFFFF] px-3 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#0B5D5D] focus:outline-none"
                />
                {mode === "register" ? (
                  <p className="text-xs text-[#6B7280]">
                    UAE university emails ending in <span className="font-mono">.ac.ae</span> or{" "}
                    <span className="font-mono">.edu</span> receive automatic Verified Student status.
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="account-password"
                  className="text-sm font-medium text-[#111827]"
                >
                  Password
                </label>
                <input
                  id="account-password"
                  type="password"
                  required
                  minLength={mode === "register" ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="h-11 rounded-lg border border-[#D1CEC7] bg-[#FFFFFF] px-3 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#0B5D5D] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex h-12 w-full items-center justify-center rounded-lg bg-[#0B5D5D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#084949] disabled:opacity-60"
              >
                {submitting
                  ? "Please wait..."
                  : mode === "register"
                    ? "Create Account"
                    : "Sign In"}
              </button>
            </form>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <section className="flex flex-col gap-4 rounded-xl border border-[#E6E4DF] bg-[#FFFFFF] p-6 shadow-flat-card lg:col-span-1">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#111827]">
                    {user.name}
                  </h2>
                  <p className="text-sm text-[#6B7280]">{user.email}</p>
                </div>
                <span className="rounded-md border border-[#E6E4DF] bg-[#F7F7F5] px-2 py-1 text-xs font-semibold uppercase tracking-wide text-[#4B5563]">
                  {user.role}
                </span>
              </div>

              {user.isVerifiedStudent ? (
                <div className="flex items-center gap-2 rounded-lg border border-[#0B5D5D]/30 bg-[#0B5D5D]/10 px-3 py-2 text-xs font-semibold text-[#0B5D5D]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Verified Student (.ac.ae / .edu)</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-[#E6E4DF] bg-[#F7F7F5] px-3 py-2 text-xs text-[#6B7280]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Standard PropSearch Account</span>
                </div>
              )}

              <div className="mt-2 flex flex-col gap-2 border-t border-[#E6E4DF] pt-4">
                <Link
                  href="/explore"
                  className="flex h-11 items-center justify-between rounded-lg border border-[#E6E4DF] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F7F7F5]"
                >
                  <span>Explore Dubai Listings</span>
                  <ArrowRight className="h-4 w-4 text-[#0B5D5D]" />
                </Link>
                <Link
                  href="/host"
                  className="flex h-11 items-center justify-between rounded-lg border border-[#E6E4DF] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F7F7F5]"
                >
                  <span>Host Dashboard</span>
                  <ArrowRight className="h-4 w-4 text-[#0B5D5D]" />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={submitting}
                  className="mt-2 flex h-11 items-center justify-center gap-2 rounded-lg border border-[#E6E4DF] bg-[#F2F1EE] px-4 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#E6E4DF]/60 disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </section>

            <section className="flex flex-col gap-4 rounded-xl border border-[#E6E4DF] bg-[#FFFFFF] p-6 shadow-flat-card lg:col-span-2">
              <div className="flex items-center justify-between gap-4 border-b border-[#E6E4DF] pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#111827]">
                    My Booking Inquiries
                  </h2>
                  <p className="text-sm text-[#6B7280]">
                    Inquiries saved against your Dubai PropSearch account.
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#6B7280]">
                  {bookings.length} total
                </span>
              </div>

              {bookingError ? (
                <div
                  role="alert"
                  className="rounded-lg border border-[#B85635]/40 bg-[#B85635]/10 p-3 text-sm text-[#B85635]"
                >
                  {bookingError}
                </div>
              ) : null}

              {bookingsLoading ? (
                <p className="py-6 text-sm text-[#6B7280]">
                  Loading your booking inquiries...
                </p>
              ) : bookings.length === 0 ? (
                <div className="flex flex-col items-start gap-3 rounded-lg border border-[#E6E4DF] bg-[#F7F7F5] p-6">
                  <p className="text-sm font-medium text-[#111827]">
                    No booking inquiries yet.
                  </p>
                  <p className="text-sm text-[#6B7280]">
                    Browse verified Dubai studios and rooms to submit a booking inquiry.
                  </p>
                  <Link
                    href="/explore"
                    className="flex h-11 items-center gap-2 rounded-lg bg-[#0B5D5D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#084949]"
                  >
                    <span>Browse Listings</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {bookings.map((booking) => {
                    const title =
                      LISTING_TITLE_MAP[booking.listingId] ?? booking.listingId;
                    const isCancelled = booking.status === "cancelled";

                    return (
                      <div
                        key={booking.id}
                        className="flex flex-col gap-3 rounded-lg border border-[#E6E4DF] bg-[#F7F7F5] p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/listings/${booking.listingId}`}
                              className="text-sm font-semibold text-[#111827] hover:text-[#0B5D5D]"
                            >
                              {title}
                            </Link>
                            <span
                              className={`rounded-md border px-2 py-1 text-xs font-semibold ${getBookingStatusStyle(
                                booking.status
                              )}`}
                            >
                              {getBookingStatusLabel(booking.status)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B7280]">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {booking.checkIn} to {booking.checkOut}
                            </span>
                            <span className="tabular-nums">
                              {booking.guests} guest{booking.guests > 1 ? "s" : ""}
                            </span>
                            <span className="tabular-nums">
                              {booking.cheques} cheque{booking.cheques > 1 ? "s" : ""}
                            </span>
                            <span className="font-semibold text-[#111827] tabular-nums">
                              {formatAed(booking.totalDueAed)}
                            </span>
                          </div>
                        </div>

                        {!isCancelled ? (
                          <button
                            type="button"
                            onClick={() => handleCancelBooking(booking.id)}
                            disabled={cancellingId === booking.id}
                            className="h-11 shrink-0 rounded-lg border border-[#E6E4DF] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#B85635] transition-colors hover:bg-[#B85635]/10 disabled:opacity-60"
                          >
                            {cancellingId === booking.id
                              ? "Cancelling..."
                              : "Cancel"}
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
