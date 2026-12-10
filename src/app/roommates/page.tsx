"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { ROOMMATES } from "@/data/roommates";
import { calculateCompatibility, formatAed } from "@/lib/domain";
import { useAppState } from "@/context/app-state";
import { DUBAI_AREAS } from "@/lib/types";
import { LifestyleProfileModal, RoommateCard } from "@/components/roommate-card";

export default function RoommatesPage() {
  const { userProfile, setUserProfile } = useAppState();
  const [areaFilter, setAreaFilter] = useState<string>("All");
  const [sleepFilter, setSleepFilter] = useState<string>("All");
  const [modalOpen, setModalOpen] = useState(false);

  const scoredRoommates = useMemo(() => {
    return ROOMMATES.filter((rm) => {
      if (areaFilter !== "All" && rm.preferredArea !== areaFilter) return false;
      if (sleepFilter !== "All" && rm.sleepSchedule !== sleepFilter) return false;
      return true;
    })
      .map((profile) => ({
        profile,
        compatibility: calculateCompatibility(userProfile, profile),
      }))
      .sort((a, b) => b.compatibility.score - a.compatibility.score);
  }, [userProfile, areaFilter, sleepFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#DDD6C9] bg-[#F3EFE7] p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#18181B] md:text-3xl">
            Compatible Roommates
          </h1>
          <p className="mt-1 text-sm text-[#3F3F46]">
            Matching for{" "}
            <strong className="font-semibold text-[#18181B]">
              {userProfile.preferredArea}
            </strong>{" "}
            · {userProfile.sleepSchedule} · {userProfile.noiseLevel} · Up to{" "}
            <span className="tabular-nums whitespace-nowrap font-mono font-semibold text-[#18181B]">
              {formatAed(userProfile.budgetMaxAed)}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="btn-tactile inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0B5D5D] px-4 text-sm font-semibold text-white hover:bg-[#084949]"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Edit my match profile</span>
        </button>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter roommates by Dubai area"
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#C9C0B0] bg-white px-3 text-sm font-medium text-[#18181B]"
        >
          <option value="All">All Dubai Areas</option>
          {DUBAI_AREAS.map((area) => (
            <option key={area} value={area}>
              {area}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter roommates by sleep schedule"
          value={sleepFilter}
          onChange={(e) => setSleepFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#C9C0B0] bg-white px-3 text-sm font-medium text-[#18181B]"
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
