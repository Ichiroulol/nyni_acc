import { NextResponse } from "next/server";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { chatBroker } from "@/lib/chat-broker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UNAUTHENTICATED_ERROR = "Sign in required to access PropSearch messages.";

export async function GET(request?: Request) {
  const user = await getCurrentUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: UNAUTHENTICATED_ERROR }, { status: 401 });
  }

  const since = request
    ? new URL(request.url).searchParams.get("since")?.trim()
    : undefined;
  const snapshot = since
    ? await chatBroker.getSnapshotSince(since)
    : await chatBroker.getSnapshot();
  return NextResponse.json(snapshot);
}

export async function POST(request: Request) {
  const user = await getCurrentUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: UNAUTHENTICATED_ERROR }, { status: 401 });
  }

  try {
    const raw = await request.json();
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      return NextResponse.json(
        { error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }
    const payload = raw as {
      action?: "send" | "react" | "typing" | "read" | "ensure" | "create_group";
      threadId?: string;
      senderId?: string;
      senderName?: string;
      body?: string;
      replyToId?: string;
      sharedListingId?: string;
      messageId?: string;
      emoji?: string;
      userId?: string;
      isTyping?: boolean;
      readerId?: string;
      name?: string;
      memberIds?: string[];
    };

    const action = payload.action ?? "send";
    const threadId = payload.threadId ?? "";

    if (action === "ensure") {
      const thread = await chatBroker.ensureThread(threadId);
      if (!thread) {
        return NextResponse.json({ error: "Thread not found" }, { status: 404 });
      }
      return NextResponse.json({ thread });
    }

    if (action === "create_group") {
      const thread = await chatBroker.createGroup({
        name: payload.name ?? "",
        memberIds: Array.isArray(payload.memberIds) ? payload.memberIds : [],
        creator: { id: user.id, name: user.name },
      });
      return NextResponse.json({ thread }, { status: 201 });
    }

    if (action === "send") {
      const isPublicCommunity = threadId === "group-dubai-community";
      const senderId = isPublicCommunity
        ? user.id
        : payload.senderId && payload.senderId !== "me"
          ? payload.senderId
          : user.id;
      const isSelf = senderId === user.id;
      const senderName = isSelf ? user.name : payload.senderName;
      const message = await chatBroker.sendMessage({
        threadId,
        senderId,
        senderName,
        isSelf,
        body: payload.body ?? "",
        replyToId: payload.replyToId,
        sharedListingId: payload.sharedListingId,
      });
      return NextResponse.json({ message }, { status: 201 });
    }

    if (action === "react") {
      const emoji =
        payload.emoji === undefined
          ? "❤️"
          : typeof payload.emoji === "string"
            ? payload.emoji.trim()
            : "";
      if (!emoji) {
        return NextResponse.json(
          { error: "Reaction emoji is required." },
          { status: 400 }
        );
      }
      const userId =
        payload.userId && payload.userId !== "me" ? payload.userId : user.id;
      const reactions = await chatBroker.toggleReaction({
        threadId,
        messageId: payload.messageId ?? "",
        emoji,
        userId,
      });
      return NextResponse.json({ reactions });
    }

    if (action === "typing") {
      const userId =
        payload.userId && payload.userId !== "me" ? payload.userId : user.id;
      chatBroker.setTyping({
        threadId,
        userId,
        isTyping: Boolean(payload.isTyping),
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "read") {
      const readerId =
        payload.readerId && payload.readerId !== "me" ? payload.readerId : user.id;
      await chatBroker.markRead({
        threadId,
        readerId,
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid chat request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
