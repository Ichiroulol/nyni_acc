import { NextResponse } from "next/server";
import { dbRepo } from "@/db/repo";
import {
  clearSessionCookie,
  getSessionTokenFromRequest,
  hashSessionToken,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const token = getSessionTokenFromRequest(request);
  if (token) {
    await dbRepo.deleteSessionByTokenHash(hashSessionToken(token));
  }

  const res = NextResponse.json({ ok: true }, { status: 200 });
  clearSessionCookie(res);
  return res;
}
