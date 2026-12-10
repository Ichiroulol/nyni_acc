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

  it("renders mobile [List | Map] toggle in top bar without floating pill and shows Google Map + Dubai transit", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <AppStateProvider>
        <ExplorePage />
      </AppStateProvider>
    );

    expect(container.querySelector(".fixed.bottom-20")).toBeNull();

    const toggleGroup = screen.getByRole("group", { name: /mobile view mode/i });
    const listBtn = toggleGroup.querySelector('button:nth-of-type(1)') as HTMLButtonElement;
    const mapBtn = toggleGroup.querySelector('button:nth-of-type(2)') as HTMLButtonElement;
    expect(listBtn).toHaveAttribute("aria-pressed", "true");
    expect(mapBtn).toHaveAttribute("aria-pressed", "false");

    await user.click(mapBtn);
    expect(mapBtn).toHaveAttribute("aria-pressed", "true");

    const iframes = screen.getAllByTitle("Dubai Google Map");
    expect(iframes.length).toBeGreaterThan(0);
    expect(iframes[0]).toHaveAttribute("src", expect.stringContaining("maps.google.com/maps?q="));

    expect(screen.getAllByText(/nearest dubai public transport/i).length).toBeGreaterThan(0);

    const routeBtns = screen.getAllByRole("button", { name: /transit route/i });
    await user.click(routeBtns[0]);
    expect(screen.getAllByTitle("Dubai Google Map")[0]).toHaveAttribute(
      "src",
      expect.stringContaining("dirflg=r")
    );
    expect(screen.getAllByRole("link", { name: /open in google maps/i }).length).toBeGreaterThan(0);
  });

  it("switches active listing on map, updates nearest transit, and plots walking routes to nearby stores/cafes", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <ExplorePage />
      </AppStateProvider>
    );

    // Default Explore layout is Grid; open Split Map to view and select listings on map
    await user.click(screen.getByRole("button", { name: /split map/i }));

    const mapSelect = screen.getByLabelText(/select listing on map/i);
    await user.selectOptions(mapSelect, "dubai-business-bay-studio");

    expect(screen.getAllByTitle("Dubai Google Map")[0]).toHaveAttribute(
      "src",
      expect.stringContaining("25.1865,55.2644")
    );
    expect(screen.getByText(/Business Bay Metro Station/i)).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /stores, cafes & services/i }));
    expect(screen.getByText(/Nearby Stores, Cafes & Services/i)).toBeInTheDocument();
    expect(screen.getByText(/Spinneys Bay Avenue Business Bay/i)).toBeInTheDocument();

    const walkBtns = screen.getAllByRole("button", { name: /walk route/i });
    await user.click(walkBtns[0]);
    expect(screen.getAllByTitle("Dubai Google Map")[0]).toHaveAttribute(
      "src",
      expect.stringContaining("dirflg=w")
    );
    expect(screen.getByRole("link", { name: /open in google maps/i })).toHaveAttribute(
      "href",
      expect.stringContaining("travelmode=walking")
    );
  });
});
