import { NextResponse } from "next/server";
import { dbRepo } from "@/db/repo";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { validateAccountStateInput } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const user = await getCurrentUserFromRequest(request);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const validated = validateAccountStateInput(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  await dbRepo.upsertUserState(user.id, validated.data);
  return NextResponse.json(
    { ok: true, state: validated.data },
    { status: 200 }
  );
}
