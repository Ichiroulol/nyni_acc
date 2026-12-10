import { NextResponse } from "next/server";
import { chatBroker } from "@/lib/chat-broker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request?: Request) {
  const since = request
    ? new URL(request.url).searchParams.get("since")?.trim()
    : undefined;
  const snapshot = since
    ? await chatBroker.getSnapshotSince(since)
    : await chatBroker.getSnapshot();
  return NextResponse.json(snapshot);
}

export async function POST(request: Request) {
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
      });
      return NextResponse.json({ thread }, { status: 201 });
    }

    if (action === "send") {
      const message = await chatBroker.sendMessage({
        threadId,
        senderId: payload.senderId ?? "me",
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
      const reactions = await chatBroker.toggleReaction({
        threadId,
        messageId: payload.messageId ?? "",
        emoji,
        userId: payload.userId ?? "me",
      });
      return NextResponse.json({ reactions });
    }

    if (action === "typing") {
      chatBroker.setTyping({
        threadId,
        userId: payload.userId ?? "me",
        isTyping: Boolean(payload.isTyping),
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "read") {
      await chatBroker.markRead({
        threadId,
        readerId: payload.readerId ?? "me",
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid chat request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
