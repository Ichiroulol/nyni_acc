"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { UserLifestyleProfile } from "@/lib/types";

const STORAGE_KEY = "sakan_uae_state_v1";

export const DEFAULT_USER_PROFILE: UserLifestyleProfile = {
  name: "You (Demo Student)",
  sleepSchedule: "Balanced",
  cleanliness: 4,
  noiseLevel: "Quiet",
  smoking: false,
  petsOk: false,
  budgetMaxAed: 3200,
  preferredEmirate: "Dubai",
  interests: ["Running", "Specialty Coffee", "Tech & Startups", "Cooking"],
};

interface PersistedState {
  savedListingIds: string[];
  savedDealIds: string[];
  userProfile: UserLifestyleProfile;
  connectedRoommateIds: string[];
}

interface AppStateContextValue extends PersistedState {
  toggleSavedListing: (id: string) => void;
  toggleSavedDeal: (id: string) => void;
  setUserProfile: (profile: UserLifestyleProfile) => void;
  connectRoommate: (id: string) => void;
  unreadMessagesCount: number;
  setUnreadMessagesCount: (count: number) => void;
  isMobileThreadOpen: boolean;
  setMobileThreadOpen: (open: boolean) => void;
  isShortlistOpen: boolean;
  setShortlistOpen: (open: boolean) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

const INITIAL_PERSISTED: PersistedState = {
  savedListingIds: ["dubai-jlt-cluster-d-studio"],
  savedDealIds: ["deal-carrefour-student"],
  userProfile: DEFAULT_USER_PROFILE,
  connectedRoommateIds: ["rm-layla"],
};

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedState>(INITIAL_PERSISTED);
  const [hydrated, setHydrated] = useState(false);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(2);
  const [isMobileThreadOpen, setMobileThreadOpen] = useState(false);
  const [isShortlistOpen, setShortlistOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        setPersisted((prev) => ({
          savedListingIds: Array.isArray(parsed.savedListingIds)
            ? parsed.savedListingIds
            : prev.savedListingIds,
          savedDealIds: Array.isArray(parsed.savedDealIds)
            ? parsed.savedDealIds
            : prev.savedDealIds,
          userProfile: parsed.userProfile
            ? { ...DEFAULT_USER_PROFILE, ...parsed.userProfile }
            : prev.userProfile,
          connectedRoommateIds: Array.isArray(parsed.connectedRoommateIds)
            ? parsed.connectedRoommateIds
            : prev.connectedRoommateIds,
        }));
      }
    } catch {
      // Ignore corrupt localStorage and continue with defaults.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore storage quota errors in private mode.
    }
  }, [persisted, hydrated]);

  const value = useMemo<AppStateContextValue>(
    () => ({
      ...persisted,
      toggleSavedListing: (id: string) =>
        setPersisted((prev) => ({
          ...prev,
          savedListingIds: prev.savedListingIds.includes(id)
            ? prev.savedListingIds.filter((item) => item !== id)
            : [...prev.savedListingIds, id],
        })),
      toggleSavedDeal: (id: string) =>
        setPersisted((prev) => ({
          ...prev,
          savedDealIds: prev.savedDealIds.includes(id)
            ? prev.savedDealIds.filter((item) => item !== id)
            : [...prev.savedDealIds, id],
        })),
      setUserProfile: (userProfile: UserLifestyleProfile) =>
        setPersisted((prev) => ({ ...prev, userProfile })),
      connectRoommate: (id: string) =>
        setPersisted((prev) => ({
          ...prev,
          connectedRoommateIds: prev.connectedRoommateIds.includes(id)
            ? prev.connectedRoommateIds
            : [...prev.connectedRoommateIds, id],
        })),
      unreadMessagesCount,
      setUnreadMessagesCount,
      isMobileThreadOpen,
      setMobileThreadOpen,
      isShortlistOpen,
      setShortlistOpen,
    }),
    [persisted, unreadMessagesCount, isMobileThreadOpen, isShortlistOpen]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error("useAppState must be used inside AppStateProvider");
  }
  return ctx;
}
