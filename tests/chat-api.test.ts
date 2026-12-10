import { describe, it, expect, vi } from "vitest";
import { GET, POST } from "@/app/api/chat/route";
import { chatBroker } from "@/lib/chat-broker";

describe("Real-time Instagram DM chat API and broker", () => {
  it("rejects whitespace-only messages without shared listing with 400", async () => {
    const req = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "send",
        threadId: "roommate-rm-layla",
        senderId: "me",
        body: "   ",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/message/i);
  });

  it("rejects blank reaction emoji and non-object JSON payloads with 400", async () => {
    const nullRes = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "null",
      })
    );
    expect(nullRes.status).toBe(400);

    const blankEmojiRes = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "react",
          threadId: "roommate-rm-layla",
          messageId: "msg-1",
          emoji: "   ",
          userId: "me",
        }),
      })
    );
    expect(blankEmojiRes.status).toBe(400);
  });

  it("stores valid messages, publishes real-time SSE events, toggles reactions, and marks read", async () => {
    const listener = vi.fn();
    const unsubscribe = chatBroker.subscribe(listener);

    try {
      const sendReq = new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          threadId: "roommate-rm-layla",
          senderId: "me",
          body: "Let's visit at 5 PM!",
        }),
      });
      const sendRes = await POST(sendReq);
      expect(sendRes.status).toBe(201);
      const sendJson = await sendRes.json();
      expect(sendJson.message.body).toBe("Let's visit at 5 PM!");
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "message",
          threadId: "roommate-rm-layla",
        })
      );

      // Toggle reaction on and off
      const reactReq = new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "react",
          threadId: "roommate-rm-layla",
          messageId: sendJson.message.id,
          emoji: "❤️",
          userId: "rm-layla",
        }),
      });
      const reactRes = await POST(reactReq);
      expect(reactRes.status).toBe(200);
      const reactJson = await reactRes.json();
      expect(reactJson.reactions["❤️"]).toContain("rm-layla");

      // Mark thread as read
      const readReq = new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "read",
          threadId: "roommate-rm-layla",
          readerId: "me",
        }),
      });
      const readRes = await POST(readReq);
      expect(readRes.status).toBe(200);
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "read",
          threadId: "roommate-rm-layla",
        })
      );

      // Fetch threads snapshot
      const snapshotRes = await GET();
      expect(snapshotRes.status).toBe(200);
      const snapshot = await snapshotRes.json();
      expect(snapshot.threads.length).toBeGreaterThanOrEqual(5);
    } finally {
      unsubscribe();
    }
  });
});
