import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { dbRepo } from "@/db/repo";
import {
  createSessionCookieValue,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { validateLoginInput } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const validated = validateLoginInput(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const { email, password } = validated.data;
  const found = await dbRepo.getUserByEmail(email);
  if (!found || !verifyPassword(password, found.passwordHash)) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  const user = {
    id: found.id,
    email: found.email,
    name: found.name,
    role: found.role,
    isVerifiedStudent: found.isVerifiedStudent,
    createdAt: found.createdAt,
  };

  const { token, tokenHash, expiresAt } = createSessionCookieValue();
  await dbRepo.createSession({
    id: randomUUID(),
    userId: user.id,
    tokenHash,
    expiresAt,
    createdAt: new Date().toISOString(),
  });

  const res = NextResponse.json({ user }, { status: 200 });
  setSessionCookie(res, token, expiresAt);
  return res;
}
