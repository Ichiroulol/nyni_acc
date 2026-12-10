import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { dbRepo } from "@/db/repo";
import type { AuthUser } from "@/lib/types";

export const SESSION_COOKIE_NAME = "propsearch_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SCRYPT_KEY_LENGTH = 64;

/**
 * Hashes a plaintext password with a 16-byte random salt using scryptSync.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString("hex");
  return `${salt}:${derived}`;
}

/**
 * Verifies a plaintext password against a stored `salt:hash` string in constant time.
 */
export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const expected = Buffer.from(expectedHex, "hex");
    const derived = scryptSync(password, salt, SCRYPT_KEY_LENGTH);
    if (expected.length !== derived.length) return false;
    return timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

/**
 * Computes a SHA-256 hex digest of a raw session token for database storage.
 */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Generates a new random session token, its SHA-256 hash, and its ISO expiration timestamp.
 */
export function createSessionCookieValue(): {
  token: string;
  tokenHash: string;
  expiresAt: string;
} {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  return { token, tokenHash, expiresAt };
}

/**
 * Extracts the PropSearch session token from a standard Request Cookie header.
 */
export function getSessionTokenFromRequest(req: Request): string | null {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) return null;

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) continue;
    const key = pair.slice(0, eqIndex).trim();
    if (key !== SESSION_COOKIE_NAME) continue;
    const rawValue = pair.slice(eqIndex + 1).trim();
    if (!rawValue) return null;
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }
  return null;
}

/**
 * Resolves the currently authenticated user from Next.js `cookies()` headers.
 * Gracefully returns `null` when called outside a Next.js request context.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return await dbRepo.getUserBySessionTokenHash(hashSessionToken(token));
  } catch {
    return null;
  }
}

/**
 * Resolves the authenticated user from a `Request` Cookie header, falling back to `cookies()`.
 */
export async function getCurrentUserFromRequest(req?: Request): Promise<AuthUser | null> {
  if (req) {
    const token = getSessionTokenFromRequest(req);
    if (token) {
      return dbRepo.getUserBySessionTokenHash(hashSessionToken(token));
    }
  }
  return getCurrentUser();
}

/**
 * Attaches the HttpOnly `propsearch_session` cookie to a NextResponse.
 */
export function setSessionCookie(
  res: NextResponse,
  token: string,
  expiresAt: string
): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(expiresAt),
  });
}

/**
 * Clears the `propsearch_session` cookie on a NextResponse.
 */
export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
    expires: new Date(0),
  });
}
