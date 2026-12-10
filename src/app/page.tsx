"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Compass, MessageCircle, Search, Users } from "lucide-react";
import { LISTINGS } from "@/data/listings";
import { ROOMMATES } from "@/data/roommates";
import { ListingCard } from "@/components/listing-card";
import { useAppState } from "@/context/app-state";

export default function HomePage() {
  const router = useRouter();
  const { savedListingIds, toggleSavedListing } = useAppState();
  const [emirate, setEmirate] = useState("All");
  const [housingType, setHousingType] = useState("All");
  const [maxBudget, setMaxBudget] = useState("5000");

  const featured = LISTINGS.slice(0, 3);

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (emirate !== "All") params.set("emirate", emirate);
    if (housingType !== "All") params.set("type", housingType);
    if (maxBudget !== "All") params.set("max", maxBudget);
    router.push(`/explore${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <div>
      {/* Hero Section: First screen alone, left-aligned, zero pill above h1, 1 main CTA */}
      <section className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-16">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <h1 className="text-3xl font-bold tracking-tight text-[#14191F] sm:text-4xl lg:text-5xl text-balance leading-[1.12]">
              Verified UAE housing with real monthly costs.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-[#4A525D] md:text-lg">
              Find inspected studios and shared rooms across Dubai, Abu Dhabi, and Sharjah with
              DEWA, chiller, Ejari, and commute times shown before you book a viewing.
            </p>

            {/* 3-segment search bar + 1 primary button */}
            <form
              onSubmit={handleSearch}
              className="mt-8 grid grid-cols-1 gap-3 rounded-2xl border border-[#E5E0D8] bg-white p-3 shadow-flat-card sm:grid-cols-4 sm:items-end"
            >
              <div>
                <label
                  htmlFor="home-emirate"
                  className="block px-1 text-xs font-semibold text-[#4A525D]"
                >
                  Emirate
                </label>
                <select
                  id="home-emirate"
                  value={emirate}
                  onChange={(e) => setEmirate(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-base sm:text-sm font-medium text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
                >
                  <option value="All">All UAE</option>
                  <option value="Dubai">Dubai</option>
                  <option value="Abu Dhabi">Abu Dhabi</option>
                  <option value="Sharjah">Sharjah</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="home-type"
                  className="block px-1 text-xs font-semibold text-[#4A525D]"
                >
                  Room Type
                </label>
                <select
                  id="home-type"
                  value={housingType}
                  onChange={(e) => setHousingType(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-base sm:text-sm font-medium text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
                >
                  <option value="All">Any room</option>
                  <option value="Studio">Studio</option>
                  <option value="Private Room">Private Room</option>
                  <option value="Shared Room">Shared Room</option>
                  <option value="1BR Apartment">1BR Apartment</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="home-budget"
                  className="block px-1 text-xs font-semibold text-[#4A525D]"
                >
                  Max Budget
                </label>
                <select
                  id="home-budget"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-[#E5E0D8] bg-[#FAF8F5] px-3 text-base sm:text-sm font-medium text-[#14191F] focus-visible:outline-2 focus-visible:outline-[#0F5C5C]"
                >
                  <option value="2500">Up to AED 2,500</option>
                  <option value="3800">Up to AED 3,800</option>
                  <option value="5000">Up to AED 5,000</option>
                  <option value="All">Any budget</option>
                </select>
              </div>

              <button
                type="submit"
                className="btn-tactile inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F5C5C] px-5 text-sm font-semibold text-white hover:bg-[#0B4747] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Search homes</span>
              </button>
            </form>

            <p className="mt-4 flex items-center gap-2 text-sm text-[#4A525D]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F5C5C]" aria-hidden="true" />
              <span>
                10 inspected UAE homes · Upfront DEWA, chiller, deposit &amp; Ejari math on every
                listing
              </span>
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[16/10] lg:aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#E5E0D8] bg-[#EAE4DB]">
              <img
                src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80"
                alt="Bright furnished studio apartment in Dubai"
                width={900}
                height={1125}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Verified Listings */}
      <section className="border-t border-[#E5E0D8] bg-white py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#14191F]">
                Verified UAE homes
              </h2>
              <p className="mt-1 text-sm text-[#4A525D]">
                Every price reflects real monthly bills, chiller status, and walk time to transit.
              </p>
            </div>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F5C5C] hover:underline"
            >
              <span>Browse all 10 homes</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                isSaved={savedListingIds.includes(listing.id)}
                onToggleSave={toggleSavedListing}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Social Roommates + Real-Time DM + Everyday Living */}
      <section className="border-t border-[#E5E0D8] bg-[#FAF8F5] py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-[14px] border border-[#E5E0D8] bg-white p-6">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F2EEE8] text-[#0F5C5C]">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-xl font-bold text-[#14191F]">
                  Match with compatible roommates
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#4A525D]">
                  Compare sleep schedules, cleanliness habits, budget ranges, and shared interests
                  across {ROOMMATES.length} verified students and young professionals in Dubai, Abu
                  Dhabi, and Sharjah.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Link
                  href="/roommates"
                  className="btn-tactile inline-flex h-11 items-center gap-2 rounded-lg border border-[#14191F] bg-white px-4 text-sm font-semibold text-[#14191F] hover:bg-[#F2EEE8]"
                >
                  <span>Find roommates</span>
                </Link>
                <Link
                  href="/messages"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F5C5C] hover:underline"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Open real-time chat</span>
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[14px] border border-[#E5E0D8] bg-white p-6">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F2EEE8] text-[#C86D4B]">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-xl font-bold text-[#14191F]">
                  Everyday UAE living in one place
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#4A525D]">
                  Check Dubai Metro, Tram, and Abu Dhabi bus commutes with Nol student fares, under
                  AED 30 meals near campus, and verified student store discounts.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Link
                  href="/lifestyle?tab=transit"
                  className="btn-tactile inline-flex h-11 items-center gap-2 rounded-lg border border-[#14191F] bg-white px-4 text-sm font-semibold text-[#14191F] hover:bg-[#F2EEE8]"
                >
                  <span>Explore transit &amp; deals</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
