import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSearch } from "../../features/search/useSearch";
import type { ReaderState } from "../../features/reader/readerTypes";
import { DEFAULT_READER_STATE } from "../../features/reader/readerStore";
import type { Book, Translation } from "../../lib/bible/repository";

const mockBooks: Book[] = [
  { code: "GEN", name: "Genesis", testament: "OT", chapters: 50 },
  { code: "JHN", name: "John", testament: "NT", chapters: 21 }
];

const mockTranslations: Translation[] = [
  {
    id: "catholic_org",
    name: "New Jerusalem Bible",
    language: "en",
    languageName: "English",
    direction: "ltr",
    hasHeadings: false,
    hasFootnotes: false
  },
  {
    id: "muling",
    name: "牧灵圣经",
    language: "zh-Hans",
    languageName: "简体中文",
    direction: "ltr",
    hasHeadings: true,
    hasFootnotes: true
  },
  {
    id: "vulgate",
    name: "Biblia Sacra Vulgata",
    language: "la",
    languageName: "Latin",
    direction: "ltr",
    hasHeadings: false,
    hasFootnotes: false
  }
];

const mockAvailability: Record<string, string[]> = {
  catholic_org: ["GEN", "JHN"],
  vulgate: ["GEN", "JHN"]
};

describe("useSearch panel rendering logic", () => {
  it("shows only the explicitly referenced translation", async () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("John 3:16 @muling");
    });

    await act(async () => {
      await result.current.submitSearch();
    });

    expect(currentState.parallel).toBe(false);
    expect(currentState.left.translationId).toBe("muling");
  });

  it("renders English in left panel and Latin in right panel for 'gen 1 /eng lat'", async () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("gen 1 /eng lat");
    });

    let handled = false;
    await act(async () => {
      handled = await result.current.submitSearch();
    });

    expect(handled).toBe(true);
    expect(currentState.parallel).toBe(true);
    expect(currentState.left.translationId).toBe("catholic_org"); // Left must be eng
    expect(currentState.left.bookCode).toBe("GEN");
    expect(currentState.left.chapter).toBe(1);
    expect(currentState.right.translationId).toBe("vulgate"); // Right must be lat
    expect(currentState.right.bookCode).toBe("GEN");
    expect(currentState.right.chapter).toBe(1);
  });

  it("renders Latin in left panel and English in right panel for 'gen 1 /lat eng'", async () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("gen 1 /lat eng");
    });

    let handled = false;
    await act(async () => {
      handled = await result.current.submitSearch();
    });

    expect(handled).toBe(true);
    expect(currentState.parallel).toBe(true);
    expect(currentState.left.translationId).toBe("vulgate"); // Left is lat
    expect(currentState.right.translationId).toBe("catholic_org"); // Right is eng
  });

  it("renders John 6:35 and John 6:38 passages for search 'John 6:35, 38'", async () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("John 6:35, 38");
    });

    let handled = false;
    await act(async () => {
      handled = await result.current.submitSearch();
    });

    expect(handled).toBe(true);
    expect(currentState.left.passages).toBeDefined();
    expect(currentState.left.passages).toHaveLength(2);
    expect(currentState.left.passages![0]).toEqual({
      bookCode: "JHN",
      chapter: 6,
      verseFilter: { start: 35, end: 35 }
    });
    expect(currentState.left.passages![1]).toEqual({
      bookCode: "JHN",
      chapter: 6,
      verseFilter: { start: 38, end: 38 }
    });
  });

  it("renders whole chapter when number ends with ':' in 'John 6:35, 7:'", async () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("John 6:35, 7:");
    });

    let handled = false;
    await act(async () => {
      handled = await result.current.submitSearch();
    });

    expect(handled).toBe(true);
    expect(currentState.left.passages).toBeDefined();
    expect(currentState.left.passages).toHaveLength(2);
    expect(currentState.left.passages![0]).toEqual({
      bookCode: "JHN",
      chapter: 6,
      verseFilter: { start: 35, end: 35 }
    });
    expect(currentState.left.passages![1]).toEqual({
      bookCode: "JHN",
      chapter: 7,
      verseFilter: undefined
    });
  });

  it("opens a correct topic command directly without showing a result row", async () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("/eucharist");
    });

    let handled = false;
    await act(async () => {
      handled = await result.current.submitSearch();
    });

    expect(handled).toBe(true);
    expect(currentState.parallel).toBe(true);
    expect(currentState.left.translationId).toBe("catholic_org");
    expect(currentState.right.translationId).toBe("sigao");
    expect(currentState.search).toBe("/eucharist");
    expect(currentState.left.bookCode).toBe("JHN");
    expect(currentState.left.chapter).toBe(6);
    expect(currentState.left.passages).toHaveLength(3);
    expect(currentState.right.passages).toEqual(currentState.left.passages);
    expect(result.current.topicCommandSuggestions).toEqual([]);
  });

  it("accepts translation shortcuts after a command without an extra modifier slash", async () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("/eucharist eng sigao");
    });

    let handled = false;
    await act(async () => {
      handled = await result.current.submitSearch();
    });

    expect(handled).toBe(true);
    expect(currentState.left.translationId).toBe("catholic_org");
    expect(currentState.right.translationId).toBe("sigao");
    expect(currentState.left.passages).toEqual(currentState.right.passages);
  });

  it("opens a natural topic phrase without requiring slash or hyphens", async () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("holy mass eng sigao");
    });

    let handled = false;
    await act(async () => {
      handled = await result.current.submitSearch();
    });

    expect(handled).toBe(true);
    expect(currentState.left.translationId).toBe("catholic_org");
    expect(currentState.right.translationId).toBe("sigao");
    expect(currentState.left.passages).toHaveLength(26);
  });

  it("suggests the Ten Commandments while typing the short prefix ten", () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("ten");
    });

    expect(result.current.topicCommandSuggestions.map((command) => command.slug))
      .toContain("/10-commandments");
  });

  it("opens a Catholic Chinese topic phrase directly", async () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("圣体圣事");
    });

    let handled = false;
    await act(async () => {
      handled = await result.current.submitSearch();
    });

    expect(handled).toBe(true);
    expect(currentState.left.bookCode).toBe("JHN");
    expect(currentState.left.passages).toHaveLength(3);
  });

  it("opens the Holy Mass outline with labeled passages from the Introductory Rites to dismissal", async () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("/holy-mass");
    });

    await act(async () => {
      await result.current.submitSearch();
    });

    const passages = currentState.left.passages ?? [];
    const labels = passages.map((passage) => passage.label);
    expect(labels).toContain("Greeting: “The grace of our Lord Jesus Christ”");
    expect(labels).toContain("Kyrie: “Lord, have mercy”");
    expect(labels).toContain("Sanctus: “Holy, Holy, Holy”");
    expect(labels).toContain("Doxology: all things are from and through God");
    expect(labels).toContain("Agnus Dei: “Lamb of God”");
    expect(labels).toContain("Communion: invited to the Lamb's supper");
    expect(labels.at(-1)).toBe("Dismissal and mission");
  });

  it("offers similar commands for misspelled slash commands", async () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("/holy-mas");
    });

    await act(async () => {
      await result.current.submitSearch();
    });

    expect(result.current.topicCommandSuggestions.map((command) => command.slug))
      .toContain("/holy-mass");
    expect(result.current.searchResults).toEqual([]);
  });

  it("keeps translation shortcuts when selecting a suggested command", async () => {
    let currentState: ReaderState = { ...DEFAULT_READER_STATE };
    const setReader = (action: React.SetStateAction<ReaderState>) => {
      currentState = typeof action === "function" ? action(currentState) : action;
    };

    const { result } = renderHook(() =>
      useSearch(currentState, setReader, mockAvailability, mockBooks, mockTranslations)
    );

    act(() => {
      result.current.setSearch("/eucharis eng sigao");
    });

    await act(async () => {
      await result.current.submitSearch();
    });

    const suggestion = result.current.topicCommandSuggestions[0];
    if (!suggestion) throw new Error("Expected a similar topic command suggestion");

    act(() => {
      result.current.navigateToTopicCommand(suggestion);
    });

    expect(currentState.left.translationId).toBe("catholic_org");
    expect(currentState.right.translationId).toBe("sigao");
  });
});
