"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Compass, MessageCircle, Search, Users } from "lucide-react";
import { LISTINGS } from "@/data/listings";
import { ROOMMATES } from "@/data/roommates";
import { ListingCard } from "@/components/listing-card";
import { HeroPropScatter } from "@/components/hero-prop-scatter";
import { useAppState } from "@/context/app-state";
import { DUBAI_AREAS } from "@/lib/types";

export default function HomePage() {
  const router = useRouter();
  const { savedListingIds, toggleSavedListing } = useAppState();
  const [area, setArea] = useState("All");
  const [housingType, setHousingType] = useState("All");
  const [maxBudget, setMaxBudget] = useState("5000");

  const featured = LISTINGS.slice(0, 3);

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (area !== "All") params.set("area", area);
    if (housingType !== "All") params.set("type", housingType);
    if (maxBudget !== "All") params.set("max", maxBudget);
    router.push(`/explore${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <div className="bg-[#F3EFE7]">
      {/* Hero Section: Warm limestone canvas framing crisp white search & 3D Burj Khalifa prop */}
      <section className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-12">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <h1 className="text-4xl font-semibold tracking-[-0.03em] text-[#111827] sm:text-5xl lg:text-[52px] text-balance leading-[1.08]">
              Verified Dubai housing with real monthly costs
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-[#4B5563] md:text-lg">
              Find inspected studios and shared rooms across Dubai with DEWA, chiller, Ejari, and
              commute times shown before you book a viewing.
            </p>

            {/* Airbnb/Stripe-inspired Pill-Segmented Search Bar + 1 primary CTA */}
            <form
              onSubmit={handleSearch}
              className="mt-8 grid grid-cols-1 gap-2 rounded-2xl border border-[#C9C0B0] bg-white p-2 shadow-search-pill sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center sm:gap-0 sm:rounded-full sm:divide-x sm:divide-[#DDD6C9]"
            >
              <div className="px-3 py-1">
                <label
                  htmlFor="home-area"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Dubai area
                </label>
                <select
                  id="home-area"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="mt-1 h-8 w-full bg-transparent text-base sm:text-sm font-medium text-[#3F3F46] focus-visible:outline-none"
                >
                  <option value="All">All Dubai Areas</option>
                  {DUBAI_AREAS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="px-3 py-1">
                <label
                  htmlFor="home-type"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Room type
                </label>
                <select
                  id="home-type"
                  value={housingType}
                  onChange={(e) => setHousingType(e.target.value)}
                  className="mt-1 h-8 w-full bg-transparent text-base sm:text-sm font-medium text-[#3F3F46] focus-visible:outline-none"
                >
                  <option value="All">Any room</option>
                  <option value="Studio">Studio</option>
                  <option value="Private Room">Private Room</option>
                  <option value="Shared Room">Shared Room</option>
                  <option value="1BR Apartment">1BR Apartment</option>
                </select>
              </div>

              <div className="px-3 py-1">
                <label
                  htmlFor="home-budget"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Max budget
                </label>
                <select
                  id="home-budget"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                  className="mt-1 h-8 w-full bg-transparent text-base sm:text-sm font-medium text-[#3F3F46] focus-visible:outline-none"
                >
                  <option value="2500">Up to AED 2,500</option>
                  <option value="3800">Up to AED 3,800</option>
                  <option value="5000">Up to AED 5,000</option>
                  <option value="All">Any budget</option>
                </select>
              </div>

              <div className="sm:pl-2">
                <button
                  type="submit"
                  className="btn-tactile clay-teal inline-flex h-12 w-full sm:w-auto shrink-0 whitespace-nowrap items-center justify-center gap-2 rounded-xl sm:rounded-full bg-[#0B5D5D] px-5 text-sm font-semibold text-white hover:bg-[#084949] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5D5D]"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>Search homes</span>
                </button>
              </div>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#4B5563]">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D5D]" aria-hidden="true" />
                <span>10 inspected Dubai homes</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D5D]" aria-hidden="true" />
                <span>Upfront DEWA, chiller &amp; Ejari math</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D5D]" aria-hidden="true" />
                <span>Exact Metro, Tram &amp; Bus walk times</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 lg:relative">
            <div className="relative aspect-[16/10] w-full lg:aspect-auto lg:absolute lg:inset-0">
              <HeroPropScatter />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Verified Listings */}
      <section className="border-t border-[#DDD6C9] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#18181B]">
                Verified Dubai homes
              </h2>
              <p className="mt-1 text-sm text-[#3F3F46]">
                Every price reflects real monthly bills, chiller status, and walk time to transit.
              </p>
            </div>
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B5D5D] hover:underline"
            >
              <span>Browse all 10 homes</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
      <section className="border-t border-[#DDD6C9] bg-[#F3EFE7] py-16">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="clay-card flex flex-col justify-between rounded-3xl border border-[#DDD6C9] bg-white p-8">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DDD6C9] bg-[#E2F1F0] text-[#0B5D5D]">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-[#18181B]">
                  Match with compatible roommates
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#3F3F46]">
                  Compare sleep schedules, cleanliness habits, budget ranges, and shared interests
                  across {ROOMMATES.length} verified students and young professionals in Dubai.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Link
                  href="/roommates"
                  className="btn-tactile inline-flex h-11 items-center gap-2 rounded-full border border-[#18181B] bg-white px-5 text-sm font-semibold text-[#18181B] hover:bg-[#EFECE4]"
                >
                  <span>Find roommates</span>
                </Link>
                <Link
                  href="/messages"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B5D5D] hover:underline"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Open real-time chat</span>
                </Link>
              </div>
            </div>

            <div className="clay-card flex flex-col justify-between rounded-3xl border border-[#DDD6C9] bg-white p-8">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DDD6C9] bg-[#FBF0ED] text-[#C24D32]">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-[#18181B]">
                  Everyday Dubai living in one place
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#3F3F46]">
                  Check Dubai Metro, Tram, and RTA bus commutes with Nol student fares, under AED 30
                  meals near campus, and verified student store discounts.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Link
                  href="/lifestyle?tab=transit"
                  className="btn-tactile inline-flex h-11 items-center gap-2 rounded-full border border-[#18181B] bg-white px-5 text-sm font-semibold text-[#18181B] hover:bg-[#EFECE4]"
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
