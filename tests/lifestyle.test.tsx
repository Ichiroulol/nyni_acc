import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { AppStateProvider } from "@/context/app-state";
import LifestylePage from "@/app/lifestyle/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/lifestyle",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Everyday Dubai Living hub", () => {
  it("filters transit routes, affordable food spots, and toggles/copies student discounts", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <LifestylePage />
      </AppStateProvider>
    );

    // Defaults to Public Transport tab
    expect(
      screen.getByRole("heading", { name: /JLT \/ Dubai Marina/i })
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/from area/i), "Business Bay");
    expect(
      screen.getByRole("heading", { name: /DIFC \/ Downtown Dubai/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Al Nahda 1/i })
    ).not.toBeInTheDocument();

    // Switch to Affordable Eats tab
    await user.click(screen.getByRole("tab", { name: /affordable eats/i }));
    expect(screen.getByText("Al Ustad Special Kabab")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/max meal price/i), "25");
    expect(screen.queryByText("Al Ustad Special Kabab")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ravi Restaurant" })).toBeInTheDocument();

    // Switch to Student Discounts tab
    await user.click(screen.getByRole("tab", { name: /student discounts/i }));
    const copyBtn = screen.getByRole("button", { name: /copy code viva15prop/i });
    await user.click(copyBtn);
    expect(screen.getByText(/copied/i)).toBeInTheDocument();

    const saveDealBtn = screen.getByRole("button", { name: /save viva supermarket deal/i });
    expect(saveDealBtn).toHaveAttribute("aria-pressed", "false");
    await user.click(saveDealBtn);
    expect(saveDealBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("matches Dubai Academic City food spots and shows empty-state reset when no spots match", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <LifestylePage />
      </AppStateProvider>
    );

    await user.click(screen.getByRole("tab", { name: /affordable eats/i }));

    await user.selectOptions(screen.getByLabelText(/dubai area/i), "Dubai Academic City");
    expect(screen.getByText("Calicut Paragon Express")).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/dubai area/i), "DIFC");
    expect(screen.getByText(/no food spots match/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /reset food filters/i }));
    expect(screen.getByText("Al Ustad Special Kabab")).toBeInTheDocument();
  });

  it("renders interactive Dubai Lifestyle Google Map and updates pin/route when clicking Show on map", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <LifestylePage />
      </AppStateProvider>
    );

    const mapFrame = screen.getByTitle("Dubai Lifestyle Google Map");
    expect(mapFrame).toHaveAttribute("src", expect.stringContaining("dirflg=r"));
    expect(screen.getByRole("link", { name: /open in google maps/i })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /affordable eats/i }));
    await user.click(screen.getByRole("button", { name: /show ravi restaurant on map/i }));

    expect(screen.getByTitle("Dubai Lifestyle Google Map")).toHaveAttribute(
      "src",
      expect.stringContaining("25.2248,55.2742")
    );
  });
});
