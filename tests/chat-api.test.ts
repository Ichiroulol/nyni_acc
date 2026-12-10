import { describe, it, expect, vi, beforeAll } from "vitest";
import { GET, POST } from "@/app/api/chat/route";
import { GET as GET_STREAM } from "@/app/api/chat/stream/route";
import { dbRepo } from "@/db/repo";
import {
  createSessionCookieValue,
  hashPassword,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { chatBroker } from "@/lib/chat-broker";

describe("Real-time Instagram DM chat API and broker", () => {
  const testUser = {
    id: `user-chat-api-${Date.now()}`,
    email: `chat-api-${Date.now()}@uowd.ac.ae`,
    name: "Tariq Al Nuaimi",
    role: "student" as const,
    isVerifiedStudent: true,
    createdAt: new Date().toISOString(),
  };
  let sessionCookie = "";

  beforeAll(async () => {
    await dbRepo.createUser({
      ...testUser,
      passwordHash: hashPassword("Secret123!"),
    });
    const { token, tokenHash, expiresAt } = createSessionCookieValue();
    await dbRepo.createSession({
      id: `sess-${Date.now()}`,
      userId: testUser.id,
      tokenHash,
      expiresAt,
      createdAt: new Date().toISOString(),
    });
    sessionCookie = `${SESSION_COOKIE_NAME}=${token}`;
  });

  it("returns 401 for unauthenticated GET /api/chat, POST /api/chat, and GET /api/chat/stream", async () => {
    const getRes = await GET(new Request("http://localhost/api/chat"));
    expect(getRes.status).toBe(401);

    const postRes = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          threadId: "group-dubai-community",
          body: "Hello!",
        }),
      })
    );
    expect(postRes.status).toBe(401);

    const streamRes = await GET_STREAM(
      new Request("http://localhost/api/chat/stream")
    );
    expect(streamRes.status).toBe(401);
  });

  it("surfaces group-dubai-community first and posts with the signed-in user's real account name", async () => {
    const getRes = await GET(
      new Request("http://localhost/api/chat", {
        headers: { Cookie: sessionCookie },
      })
    );
    expect(getRes.status).toBe(200);
    const snapshot = await getRes.json();
    expect(snapshot.threads[0]?.id).toBe("group-dubai-community");
    expect(snapshot.threads[0]?.isPermanent).toBe(true);

    const postRes = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: sessionCookie,
        },
        body: JSON.stringify({
          action: "send",
          threadId: "group-dubai-community",
          body: "Anyone looking for a 2BR in JLT Cluster O?",
        }),
      })
    );
    expect(postRes.status).toBe(201);
    const { message } = await postRes.json();
    expect(message.senderId).toBe(testUser.id);
    expect(message.senderName).toBe("Tariq Al Nuaimi");
  });

  it("rejects whitespace-only messages without shared listing with 400", async () => {
    const req = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: sessionCookie,
      },
      body: JSON.stringify({
        action: "send",
        threadId: "roommate-rm-layla",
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
        headers: {
          "Content-Type": "application/json",
          Cookie: sessionCookie,
        },
        body: "null",
      })
    );
    expect(nullRes.status).toBe(400);

    const blankEmojiRes = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: sessionCookie,
        },
        body: JSON.stringify({
          action: "react",
          threadId: "roommate-rm-layla",
          messageId: "msg-1",
          emoji: "   ",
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
        headers: {
          "Content-Type": "application/json",
          Cookie: sessionCookie,
        },
        body: JSON.stringify({
          action: "send",
          threadId: "roommate-rm-layla",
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
        headers: {
          "Content-Type": "application/json",
          Cookie: sessionCookie,
        },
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
        headers: {
          "Content-Type": "application/json",
          Cookie: sessionCookie,
        },
        body: JSON.stringify({
          action: "read",
          threadId: "roommate-rm-layla",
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
      const snapshotRes = await GET(
        new Request("http://localhost/api/chat", {
          headers: { Cookie: sessionCookie },
        })
      );
      expect(snapshotRes.status).toBe(200);
      const snapshot = await snapshotRes.json();
      expect(snapshot.threads.length).toBeGreaterThanOrEqual(5);
    } finally {
      unsubscribe();
    }
  });

  it("ignores spoofed senderId/senderName on permanent group-dubai-community and uses the signed-in user", async () => {
    const res = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: sessionCookie,
        },
        body: JSON.stringify({
          action: "send",
          threadId: "group-dubai-community",
          senderId: "rm-layla",
          senderName: "Impersonated Name",
          body: "Checking identity lock on Dubai Community Chat",
        }),
      })
    );
    expect(res.status).toBe(201);
    const { message } = await res.json();
    expect(message.senderId).toBe(testUser.id);
    expect(message.senderName).toBe("Tariq Al Nuaimi");
  });
});
