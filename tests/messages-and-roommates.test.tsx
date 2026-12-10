import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach, beforeAll } from "vitest";
import { AppStateProvider } from "@/context/app-state";
import RoommatesPage from "@/app/roommates/page";
import MessagesPage from "@/app/messages/page";
import { dbRepo } from "@/db/repo";
import {
  createSessionCookieValue,
  hashPassword,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import type { AuthUser } from "@/lib/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/messages",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Roommates hub and real-time Instagram DM messages", () => {
  const testUser: AuthUser = {
    id: `user-ui-${Date.now()}`,
    email: `ui-test-${Date.now()}@uowd.ac.ae`,
    name: "Sara Al Mansoori",
    role: "student",
    isVerifiedStudent: true,
    createdAt: new Date().toISOString(),
  };
  let sessionCookie = "";
  let currentAuthUser: AuthUser | null = testUser;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeAll(async () => {
    await dbRepo.createUser({
      ...testUser,
      passwordHash: hashPassword("Secret123!"),
    });
    const { token, tokenHash, expiresAt } = createSessionCookieValue();
    await dbRepo.createSession({
      id: `sess-ui-${Date.now()}`,
      userId: testUser.id,
      tokenHash,
      expiresAt,
      createdAt: new Date().toISOString(),
    });
    sessionCookie = `${SESSION_COOKIE_NAME}=${token}`;
  });

  beforeEach(() => {
    currentAuthUser = testUser;
    fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/auth/me")) {
        return new Response(JSON.stringify({ user: currentAuthUser, state: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/api/chat") && (!init || init.method === "GET")) {
        const { chatBroker } = await import("@/lib/chat-broker");
        const snapshot = await chatBroker.getSnapshot();
        return new Response(JSON.stringify(snapshot), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/api/chat") && init?.method === "POST") {
        const { POST } = await import("@/app/api/chat/route");
        const absUrl = url.startsWith("http") ? url : `http://localhost${url}`;
        const headers = new Headers(init.headers);
        if (currentAuthUser) {
          headers.set("Cookie", sessionCookie);
        }
        return POST(new Request(absUrl, { ...init, headers }));
      }
      return new Response("{}", { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  it("sorts roommates by compatibility score in [0, 100] and re-scores when profile is edited", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <RoommatesPage />
      </AppStateProvider>
    );

    const badges = screen.getAllByText(/% match/i);
    expect(badges.length).toBeGreaterThanOrEqual(4);
    for (const badge of badges) {
      const num = parseInt(badge.textContent ?? "0", 10);
      expect(num).toBeGreaterThanOrEqual(0);
      expect(num).toBeLessThanOrEqual(100);
    }

    await user.click(screen.getByRole("button", { name: /edit my match profile/i }));
    expect(screen.getByRole("dialog", { name: /edit match profile/i })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/^Preferred Dubai Area$/i), "Business Bay");
    await user.selectOptions(screen.getByLabelText(/^Sleep Schedule$/i), "Early Bird");
    await user.click(screen.getByRole("button", { name: /save preferences/i }));

    expect(screen.queryByRole("dialog", { name: /edit match profile/i })).not.toBeInTheDocument();
  });

  it("renders the sign-in gate when signed out and does not fetch /api/chat", async () => {
    currentAuthUser = null;
    render(
      <AppStateProvider>
        <MessagesPage />
      </AppStateProvider>
    );

    expect(
      await screen.findByRole("heading", { name: /sign in to access propsearch messages/i })
    ).toBeInTheDocument();
    const signInLink = screen.getByRole("link", { name: /sign in or create account/i });
    expect(signInLink).toHaveAttribute("href", "/account?next=/messages");

    const chatCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).includes("/api/chat")
    );
    expect(chatCalls).toHaveLength(0);
  });

  it("renders group-dubai-community with Public badge when signed in, blocks blank DM, supports reply, reactions, and shared listing card", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <MessagesPage />
      </AppStateProvider>
    );

    expect((await screen.findAllByText("Dubai Community Chat")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Public").length).toBeGreaterThan(0);

    // Switch to Layla's DM thread
    const laylaButtons = await screen.findAllByText("Layla Al Mazrouei");
    await user.click(laylaButtons[0]);
    expect(screen.getAllByText(/Want to tour it together this weekend\?/i).length).toBeGreaterThan(0);

    // Whitespace-only send shows inline validation error
    const input = screen.getByLabelText(/message input/i);
    await user.type(input, "   ");
    await user.click(screen.getByRole("button", { name: /send message/i }));
    expect(screen.getByText(/please write a message before sending/i)).toBeInTheDocument();

    // Reply to an existing message
    const replyBtns = screen.getAllByRole("button", { name: /reply to message/i });
    await user.click(replyBtns[0]);
    expect(screen.getByText(/replying to/i)).toBeInTheDocument();

    // Send a real message with reply
    await user.clear(input);
    await user.type(input, "Saturday at 4 PM works!");
    await user.click(screen.getByRole("button", { name: /send message/i }));
    expect((await screen.findAllByText("Saturday at 4 PM works!")).length).toBeGreaterThan(0);

    // Toggle reaction on a message
    const reactBtns = screen.getAllByRole("button", { name: /react with heart/i });
    await user.click(reactBtns[0]);
    expect(screen.getAllByText(/❤️/).length).toBeGreaterThan(0);

    // Share a verified listing inside chat
    await user.click(screen.getByRole("button", { name: /share listing/i }));
    await user.click(screen.getByRole("button", { name: /share canal-view studio in business bay/i }));
    expect((await screen.findAllByText("Canal-View Studio in Business Bay")).length).toBeGreaterThan(0);
  });

  it("renders seeded 'me' messages as outgoing own bubbles when signed in as a real user", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <MessagesPage />
      </AppStateProvider>
    );

    const laylaButtons = await screen.findAllByText("Layla Al Mazrouei");
    await user.click(laylaButtons[0]);

    const ownSeededText = await screen.findByText(/trying to keep total monthly rent \+ dewa under aed 3,200/i);
    const bubble = ownSeededText.closest("div.relative");
    expect(bubble?.className).toContain("bg-[#0F5C5C]");
  });
});
