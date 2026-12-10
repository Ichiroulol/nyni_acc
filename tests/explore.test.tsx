import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { AppStateProvider } from "@/context/app-state";
import ExplorePage from "@/app/explore/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/explore",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Explore page", () => {
  it("renders 10 verified listings, supports filtering, handles zero-match reset, and toggles save", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <ExplorePage />
      </AppStateProvider>
    );

    expect(screen.getByText(/10 verified homes/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Furnished Studio in JLT Cluster D" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Canal-View Studio in Business Bay" })
    ).toBeInTheDocument();

    // Filter to Business Bay
    await user.selectOptions(screen.getByLabelText(/dubai area/i), "Business Bay");
    expect(screen.getByText(/1 verified home/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Canal-View Studio in Business Bay" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Furnished Studio in JLT Cluster D" })
    ).not.toBeInTheDocument();

    // Combine incompatible filters (Business Bay + Max AED 1,500 + Studio)
    await user.selectOptions(screen.getByLabelText(/max monthly budget/i), "1500");
    await user.selectOptions(screen.getByLabelText(/housing type/i), "Studio");
    expect(screen.getByText(/no homes match these filters/i)).toBeInTheDocument();

    // Reset restores all 10 listings
    await user.click(screen.getByRole("button", { name: /reset all filters/i }));
    expect(screen.getByText(/10 verified homes/i)).toBeInTheDocument();

    // Toggle save on a non-saved listing
    const saveBtn = screen.getByRole("button", {
      name: /save quiet private room near academic city/i,
    });
    expect(saveBtn).toHaveAttribute("aria-pressed", "false");
    await user.click(saveBtn);
    expect(saveBtn).toHaveAttribute("aria-pressed", "true");
  });
});
