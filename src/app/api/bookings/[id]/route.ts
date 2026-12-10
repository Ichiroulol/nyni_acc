import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { dbRepo } from "@/db/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseSessionTokenFromHeader(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === "propsearch_session") {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

async function getOptionalSessionUserId(request: Request): Promise<string | null> {
  let token: string | null = null;
  try {
    const store = await cookies();
    token = store.get("propsearch_session")?.value ?? null;
  } catch {
    token = parseSessionTokenFromHeader(request.headers.get("cookie"));
  }
  if (!token) return null;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const user = await dbRepo.getUserBySessionTokenHash(tokenHash);
  return user?.id ?? null;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const userId = await getOptionalSessionUserId(request);
  const booking = await dbRepo.cancelBooking(id, userId);

  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  return NextResponse.json({ booking }, { status: 200 });
}
