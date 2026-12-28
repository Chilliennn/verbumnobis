import { describe, expect, it } from "vitest";
import { searchIndex, type SearchIndex } from "../../features/search/searchIndex";

const index: SearchIndex = {
  version: 1,
  translationId: "test",
  verses: [
    { bookCode: "GEN", chapter: 1, verse: 1, text: "In the beginning", translationId: "test" },
    { bookCode: "GEN", chapter: 1, verse: 2, text: "The beginning was good", translationId: "test" },
    { bookCode: "JHN", chapter: 1, verse: 1, text: "In the beginning was the Word", translationId: "test" }
  ],
  postings: {
    in: [0, 2],
    the: [0, 1, 2],
    beginning: [0, 1, 2],
    was: [1, 2],
    good: [1],
    word: [2]
  }
};

describe("searchIndex", () => {
  it("preserves phrase matching and limits results to available books", () => {
    const result = searchIndex(index, "BEGINNING was", ["JHN"]);

    expect(result.results).toEqual([
      {
        bookCode: "JHN",
        chapter: 1,
        verse: 1,
        text: "In the beginning was the Word",
        translationId: "test"
      }
    ]);
  });

  it("retains substring matching inside indexed tokens", () => {
    const result = searchIndex(index, "begin", ["GEN", "JHN"]);

    expect(result.results.map((verse) => verse.verse)).toEqual([1, 2, 1]);
  });

  it("scans the vocabulary once regardless of query token count", () => {
    const result = searchIndex(index, "beginning was", ["GEN", "JHN"]);

    expect(result.vocabularyEntriesScanned).toBe(Object.keys(index.postings).length);
    expect(result.candidateCount).toBe(2);
  });

  it("returns no results for queries without searchable tokens", () => {
    expect(searchIndex(index, "!!!", ["GEN"]).results).toEqual([]);
  });
});
