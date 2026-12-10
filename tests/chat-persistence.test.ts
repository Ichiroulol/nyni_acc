import { describe, it, expect } from "vitest";
import { GET, POST } from "@/app/api/chat/route";

describe("Chat persistence, delta sync, and Dubai group chats API", () => {
  it("includes seeded Dubai group chats alongside 1:1 threads in GET /api/chat", async () => {
    const res = await GET(new Request("http://localhost/api/chat"));
    expect(res.status).toBe(200);
    const data = await res.json();

    const groupIds = data.threads
      .filter((t: { kind: string }) => t.kind === "group")
      .map((t: { id: string }) => t.id);

    expect(groupIds).toContain("group-dubai-flatmates");
    expect(groupIds).toContain("group-dubai-students");
    expect(data.threads.length).toBeGreaterThanOrEqual(7);
  });

  it("persists send, react, and read mutations and supports GET /api/chat?since= delta fetch", async () => {
    const beforeIso = new Date().toISOString();

    // Wait 5ms so createdAt is strictly greater than beforeIso
    await new Promise((r) => setTimeout(r, 5));

    const sendRes = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          threadId: "group-dubai-flatmates",
          senderId: "rm-layla",
          body: "Confirmed 11 AM Saturday at JLT Cluster D!",
        }),
      })
    );
    expect(sendRes.status).toBe(201);
    const { message } = await sendRes.json();
    expect(message.senderName).toBe("Layla Al Mazrouei");
    expect(message.senderTone).toBe("#0F5C5C");

    // Delta fetch since beforeIso should include only the newly sent message
    const deltaRes = await GET(
      new Request(
        `http://localhost/api/chat?since=${encodeURIComponent(beforeIso)}`
      )
    );
    expect(deltaRes.status).toBe(200);
    const delta = await deltaRes.json();
    expect(delta.messages.some((m: { id: string }) => m.id === message.id)).toBe(true);
    expect(delta.messages.some((m: { id: string }) => m.id === "msg-1")).toBe(false);

    // React to the persisted message
    const reactRes = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "react",
          threadId: "group-dubai-flatmates",
          messageId: message.id,
          emoji: "✅",
          userId: "me",
        }),
      })
    );
    expect(reactRes.status).toBe(200);
    const reactData = await reactRes.json();
    expect(reactData.reactions["✅"]).toContain("me");

    // Mark thread as read and verify persisted status
    const readRes = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "read",
          threadId: "group-dubai-flatmates",
          readerId: "me",
        }),
      })
    );
    expect(readRes.status).toBe(200);

    const afterRes = await GET(new Request("http://localhost/api/chat"));
    const after = await afterRes.json();
    const updatedThread = after.threads.find(
      (t: { id: string }) => t.id === "group-dubai-flatmates"
    );
    const updatedMsg = after.messages.find(
      (m: { id: string }) => m.id === message.id
    );
    expect(updatedThread.unreadCount).toBe(0);
    expect(updatedMsg.reactions["✅"]).toContain("me");
    expect(updatedMsg.status).toBe("seen");
  });

  it("validates create_group (400 for blank name or < 2 members, 201 when valid) and ensure (404 for unknown ID)", async () => {
    const blankNameRes = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_group",
          name: "   ",
          memberIds: ["rm-layla", "rm-zayd"],
        }),
      })
    );
    expect(blankNameRes.status).toBe(400);

    const tooFewMembersRes = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_group",
          name: "Marina Trio",
          memberIds: ["rm-layla"],
        }),
      })
    );
    expect(tooFewMembersRes.status).toBe(400);

    const validGroupRes = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_group",
          name: "Marina 3BR Search",
          memberIds: ["rm-layla", "rm-zayd"],
        }),
      })
    );
    expect(validGroupRes.status).toBe(201);
    const { thread } = await validGroupRes.json();
    expect(thread.kind).toBe("group");
    expect(thread.participantName).toBe("Marina 3BR Search");
    expect(thread.members).toHaveLength(3);

    const unknownEnsureRes = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ensure",
          threadId: "roommate-does-not-exist",
        }),
      })
    );
    expect(unknownEnsureRes.status).toBe(404);
  });
});
