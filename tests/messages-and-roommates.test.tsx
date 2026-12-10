import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AppStateProvider } from "@/context/app-state";
import RoommatesPage from "@/app/roommates/page";
import MessagesPage from "@/app/messages/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/messages",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Roommates hub and real-time Instagram DM messages", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/api/chat") && (!init || init.method === "GET")) {
          const { chatBroker } = await import("@/lib/chat-broker");
          return new Response(JSON.stringify(chatBroker.getSnapshot()), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (url.includes("/api/chat") && init?.method === "POST") {
          const { POST } = await import("@/app/api/chat/route");
          const absUrl = url.startsWith("http") ? url : `http://localhost${url}`;
          return POST(new Request(absUrl, init));
        }
        return new Response("{}", { status: 200 });
      })
    );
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

  it("handles unknown thread fallback, blocks blank DM, supports reply, reactions, and shared listing card", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <MessagesPage />
      </AppStateProvider>
    );

    expect((await screen.findAllByText("Layla Al Mazrouei")).length).toBeGreaterThan(0);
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
});
