"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { ROOMMATES } from "@/data/roommates";
import { calculateCompatibility, formatAed } from "@/lib/domain";
import { useAppState } from "@/context/app-state";
import { LifestyleProfileModal, RoommateCard } from "@/components/roommate-card";

export default function RoommatesPage() {
  const { userProfile, setUserProfile } = useAppState();
  const [emirateFilter, setEmirateFilter] = useState<string>("All");
  const [sleepFilter, setSleepFilter] = useState<string>("All");
  const [modalOpen, setModalOpen] = useState(false);

  const scoredRoommates = useMemo(() => {
    return ROOMMATES.filter((rm) => {
      if (emirateFilter !== "All" && rm.preferredEmirate !== emirateFilter) return false;
      if (sleepFilter !== "All" && rm.sleepSchedule !== sleepFilter) return false;
      return true;
    })
      .map((profile) => ({
        profile,
        compatibility: calculateCompatibility(userProfile, profile),
      }))
      .sort((a, b) => b.compatibility.score - a.compatibility.score);
  }, [userProfile, emirateFilter, sleepFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-4 rounded-[14px] border border-[#E5E0D8] bg-white p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14191F] md:text-3xl">
            Compatible Roommates
          </h1>
          <p className="mt-1 text-sm text-[#4A525D]">
            Matching for{" "}
            <strong className="font-semibold text-[#14191F]">
              {userProfile.preferredEmirate}
            </strong>{" "}
            · {userProfile.sleepSchedule} · {userProfile.noiseLevel} · Up to{" "}
            <span className="tabular-nums font-mono font-semibold text-[#14191F]">
              {formatAed(userProfile.budgetMaxAed)}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="btn-tactile inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0F5C5C] px-4 text-sm font-semibold text-white hover:bg-[#0B4747]"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Edit my match profile</span>
        </button>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter roommates by emirate"
          value={emirateFilter}
          onChange={(e) => setEmirateFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#E5E0D8] bg-white px-3 text-sm font-medium text-[#14191F]"
        >
          <option value="All">All Emirates</option>
          <option value="Dubai">Dubai</option>
          <option value="Abu Dhabi">Abu Dhabi</option>
          <option value="Sharjah">Sharjah</option>
        </select>

        <select
          aria-label="Filter roommates by sleep schedule"
          value={sleepFilter}
          onChange={(e) => setSleepFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#E5E0D8] bg-white px-3 text-sm font-medium text-[#14191F]"
        >
          <option value="All">Any sleep schedule</option>
          <option value="Early Bird">Early Bird</option>
          <option value="Balanced">Balanced</option>
          <option value="Night Owl">Night Owl</option>
        </select>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {scoredRoommates.map(({ profile, compatibility }) => (
          <RoommateCard
            key={profile.id}
            profile={profile}
            score={compatibility.score}
            reasons={compatibility.reasons}
          />
        ))}
      </div>

      <LifestyleProfileModal
        profile={userProfile}
        isOpen={modalOpen}
        onSave={setUserProfile}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
