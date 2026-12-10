import Link from "next/link";

export default function ListingNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <div className="rounded-[14px] border border-[#D6D1C7] bg-white p-8">
        <h1 className="text-2xl font-bold text-[#111827]">Listing not found</h1>
        <p className="mt-2 text-sm text-[#374151]">
          This Dubai accommodation link may have expired or been removed. Browse all verified listings
          across Dubai instead.
        </p>
        <Link
          href="/explore"
          className="btn-tactile mt-5 inline-flex h-11 items-center rounded-lg bg-[#0B5D5D] px-5 text-sm font-semibold text-white hover:bg-[#084949]"
        >
          Browse verified homes
        </Link>
      </div>
    </div>
  );
}
