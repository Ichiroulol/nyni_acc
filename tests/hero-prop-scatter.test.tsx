import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { HeroPropScatter } from "@/components/hero-prop-scatter";

describe("HeroPropScatter", () => {
  it("renders detailed Burj Khalifa particle canvas without bottom text overlay and handles scatter", async () => {
    const user = userEvent.setup();
    render(<HeroPropScatter />);

    const canvas = screen.getByRole("img", {
      name: /interactive 3d burj khalifa particle sculpture/i,
    });
    expect(canvas).toBeInTheDocument();
    expect(screen.queryByText(/true cost/i)).not.toBeInTheDocument();

    const scatterBtn = screen.getByRole("button", { name: /scatter/i });
    await user.click(scatterBtn);
    await user.click(canvas);
  });
});
