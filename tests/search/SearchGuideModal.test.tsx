import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { SearchGuideModal } from "../../components/modals/SearchGuideModal";

describe("SearchGuideModal topic commands", () => {
  it("lists the topic commands, aliases, and Catholic Answers sources", () => {
    render(<SearchGuideModal isOpen={true} onClose={() => undefined} />);

    expect(screen.getByText("Common Catholic Questions")).toBeDefined();
    expect(screen.getByText("/pater-noster")).toBeDefined();
    expect(screen.getByText("/our-father")).toBeDefined();
    expect(screen.getByText("/eucharist")).toBeDefined();
    expect(screen.getByText(/\/holy-mass eng sigao/)).toBeDefined();
    expect(screen.getByRole("link", { name: "The Our Father" }))
      .toHaveProperty("href", "https://www.catholic.com/tract/the-lords-prayer");
  });
});
