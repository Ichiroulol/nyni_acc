import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { LISTINGS } from "@/data/listings";
import { AppStateProvider } from "@/context/app-state";
import { MediaTourGallery } from "@/components/media-tour-gallery";
import { CostBreakdownCard } from "@/components/cost-breakdown-card";

describe("Listing detail components", () => {
  const jltStudio = LISTINGS.find((l) => l.id === "dubai-jlt-cluster-d-studio")!;
  const academicRoom = LISTINGS.find((l) => l.id === "dubai-academic-city-private")!;

  it("switches between photos and chaptered video walkthrough in MediaTourGallery", async () => {
    const user = userEvent.setup();
    render(<MediaTourGallery listing={jltStudio} />);

    expect(screen.getByRole("button", { name: /photos/i })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: /video tour/i }));

    expect(screen.getByRole("button", { name: /Tower Lobby & Security/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Walk to DMCC Metro/i }));
    expect(screen.getAllByText(/Shaded lakeside footbridge/i).length).toBeGreaterThan(0);
  });

  it("calculates true AED costs, supports date-range calendar selection, validates checkout, and fails cleanly at payment gateway", async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <CostBreakdownCard listing={jltStudio} />
      </AppStateProvider>
    );

    // Default 4 cheques for JLT Studio: 4600 + 380 DEWA + 220 WiFi = AED 5,200/mo
    expect(screen.getAllByText(/AED 5,200/i).length).toBeGreaterThan(0);

    // Switch to 1 cheque (4% rent discount = -184 -> 5,016/mo)
    await user.click(screen.getByRole("button", { name: /1 cheque/i }));
    expect(screen.getAllByText(/AED 5,016/i).length).toBeGreaterThan(0);

    // Booked date Dec 20, 2026 should be disabled on the calendar
    const blockedDay = screen.getByRole("button", { name: /2026-12-20/i });
    expect(blockedDay).toBeDisabled();

    // Pick valid range: Dec 26 -> Dec 30, 2026
    await user.click(screen.getByRole("button", { name: /2026-12-26/i }));
    await user.click(screen.getByRole("button", { name: /2026-12-30/i }));
    expect(screen.getAllByText(/4 nights/i).length).toBeGreaterThan(0);

    // Open Reserve & Pay checkout modal
    await user.click(screen.getAllByRole("button", { name: /reserve home/i })[0]);
    expect(screen.getByRole("dialog", { name: /complete booking/i })).toBeInTheDocument();

    // Submit blank form -> inline validation errors
    await user.click(screen.getByRole("button", { name: /confirm & pay/i }));
    expect(screen.getByText(/please enter your full name/i)).toBeInTheDocument();
    expect(screen.getByText(/please enter a valid email/i)).toBeInTheDocument();

    // Fill valid guest info -> payment gateway fails gracefully
    await user.type(screen.getByLabelText(/full name/i), "Amina Tariq");
    await user.type(screen.getByLabelText(/email address/i), "amina@student.ac.ae");
    await user.type(screen.getByLabelText(/dubai phone/i), "+971 50 123 4567");
    await user.click(screen.getByRole("button", { name: /confirm & pay/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/payment gateway unavailable/i);
    expect(alert).toHaveTextContent(/no charge was made/i);
  });

  it("displays Included for utilities on all-inclusive listings", () => {
    render(
      <AppStateProvider>
        <CostBreakdownCard listing={academicRoom} />
      </AppStateProvider>
    );
    expect(screen.getByText(/Included \(DEWA, chiller & Wi-Fi\)/i)).toBeInTheDocument();
  });
});
