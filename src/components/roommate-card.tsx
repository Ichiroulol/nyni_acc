"use client";

import Link from "next/link";
import { MessageCircle, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import type { DubaiArea, RoommateProfile, UserLifestyleProfile } from "@/lib/types";
import { DUBAI_AREAS } from "@/lib/types";
import { formatAed } from "@/lib/domain";

const ALL_INTERESTS = [
  "Running",
  "Specialty Coffee",
  "Tech & Startups",
  "Cooking",
  "Reading",
  "Cycling",
  "Photography",
  "Padel",
];

export function RoommateCard({
  profile,
  score,
  reasons,
}: {
  profile: RoommateProfile;
  score: number;
  reasons: string[];
}) {
  return (
    <article className="card-hover-lift flex flex-col justify-between rounded-2xl border border-[#E6E4DF] bg-white p-6 shadow-corporate-card">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              style={{ backgroundColor: profile.avatarTone }}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
            >
              {profile.avatarInitials}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-[#111827]">
                {profile.name}, {profile.age}
              </h2>
              <p className="truncate text-xs text-[#4B5563]">
                {profile.role} · {profile.institutionOrCompany}
              </p>
            </div>
          </div>

          <span className="tabular-nums shrink-0 rounded-full bg-[#ECF5F5] px-3 py-1 font-mono text-xs font-semibold text-[#0B5D5D]">
            {score}% match
          </span>
        </div>

        <p className="mt-3 text-sm leading-6 text-[#4B5563]">{profile.bio}</p>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-md bg-[#F7F7F5] border border-[#E6E4DF] px-2 py-1 text-xs font-medium text-[#111827]">
            {profile.sleepSchedule}
          </span>
          <span className="rounded-md bg-[#F7F7F5] border border-[#E6E4DF] px-2 py-1 text-xs font-medium text-[#111827]">
            {profile.noiseLevel}
          </span>
          <span className="tabular-nums rounded-md bg-[#F7F7F5] border border-[#E6E4DF] px-2 py-1 font-mono text-xs font-medium text-[#111827]">
            Max {formatAed(profile.budgetMaxAed)}
          </span>
        </div>

        <ul className="mt-4 space-y-1 border-t border-[#E6E4DF] pt-3">
          {reasons.map((reason) => (
            <li key={reason} className="flex items-center gap-2 text-xs text-[#0B5D5D]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#E6E4DF] pt-4">
        <div className="min-w-0 text-xs text-[#6B7280]">
          <p className="truncate font-medium text-[#111827]">{profile.neighborhood}</p>
          <p>Move-in: {profile.moveInWindow}</p>
        </div>

        <Link
          href={`/messages?thread=${profile.threadId}`}
          className="btn-tactile inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-[#0B5D5D] px-4 text-xs font-semibold text-white hover:bg-[#084949]"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>Message</span>
        </Link>
      </div>
    </article>
  );
}

export function LifestyleProfileModal({
  profile,
  isOpen,
  onSave,
  onClose,
}: {
  profile: UserLifestyleProfile;
  isOpen: boolean;
  onSave: (next: UserLifestyleProfile) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<UserLifestyleProfile>(profile);

  if (!isOpen) return null;

  const toggleInterest = (tag: string) => {
    setDraft((prev) => ({
      ...prev,
      interests: prev.interests.includes(tag)
        ? prev.interests.filter((t) => t !== tag)
        : [...prev.interests, tag],
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit match profile"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="motion-scrim fixed inset-0 bg-[#111827]/45"
      />
      <div className="motion-sheet-up relative z-10 flex max-h-[88dvh] w-full flex-col rounded-t-2xl bg-white shadow-flat-card md:max-w-lg md:rounded-2xl">
        <div className="flex items-center justify-between border-b border-[#E6E4DF] px-5 py-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#111827]">Edit match profile</h2>
          </div>
          <button
            type="button"
            aria-label="Close match profile"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[#4B5563]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(draft);
            onClose();
          }}
          className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 pb-[max(20px,env(safe-area-inset-bottom))]"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rm-area" className="block text-xs font-semibold text-[#111827]">
                Preferred Dubai Area
              </label>
              <select
                id="rm-area"
                value={draft.preferredArea}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, preferredArea: e.target.value as DubaiArea }))
                }
                className="mt-1 h-11 w-full rounded-lg border border-[#D1CEC7] bg-[#F7F7F5] px-3 text-base md:text-sm"
              >
                {DUBAI_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rm-sleep" className="block text-xs font-semibold text-[#111827]">
                Sleep Schedule
              </label>
              <select
                id="rm-sleep"
                value={draft.sleepSchedule}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    sleepSchedule: e.target.value as UserLifestyleProfile["sleepSchedule"],
                  }))
                }
                className="mt-1 h-11 w-full rounded-lg border border-[#E6E4DF] bg-[#F7F7F5] px-3 text-base md:text-sm"
              >
                <option value="Early Bird">Early Bird</option>
                <option value="Balanced">Balanced</option>
                <option value="Night Owl">Night Owl</option>
              </select>
            </div>

            <div>
              <label htmlFor="rm-noise" className="block text-xs font-semibold text-[#111827]">
                Home Atmosphere
              </label>
              <select
                id="rm-noise"
                value={draft.noiseLevel}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    noiseLevel: e.target.value as UserLifestyleProfile["noiseLevel"],
                  }))
                }
                className="mt-1 h-11 w-full rounded-lg border border-[#E6E4DF] bg-[#F7F7F5] px-3 text-base md:text-sm"
              >
                <option value="Quiet">Quiet</option>
                <option value="Moderate">Moderate</option>
                <option value="Social">Social</option>
              </select>
            </div>

            <div>
              <label htmlFor="rm-budget" className="block text-xs font-semibold text-[#111827]">
                Max Monthly Budget (AED)
              </label>
              <input
                id="rm-budget"
                type="number"
                min={1000}
                max={10000}
                step={100}
                value={draft.budgetMaxAed}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, budgetMaxAed: Number(e.target.value) || 2500 }))
                }
                className="tabular-nums mt-1 h-11 w-full rounded-lg border border-[#E6E4DF] bg-[#F7F7F5] px-3 font-mono text-base md:text-sm"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#111827]">Shared Interests</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALL_INTERESTS.map((tag) => {
                const selected = draft.interests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    className={`btn-tactile rounded-full border px-3 py-2 text-xs font-medium ${
                      selected
                        ? "border-[#0B5D5D] bg-[#0B5D5D] text-white"
                        : "border-[#E6E4DF] bg-[#F7F7F5] text-[#111827]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="btn-tactile h-12 w-full rounded-lg bg-[#0B5D5D] px-4 text-sm font-semibold text-white hover:bg-[#0B4747]"
          >
            Save preferences
          </button>
        </form>
      </div>
    </div>
  );
}
