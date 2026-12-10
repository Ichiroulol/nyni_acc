import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { dbRepo } from "@/db/repo";
import {
  createSessionCookieValue,
  hashPassword,
  setSessionCookie,
} from "@/lib/auth";
import { validateRegisterInput } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const validated = validateRegisterInput(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const { email, password, name, role } = validated.data;

  const existing = await dbRepo.getUserByEmail(email);
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  const isVerifiedStudent = email.endsWith(".ac.ae") || email.endsWith(".edu");
  const passwordHash = hashPassword(password);

  try {
    const user = await dbRepo.createUser({
      id: randomUUID(),
      email,
      name,
      passwordHash,
      role,
      isVerifiedStudent,
      createdAt: nowIso,
    });

    const { token, tokenHash, expiresAt } = createSessionCookieValue();
    await dbRepo.createSession({
      id: randomUUID(),
      userId: user.id,
      tokenHash,
      expiresAt,
      createdAt: nowIso,
    });

    const res = NextResponse.json({ user }, { status: 201 });
    setSessionCookie(res, token, expiresAt);
    return res;
  } catch {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }
}
