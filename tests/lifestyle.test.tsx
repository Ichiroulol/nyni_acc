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

describe("Everyday UAE Living hub", () => {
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
    await user.selectOptions(screen.getByLabelText(/from area/i), "Al Reem Island");
    expect(
      screen.getByRole("heading", { name: /NYU Abu Dhabi \/ Saadiyat/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Al Nahda 1/i })
    ).not.toBeInTheDocument();

    // Switch to Affordable Eats tab
    await user.click(screen.getByRole("tab", { name: /affordable eats/i }));
    expect(screen.getByText("Al Ustad Special Kabab")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/max meal price/i), "25");
    expect(screen.queryByText("Al Ustad Special Kabab")).not.toBeInTheDocument();
    expect(screen.getByText("Ravi Restaurant")).toBeInTheDocument();

    // Switch to Student Discounts tab
    await user.click(screen.getByRole("tab", { name: /student discounts/i }));
    const copyBtn = screen.getByRole("button", { name: /copy code viva15sakan/i });
    await user.click(copyBtn);
    expect(screen.getByText(/copied/i)).toBeInTheDocument();

    const saveDealBtn = screen.getByRole("button", { name: /save viva supermarket deal/i });
    expect(saveDealBtn).toHaveAttribute("aria-pressed", "false");
    await user.click(saveDealBtn);
    expect(saveDealBtn).toHaveAttribute("aria-pressed", "true");
  });
});
