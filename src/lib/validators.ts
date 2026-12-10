import type { UserLifestyleProfile } from "@/lib/types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLEEP_SCHEDULES = new Set(["Early Bird", "Balanced", "Night Owl"]);
const NOISE_LEVELS = new Set(["Quiet", "Moderate", "Social"]);
const CLEANLINESS_LEVELS = new Set([1, 2, 3, 4, 5]);

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
  role: "student" | "host";
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AccountStateInput {
  savedListingIds: string[];
  savedDealIds: string[];
  lifestyleProfile: UserLifestyleProfile;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Validates registration input: valid email, password >= 8 chars, non-empty name, and optional role ("student" | "host", defaults to "student").
 */
export function validateRegisterInput(
  payload: unknown
): ValidationResult<RegisterInput> {
  if (!isRecord(payload)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!email || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const password = typeof payload.password === "string" ? payload.password : "";
  if (password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters long." };
  }

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  if (!name) {
    return { ok: false, error: "Full name is required." };
  }

  const role = payload.role === undefined ? "student" : payload.role;
  if (role !== "student" && role !== "host") {
    return { ok: false, error: "Role must be either student or host." };
  }

  return {
    ok: true,
    data: { email, password, name, role },
  };
}

/**
 * Validates login input: valid email and non-empty password.
 */
export function validateLoginInput(
  payload: unknown
): ValidationResult<LoginInput> {
  if (!isRecord(payload)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!email || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const password = typeof payload.password === "string" ? payload.password : "";
  if (!password) {
    return { ok: false, error: "Password is required." };
  }

  return {
    ok: true,
    data: { email, password },
  };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

/**
 * Validates persisted account state: savedListingIds, savedDealIds, and lifestyleProfile.
 */
export function validateAccountStateInput(
  payload: unknown
): ValidationResult<AccountStateInput> {
  if (!isRecord(payload)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  if (!isStringArray(payload.savedListingIds)) {
    return { ok: false, error: "savedListingIds must be an array of strings." };
  }

  if (!isStringArray(payload.savedDealIds)) {
    return { ok: false, error: "savedDealIds must be an array of strings." };
  }

  const lp = payload.lifestyleProfile;
  if (!isRecord(lp)) {
    return { ok: false, error: "lifestyleProfile must be an object." };
  }

  const name = typeof lp.name === "string" ? lp.name.trim() : "";
  if (!name) {
    return { ok: false, error: "lifestyleProfile.name is required." };
  }

  if (typeof lp.sleepSchedule !== "string" || !SLEEP_SCHEDULES.has(lp.sleepSchedule)) {
    return { ok: false, error: "Invalid lifestyleProfile.sleepSchedule." };
  }

  if (typeof lp.cleanliness !== "number" || !CLEANLINESS_LEVELS.has(lp.cleanliness)) {
    return { ok: false, error: "Invalid lifestyleProfile.cleanliness." };
  }

  if (typeof lp.noiseLevel !== "string" || !NOISE_LEVELS.has(lp.noiseLevel)) {
    return { ok: false, error: "Invalid lifestyleProfile.noiseLevel." };
  }

  if (typeof lp.smoking !== "boolean" || typeof lp.petsOk !== "boolean") {
    return { ok: false, error: "lifestyleProfile smoking and petsOk must be booleans." };
  }

  if (
    typeof lp.budgetMaxAed !== "number" ||
    !Number.isFinite(lp.budgetMaxAed) ||
    lp.budgetMaxAed <= 0
  ) {
    return { ok: false, error: "lifestyleProfile.budgetMaxAed must be a positive number." };
  }

  const preferredArea =
    typeof lp.preferredArea === "string" ? lp.preferredArea.trim() : "";
  if (!preferredArea) {
    return { ok: false, error: "lifestyleProfile.preferredArea is required." };
  }

  if (!isStringArray(lp.interests)) {
    return { ok: false, error: "lifestyleProfile.interests must be an array of strings." };
  }

  return {
    ok: true,
    data: {
      savedListingIds: payload.savedListingIds,
      savedDealIds: payload.savedDealIds,
      lifestyleProfile: {
        name,
        sleepSchedule: lp.sleepSchedule as UserLifestyleProfile["sleepSchedule"],
        cleanliness: lp.cleanliness as UserLifestyleProfile["cleanliness"],
        noiseLevel: lp.noiseLevel as UserLifestyleProfile["noiseLevel"],
        smoking: lp.smoking,
        petsOk: lp.petsOk,
        budgetMaxAed: lp.budgetMaxAed,
        preferredArea,
        interests: lp.interests,
      },
    },
  };
}
