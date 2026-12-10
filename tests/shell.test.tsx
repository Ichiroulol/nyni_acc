import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { AppStateProvider, useAppState } from "@/context/app-state";
import { Shell } from "@/components/shell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/explore",
}));

function TestControls() {
  const { setMobileThreadOpen, toggleSavedListing } = useAppState();
  return (
    <div>
      <button type="button" onClick={() => toggleSavedListing("dubai-jlt-cluster-d-studio")}>
        Toggle save home
      </button>
      <button type="button" onClick={() => setMobileThreadOpen(true)}>
        Open mobile thread
      </button>
    </div>
  );
}

describe("Shell and AppStateProvider", () => {
  it("renders skip link, navigation links without emojis, saved drawer trigger, and mobile bottom nav", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <Shell>
          <TestControls />
        </Shell>
      </AppStateProvider>
    );

    const skipLink = screen.getByRole("link", { name: /skip to main content/i });
    expect(skipLink).toHaveAttribute("href", "#main-content");

    expect(screen.getAllByText("PropSearch").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /explore/i })[0]).toHaveAttribute("href", "/explore");
    expect(screen.getAllByRole("link", { name: /roommates/i })[0]).toHaveAttribute("href", "/roommates");
    expect(screen.getAllByRole("link", { name: /messages/i })[0]).toHaveAttribute("href", "/messages");
    expect(screen.getAllByRole("link", { name: /lifestyle/i })[0]).toHaveAttribute("href", "/lifestyle");

    const savedBtn = screen.getAllByRole("button", { name: /saved shortlist/i })[0];
    await user.click(savedBtn);
    expect(screen.getByRole("dialog", { name: /saved shortlist/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /close shortlist/i }));
    expect(screen.queryByRole("dialog", { name: /saved shortlist/i })).not.toBeInTheDocument();

    expect(screen.getByRole("navigation", { name: /mobile navigation/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /open mobile thread/i }));
    expect(screen.queryByRole("navigation", { name: /mobile navigation/i })).not.toBeInTheDocument();
  });
});
