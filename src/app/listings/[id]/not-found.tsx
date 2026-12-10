import Link from "next/link";

export default function ListingNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <div className="rounded-[14px] border border-[#E5E0D8] bg-white p-8">
        <h1 className="text-2xl font-bold text-[#14191F]">Listing not found</h1>
        <p className="mt-2 text-sm text-[#4A525D]">
          This UAE accommodation link may have expired or been removed. Browse all verified listings
          across Dubai, Abu Dhabi, and Sharjah instead.
        </p>
        <Link
          href="/explore"
          className="btn-tactile mt-5 inline-flex h-11 items-center rounded-lg bg-[#0F5C5C] px-5 text-sm font-semibold text-white hover:bg-[#0B4747]"
        >
          Browse verified homes
        </Link>
      </div>
    </div>
  );
}
