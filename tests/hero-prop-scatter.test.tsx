import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { HeroPropScatter } from "@/components/hero-prop-scatter";

describe("HeroPropScatter", () => {
  it("renders interactive Dubai property particle canvas and handles scatter click", async () => {
    const user = userEvent.setup();
    render(<HeroPropScatter />);

    const canvas = screen.getByRole("img", {
      name: /interactive 3d dubai property particle sculpture/i,
    });
    expect(canvas).toBeInTheDocument();

    const scatterBtn = screen.getByRole("button", { name: /scatter/i });
    await user.click(scatterBtn);
    await user.click(canvas);

    expect(screen.getByText(/JLT Cluster D · Verified Dubai Property/i)).toBeInTheDocument();
  });
});
