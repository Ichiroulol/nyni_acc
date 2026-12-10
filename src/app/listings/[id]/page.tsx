import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { dbRepo } from "@/db/repo";
import { MediaTourGallery } from "@/components/media-tour-gallery";
import { CostBreakdownCard } from "@/components/cost-breakdown-card";
import { UaeMapPanel } from "@/components/uae-map-panel";

export const dynamic = "force-dynamic";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const listing = await dbRepo.getListingById(id);
  if (!listing) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-28 md:px-8 md:py-8 md:pb-12">
      <Link
        href="/explore"
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#3F3F46] hover:text-[#18181B]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to all homes</span>
      </Link>

      <div className="mt-2 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#18181B] md:text-3xl">
            {listing.title}
          </h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-[#3F3F46]">
            <MapPin className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
            <span>{listing.addressSummary}</span>
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#DDD6C9] bg-white px-3 py-2 text-xs font-semibold text-[#18181B]">
          <ShieldCheck className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
          <span>Zero hidden fees audited</span>
        </span>
      </div>

      <div className="mt-6">
        <MediaTourGallery listing={listing} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          {/* Highlights */}
          <section className="rounded-2xl border border-[#DDD6C9] bg-white p-5">
            <h2 className="text-lg font-bold text-[#18181B]">Included &amp; Verified Highlights</h2>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {listing.highlights.map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-[#18181B]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D5D]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Clear Rental Conditions */}
          <section className="rounded-2xl border border-[#DDD6C9] bg-white p-5">
            <h2 className="text-lg font-bold text-[#18181B]">Rental Conditions</h2>
            <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-[#57534E]">Minimum stay</dt>
                <dd className="mt-1 font-semibold text-[#18181B]">
                  {listing.conditions.minStayMonths}{" "}
                  {listing.conditions.minStayMonths === 1 ? "month" : "months"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#57534E]">Notice period</dt>
                <dd className="mt-1 font-semibold text-[#18181B]">
                  {listing.conditions.noticePeriodDays} days
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#57534E]">Gender policy</dt>
                <dd className="mt-1 font-semibold text-[#18181B]">
                  {listing.conditions.genderPolicy}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#57534E]">Furnishing &amp; Parking</dt>
                <dd className="mt-1 font-semibold text-[#18181B]">
                  {listing.conditions.furnished ? "Furnished" : "Unfurnished"} ·{" "}
                  {listing.conditions.parkingIncluded ? "Parking included" : "No parking"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#57534E]">Visitor policy</dt>
                <dd className="mt-1 font-semibold text-[#18181B]">
                  {listing.conditions.guestsAllowed}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#57534E]">Curfew</dt>
                <dd className="mt-1 font-semibold text-[#18181B]">
                  {listing.conditions.curfew}
                </dd>
              </div>
            </dl>
          </section>

          {/* Location, Google Map & Public Transport */}
          <section className="space-y-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="text-lg font-semibold text-[#18181B]">Location &amp; Public Transport</h2>
              <span className="whitespace-nowrap text-xs font-medium text-[#57534E]">
                {listing.transit.walkMinutes} min to {listing.transit.nearestStation}
              </span>
            </div>
            <UaeMapPanel listings={[listing]} activeListingId={listing.id} singleListingMode />
          </section>
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <CostBreakdownCard listing={listing} />
          </div>
        </div>
      </div>
    </div>
  );
}
