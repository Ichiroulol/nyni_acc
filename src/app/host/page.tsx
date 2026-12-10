"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, CheckCircle2, ShieldCheck, Train } from "lucide-react";
import { calculateTrueCost, formatAed } from "@/lib/domain";
import {
  DUBAI_AREAS,
  type ChequePlan,
  type HousingType,
  type Listing,
  type TransitLine,
} from "@/lib/types";

const HOUSING_TYPES: HousingType[] = [
  "Studio",
  "Private Room",
  "Shared Room",
  "1BR Apartment",
];

const GENDER_POLICIES = ["Any", "Female Only", "Male Only"] as const;
const TRANSIT_LINES: TransitLine[] = ["Red", "Green", "Tram", "Bus"];

export default function HostPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [area, setArea] = useState<string>(DUBAI_AREAS[0]);
  const [neighborhood, setNeighborhood] = useState("");
  const [housingType, setHousingType] = useState<HousingType>("Studio");
  const [monthlyRentAed, setMonthlyRentAed] = useState("4500");

  const [billsIncluded, setBillsIncluded] = useState(false);
  const [chillerFree, setChillerFree] = useState(true);
  const [dewaAed, setDewaAed] = useState("380");
  const [chillerAed, setChillerAed] = useState("0");
  const [wifiAed, setWifiAed] = useState("220");
  const [depositAed, setDepositAed] = useState("2500");
  const [agencyFeePercent, setAgencyFeePercent] = useState("5");
  const [ejariFeeAed, setEjariFeeAed] = useState("220");

  const [nearestStation, setNearestStation] = useState("DMCC Metro Station");
  const [transitLine, setTransitLine] = useState<TransitLine>("Red");
  const [walkMinutes, setWalkMinutes] = useState("5");
  const [genderPolicy, setGenderPolicy] =
    useState<(typeof GENDER_POLICIES)[number]>("Any");

  const [previewCheque, setPreviewCheque] = useState<ChequePlan>(4);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const parsedNumbers = useMemo(() => {
    const toNum = (v: string, fallback = 0) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : fallback;
    };
    return {
      monthlyRentAed: Math.max(0, toNum(monthlyRentAed, 0)),
      dewaAed: billsIncluded ? 0 : Math.max(0, toNum(dewaAed, 0)),
      chillerAed:
        billsIncluded || chillerFree ? 0 : Math.max(0, toNum(chillerAed, 0)),
      wifiAed: billsIncluded ? 0 : Math.max(0, toNum(wifiAed, 0)),
      depositAed: Math.max(0, toNum(depositAed, 0)),
      agencyFeePercent: Math.max(0, toNum(agencyFeePercent, 0)),
      ejariFeeAed: Math.max(0, toNum(ejariFeeAed, 0)),
      walkMinutes: Math.max(0, toNum(walkMinutes, 0)),
    };
  }, [
    monthlyRentAed,
    billsIncluded,
    chillerFree,
    dewaAed,
    chillerAed,
    wifiAed,
    depositAed,
    agencyFeePercent,
    ejariFeeAed,
    walkMinutes,
  ]);

  const previewListing: Listing = useMemo(
    () => ({
      id: "preview",
      title: title.trim() || "Untitled Dubai Listing",
      area,
      neighborhood: neighborhood.trim() || area,
      addressSummary: `${neighborhood.trim() || area}, ${area}, Dubai`,
      coordinates: { x: 50, y: 50, lat: 25.1865, lng: 55.2644 },
      housingType,
      monthlyRentAed: parsedNumbers.monthlyRentAed,
      maxGuests: housingType === "1BR Apartment" ? 3 : housingType === "Studio" ? 2 : 1,
      bookedDateRanges: [],
      costs: {
        dewaAed: parsedNumbers.dewaAed,
        chillerAed: parsedNumbers.chillerAed,
        wifiAed: parsedNumbers.wifiAed,
        billsIncluded,
        chillerFree,
        depositAed: parsedNumbers.depositAed,
        agencyFeePercent: parsedNumbers.agencyFeePercent,
        ejariFeeAed: parsedNumbers.ejariFeeAed,
      },
      conditions: {
        minStayMonths: 3,
        noticePeriodDays: 30,
        acceptedCheques: [1, 4, 12],
        furnished: true,
        genderPolicy,
        guestsAllowed: "Overnight guests permitted with building registration",
        curfew: "None",
        parkingIncluded: false,
      },
      verified: {
        status: true,
        inspectedAt: "2026-12-10",
        inspectorName: "PropSearch Dubai Desk",
        hasVideoTour: false,
        zeroHiddenFees: true,
      },
      media: { photos: [], videoChapters: [] },
      transit: {
        nearestStation: nearestStation.trim() || "Dubai Metro",
        line: transitLine,
        walkMinutes: parsedNumbers.walkMinutes,
        hubCommutes: [],
      },
      highlights: [],
      availableFrom: "2026-12-10",
      landlord: {
        threadId: "preview",
        name: "Dubai Verified Host",
        role: `Verified Landlord · ${area}`,
        avatarInitials: "DH",
      },
    }),
    [
      title,
      area,
      neighborhood,
      housingType,
      parsedNumbers,
      billsIncluded,
      chillerFree,
      genderPolicy,
      nearestStation,
      transitLine,
    ]
  );

  const trueCost = useMemo(
    () => calculateTrueCost(previewListing, previewCheque),
    [previewListing, previewCheque]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!title.trim()) {
      setErrorMessage("Please enter a listing title.");
      return;
    }
    if (!neighborhood.trim()) {
      setErrorMessage("Please enter a Dubai neighborhood or cluster.");
      return;
    }
    if (parsedNumbers.monthlyRentAed <= 0) {
      setErrorMessage("Monthly rent must be greater than AED 0.");
      return;
    }
    if (!nearestStation.trim()) {
      setErrorMessage("Please enter the nearest Metro, Tram, or Bus station.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          area,
          neighborhood: neighborhood.trim(),
          housingType,
          monthlyRentAed: parsedNumbers.monthlyRentAed,
          billsIncluded,
          chillerFree,
          dewaAed: parsedNumbers.dewaAed,
          chillerAed: parsedNumbers.chillerAed,
          wifiAed: parsedNumbers.wifiAed,
          depositAed: parsedNumbers.depositAed,
          agencyFeePercent: parsedNumbers.agencyFeePercent,
          ejariFeeAed: parsedNumbers.ejariFeeAed,
          nearestStation: nearestStation.trim(),
          transitLine,
          walkMinutes: parsedNumbers.walkMinutes,
          genderPolicy,
        }),
      });

      const data = (await res.json()) as {
        listing?: Listing;
        error?: string;
      };

      if (!res.ok || !data.listing) {
        setErrorMessage(data.error ?? "Unable to publish listing.");
        setSubmitting(false);
        return;
      }

      router.push(`/listings/${data.listing.id}`);
    } catch {
      setErrorMessage("Network error while publishing listing. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3EFE7] text-[#18181B]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 border-b border-[#DDD6C9] pb-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#DDD6C9] bg-white px-3 py-1 text-xs font-semibold text-[#0B5D5D]">
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span>Dubai Host Portal · Verified AED Breakdown</span>
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
            Publish a Dubai home with zero hidden fees
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#3F3F46]">
            List student-friendly studios, rooms, or 1BR apartments across Dubai.
            PropSearch automatically computes True Monthly AED including DEWA,
            chiller, Wi-Fi, Ejari, and cheque plan adjustments.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 rounded-2xl border border-[#DDD6C9] bg-white p-6 lg:col-span-7"
          >
            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-[#E5B8AF] bg-[#FDF4F2] p-4 text-sm font-medium text-[#7A2011]"
              >
                {errorMessage}
              </div>
            )}

            <section className="space-y-4">
              <h2 className="text-base font-bold text-[#18181B]">
                1. Property details
              </h2>

              <div>
                <label
                  htmlFor="host-title"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Listing Title
                </label>
                <input
                  id="host-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Sunlit Studio in JLT Cluster O"
                  className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 text-sm text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="host-area"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Dubai Area
                  </label>
                  <select
                    id="host-area"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 text-sm text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
                  >
                    {DUBAI_AREAS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="host-neighborhood"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Neighborhood / Tower / Cluster
                  </label>
                  <input
                    id="host-neighborhood"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="e.g. Cluster O, Jumeirah Lake Towers"
                    className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 text-sm text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="host-type"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Housing Type
                  </label>
                  <select
                    id="host-type"
                    value={housingType}
                    onChange={(e) =>
                      setHousingType(e.target.value as HousingType)
                    }
                    className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 text-sm text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
                  >
                    {HOUSING_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="host-gender"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Gender Policy
                  </label>
                  <select
                    id="host-gender"
                    value={genderPolicy}
                    onChange={(e) =>
                      setGenderPolicy(
                        e.target.value as (typeof GENDER_POLICIES)[number]
                      )
                    }
                    className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 text-sm text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
                  >
                    {GENDER_POLICIES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <section className="space-y-4 border-t border-[#DDD6C9] pt-6">
              <h2 className="text-base font-bold text-[#18181B]">
                2. Rent, utilities &amp; Dubai move-in fees
              </h2>

              <div>
                <label
                  htmlFor="host-rent"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Base Monthly Rent (AED)
                </label>
                <input
                  id="host-rent"
                  type="number"
                  min={1}
                  value={monthlyRentAed}
                  onChange={(e) => setMonthlyRentAed(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 font-mono text-sm text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#0B5D5D]"
                />
              </div>

              <div className="flex flex-wrap gap-4 rounded-xl border border-[#DDD6C9] bg-[#F3EFE7] p-4">
                <label className="flex cursor-pointer items-center gap-2 text-xs sm:text-sm font-medium text-[#18181B] whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={billsIncluded}
                    onChange={(e) => setBillsIncluded(e.target.checked)}
                    className="h-4 w-4 shrink-0 accent-[#0B5D5D]"
                  />
                  <span>All bills included (DEWA, chiller &amp; Wi-Fi)</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-xs sm:text-sm font-medium text-[#18181B] whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={chillerFree}
                    onChange={(e) => setChillerFree(e.target.checked)}
                    className="h-4 w-4 shrink-0 accent-[#0B5D5D]"
                  />
                  <span>Chiller-free AC</span>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="host-dewa"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    DEWA (AED/mo)
                  </label>
                  <input
                    id="host-dewa"
                    type="number"
                    min={0}
                    disabled={billsIncluded}
                    value={billsIncluded ? "0" : dewaAed}
                    onChange={(e) => setDewaAed(e.target.value)}
                    className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 font-mono text-sm text-[#18181B] disabled:bg-[#F3EFE7] disabled:text-[#57534E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="host-chiller"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Chiller (AED/mo)
                  </label>
                  <input
                    id="host-chiller"
                    type="number"
                    min={0}
                    disabled={billsIncluded || chillerFree}
                    value={billsIncluded || chillerFree ? "0" : chillerAed}
                    onChange={(e) => setChillerAed(e.target.value)}
                    className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 font-mono text-sm text-[#18181B] disabled:bg-[#F3EFE7] disabled:text-[#57534E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="host-wifi"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Wi-Fi (AED/mo)
                  </label>
                  <input
                    id="host-wifi"
                    type="number"
                    min={0}
                    disabled={billsIncluded}
                    value={billsIncluded ? "0" : wifiAed}
                    onChange={(e) => setWifiAed(e.target.value)}
                    className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 font-mono text-sm text-[#18181B] disabled:bg-[#F3EFE7] disabled:text-[#57534E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="host-deposit"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Deposit (AED)
                  </label>
                  <input
                    id="host-deposit"
                    type="number"
                    min={0}
                    value={depositAed}
                    onChange={(e) => setDepositAed(e.target.value)}
                    className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 font-mono text-sm text-[#18181B]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="host-agency"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Agency Fee (%)
                  </label>
                  <input
                    id="host-agency"
                    type="number"
                    min={0}
                    step="0.5"
                    value={agencyFeePercent}
                    onChange={(e) => setAgencyFeePercent(e.target.value)}
                    className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 font-mono text-sm text-[#18181B]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="host-ejari"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Ejari Fee (AED)
                  </label>
                  <input
                    id="host-ejari"
                    type="number"
                    min={0}
                    value={ejariFeeAed}
                    onChange={(e) => setEjariFeeAed(e.target.value)}
                    className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 font-mono text-sm text-[#18181B]"
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4 border-t border-[#DDD6C9] pt-6">
              <h2 className="text-base font-bold text-[#18181B]">
                3. Dubai transit access
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="host-station"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Nearest Metro / Tram / Bus Station
                  </label>
                  <input
                    id="host-station"
                    value={nearestStation}
                    onChange={(e) => setNearestStation(e.target.value)}
                    placeholder="e.g. DMCC Metro Station"
                    className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 text-sm text-[#18181B]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="host-walk"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Walk Minutes
                  </label>
                  <input
                    id="host-walk"
                    type="number"
                    min={0}
                    value={walkMinutes}
                    onChange={(e) => setWalkMinutes(e.target.value)}
                    className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 font-mono text-sm text-[#18181B]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="host-line"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Transit Line
                </label>
                <select
                  id="host-line"
                  value={transitLine}
                  onChange={(e) =>
                    setTransitLine(e.target.value as TransitLine)
                  }
                  className="mt-1 h-11 w-full rounded-lg border border-[#C9C0B0] bg-white px-3 text-sm text-[#18181B]"
                >
                  {TRANSIT_LINES.map((line) => (
                    <option key={line} value={line}>
                      {line}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            <div className="border-t border-[#DDD6C9] pt-6">
              <button
                type="submit"
                disabled={submitting}
                className="h-12 w-full rounded-lg bg-[#0B5D5D] px-5 text-sm font-semibold text-white transition hover:bg-[#084747] disabled:opacity-60"
              >
                {submitting
                  ? "Publishing Dubai listing…"
                  : "Publish Dubai listing"}
              </button>
            </div>
          </form>

          {/* Live True Monthly AED Preview */}
          <aside className="lg:col-span-5">
            <div className="sticky top-6 space-y-4 rounded-2xl border border-[#DDD6C9] bg-white p-6">
              <div className="flex items-start justify-between gap-4 border-b border-[#DDD6C9] pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#0B5D5D]">
                    Live True Monthly Preview
                  </p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#18181B]">
                    {formatAed(trueCost.trueMonthlyAed)}
                    <span className="font-sans text-sm font-normal text-[#3F3F46]">
                      {" "}
                      /mo
                    </span>
                  </p>
                </div>
                <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full bg-[#E2F1F0] px-3 py-1 text-xs font-semibold text-[#0B5D5D]">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Dubai AED</span>
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#3F3F46]">
                  Preview cheque plan
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {([1, 4, 12] as ChequePlan[]).map((plan) => (
                    <button
                      key={plan}
                      type="button"
                      onClick={() => setPreviewCheque(plan)}
                      className={`h-10 rounded-lg border text-xs font-semibold ${
                        previewCheque === plan
                          ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                          : "border-[#C9C0B0] bg-[#F3EFE7] text-[#18181B]"
                      }`}
                    >
                      {plan} {plan === 1 ? "cheque" : "cheques"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#DDD6C9] bg-[#F3EFE7] p-4">
                <p className="text-sm font-bold text-[#18181B]">
                  {previewListing.title}
                </p>
                <p className="mt-1 text-xs text-[#3F3F46]">
                  {previewListing.housingType} · {previewListing.neighborhood},{" "}
                  {previewListing.area} · {genderPolicy}
                </p>
                <p className="mt-2 flex items-center gap-2 text-xs font-medium text-[#0B5D5D]">
                  <Train className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {parsedNumbers.walkMinutes} min walk to{" "}
                    {previewListing.transit.nearestStation} ({transitLine})
                  </span>
                </p>
              </div>

              <dl className="space-y-2 border-t border-[#DDD6C9] pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[#3F3F46]">Base monthly rent</dt>
                  <dd className="font-mono font-medium tabular-nums">
                    {formatAed(trueCost.baseMonthlyAed)}
                  </dd>
                </div>
                {trueCost.chequeDiscountAed > 0 && (
                  <div className="flex justify-between text-[#0B5D5D]">
                    <dt>1-cheque discount (4%)</dt>
                    <dd className="font-mono font-medium tabular-nums">
                      -{formatAed(trueCost.chequeDiscountAed)}
                    </dd>
                  </div>
                )}
                {trueCost.chequePremiumAed > 0 && (
                  <div className="flex justify-between text-[#3F3F46]">
                    <dt>12-cheque flexibility (2%)</dt>
                    <dd className="font-mono font-medium tabular-nums">
                      +{formatAed(trueCost.chequePremiumAed)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-[#3F3F46]">Monthly utilities</dt>
                  <dd className="font-mono font-medium tabular-nums">
                    {billsIncluded
                      ? "Included"
                      : formatAed(trueCost.utilitiesMonthlyAed)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#DDD6C9] pt-2">
                  <dt className="text-[#3F3F46]">Refundable deposit</dt>
                  <dd className="font-mono tabular-nums">
                    {formatAed(trueCost.depositAed)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#3F3F46]">Agency &amp; Ejari fees</dt>
                  <dd className="font-mono tabular-nums">
                    {formatAed(trueCost.agencyFeeAed + trueCost.ejariFeeAed)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#DDD6C9] pt-2 font-bold text-[#18181B]">
                  <dt>Upfront move-in total</dt>
                  <dd className="font-mono tabular-nums">
                    {formatAed(trueCost.upfrontMoveInAed)}
                  </dd>
                </div>
              </dl>

              <p className="flex items-center gap-2 text-xs text-[#3F3F46]">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-[#0B5D5D]"
                  aria-hidden="true"
                />
                <span>
                  Students see this exact breakdown before sending an inquiry.
                </span>
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
