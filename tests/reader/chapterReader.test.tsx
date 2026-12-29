import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChapterReader } from "../../components/reader/ChapterReader";

describe("ChapterReader", () => {
  it("says so when a translation lacks the chapter", () => {
    render(<ChapterReader chapter={null} showHeadings onFootnote={vi.fn()} />);
    expect(screen.getByText("This chapter is not available in this translation.")).toBeDefined();
  });
});
