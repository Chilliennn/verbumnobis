import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { OriginalLookupPopover } from "../../components/reader/OriginalLookupPopover";
import * as originalLookupModule from "../../features/original/originalLookup";

describe("OriginalLookupPopover", () => {
  it("renders close button as a direct child of original-lookup alongside original-lookup-content", async () => {
    const onClose = vi.fn();
    vi.spyOn(originalLookupModule, "loadOriginalExamples").mockImplementation(async (word) => word);
    vi.spyOn(originalLookupModule, "analyzeOriginal").mockResolvedValue({
      text: "בְּרֵאשִׁית",
      words: [
        {
          surface: "בְּרֵאשִׁית",
          language: "hebrew",
          lemma: "רֵאשִׁית",
          isInflected: true,
          transliteration: "rêʼshîyth",
          pronunciation: "/beˌreːˈʃit/",
          strongNumber: "H7225",
          partOfSpeech: "noun",
          definitions: ["first, beginning, best, chief"],
          examples: [
            {
              original: "בְּרֵאשִׁית בָּרָא אֱלֹהִים",
              reference: "Genesis 1:1",
              english: "In the beginning God created"
            }
          ]
        }
      ]
    });

    const { container } = render(
      <OriginalLookupPopover
        text="בְּרֵאשִׁית"
        anchor={{ top: 120, left: 150 }}
        onClose={onClose}
      />
    );

    const closeBtn = screen.getByRole("button", { name: /close original lookup/i });
    expect(closeBtn).toBeDefined();

    const lookupAside = container.querySelector(".original-lookup");
    expect(lookupAside).not.toBeNull();
    expect(closeBtn.parentElement).toBe(lookupAside);

    const content = container.querySelector(".original-lookup-content");
    expect(content).not.toBeNull();
    expect(content?.parentElement).toBe(lookupAside);

    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(screen.getByText("רֵאשִׁית")).toBeDefined();
      expect(screen.getByText("Hebrew")).toBeDefined();
      expect(screen.getByText("H7225")).toBeDefined();
      expect(screen.getByText("rêʼshîyth")).toBeDefined();
      expect(screen.getByText(/first, beginning, best, chief/i)).toBeDefined();
      expect(screen.getByText(/FreeDictionaryAPI \(Wiktionary\) \/ Sefaria/i)).toBeDefined();
    });

    const toggleBtn = screen.getByRole("button", { name: /show examples/i });
    fireEvent.click(toggleBtn);

    await waitFor(() => {
      expect(screen.getByText(/בְּרֵאשִׁית בָּרָא אֱלֹהִים/i)).toBeDefined();
      expect(screen.getByText(/Genesis 1:1/i)).toBeDefined();
    });
  });

  it("renders unavailable message when no words or definitions are returned", async () => {
    vi.spyOn(originalLookupModule, "analyzeOriginal").mockResolvedValue({
      text: "...",
      words: []
    });

    render(
      <OriginalLookupPopover
        text="..."
        anchor={{ top: 120, left: 150 }}
        onClose={() => undefined}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/Lookup unavailable\. No definitions found\./i)).toBeDefined();
    });
  });
});

