import { useRef, useState, useCallback, useEffect } from "react";
import type { ReaderState, PanelState } from "../../features/reader/readerTypes";
import { parseSearchQuery, parseReference, extractLanguageModifiers } from "../../features/references/parser";
import { getBookName, getBookLanguageName } from "../../lib/data/book_names";
import { translations as supportedTranslations } from "../../lib/data/translations";
import type { Book, Translation } from "../../lib/bible/repository";
import {
  getTopicPassages,
  parseTopicCommandTranslationIds,
  parseTopicCommandQuery,
  suggestTopicCommands,
  type TopicCommand
} from "./topicCommands";
import type { SearchResultItem } from "./searchIndex";
import {
  cancelSearch as cancelSearchWorker,
  preloadSearchIndex as preloadSearchIndexWorker,
  startSearch
} from "./searchWorkerClient";

export type { SearchResultItem } from "./searchIndex";

export function useSearch(
  reader: ReaderState,
  setReader: React.Dispatch<React.SetStateAction<ReaderState>>,
  availability: Record<string, string[]>,
  books: Book[],
  translations: Translation[]
) {
  const [search, setSearchState] = useState(reader.search ?? "");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [topicCommandSuggestions, setTopicCommandSuggestions] = useState<TopicCommand[]>([]);
  const [searchEmpty, setSearchEmpty] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchErrors, setSearchErrors] = useState<string[]>([]);
  const searchDropdownRef = useRef<HTMLDivElement>(null);
  const searchRequest = useRef(0);

  const preloadSearchIndex = useCallback((translationId: string) => {
    preloadSearchIndexWorker(translationId, import.meta.env.BASE_URL);
  }, []);

  const setSearch = useCallback((value: string) => {
    const requestId = searchRequest.current;
    searchRequest.current++;
    cancelSearchWorker(requestId);
    setSearchState(value);
    setTopicCommandSuggestions(suggestTopicCommands(value));
    setSearchEmpty(false);
    setSearchLoading(false);
    setSearchErrors([]);
    setSearchResults([]);
  }, []);

  function dismissSearch() {
    const requestId = searchRequest.current;
    searchRequest.current++;
    cancelSearchWorker(requestId);
    setSearchResults([]);
    setTopicCommandSuggestions([]);
    setSearchEmpty(false);
    setSearchLoading(false);
    setSearchErrors([]);
  }

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      const target = event.target as HTMLElement;
      if (!searchDropdownRef.current?.contains(target) && !target.closest(".global-search")) {
        dismissSearch();
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") dismissSearch();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function getAvailableBooks(translationId: string): Book[] {
    const availableCodes = availability[translationId];
    if (!availableCodes) {
      return books;
    }
    const availableSet = new Set(availableCodes);
    return books.filter((item) => availableSet.has(item.code));
  }

  const navigateToTopicCommand = useCallback((
    command: TopicCommand,
    translationIds?: readonly string[]
  ) => {
    const passages = getTopicPassages(command);
    const firstPassage = passages[0];
    if (!firstPassage) {
      throw new Error(`Topic command ${command.slug} has no Scripture references`);
    }

    const selectedTranslationIds = translationIds ?? parseTopicCommandTranslationIds(search) ?? [];
    const [leftTranslationId, rightTranslationId] = selectedTranslationIds.length === 2
      ? selectedTranslationIds
      : [selectedTranslationIds[0], selectedTranslationIds[0]];

    setReader((state) => ({
      ...state,
      search,
      parallel: true,
      left: {
        ...state.left,
        ...firstPassage,
        translationId: leftTranslationId ?? state.left.translationId,
        passages
      },
      right: {
        ...state.right,
        ...firstPassage,
        translationId: rightTranslationId ?? state.right.translationId,
        passages
      }
    }));
    setSearchResults([]);
    setTopicCommandSuggestions([]);
    setSearchEmpty(false);
    setSearchQuery("");
  }, [search, setReader]);

  const submitSearch = useCallback(async (): Promise<boolean> => {
    const previousRequestId = searchRequest.current;
    const request = ++searchRequest.current;
    cancelSearchWorker(previousRequestId);
    setSearchResults([]);
    setTopicCommandSuggestions([]);
    setSearchEmpty(false);
    setSearchLoading(false);
    setSearchErrors([]);

    const trimmed = search.trim();
    if (!trimmed) {
      setSearchQuery("");
      setSearchResults([]);
      return false;
    }

    const parsedCommand = parseTopicCommandQuery(trimmed);
    if (parsedCommand) {
      navigateToTopicCommand(parsedCommand.command, parsedCommand.translationIds);
      return true;
    }

    if (trimmed.startsWith("/")) {
      const suggestions = suggestTopicCommands(trimmed);
      setTopicCommandSuggestions(suggestions);
      setSearchEmpty(suggestions.length === 0);
      setSearchQuery("");
      return false;
    }

    const topicSuggestions = suggestTopicCommands(trimmed);
    setTopicCommandSuggestions(topicSuggestions);

    const results = parseSearchQuery(trimmed);
    if (results.length > 0) {
      setTopicCommandSuggestions([]);
      const passages = results.map((result) => ({
        bookCode: result.panel.bookCode,
        chapter: result.panel.chapter,
        verseFilter: result.verse === undefined ? undefined : {
          start: result.verse,
          end: result.verseEnd ?? result.verse
        }
      }));

      const explicitTranslationId = results.find((result) => result.translationId)?.translationId;
      const rightTranslationId = results.find((result) => result.rightTranslationId)?.rightTranslationId;

      setReader((state) => ({
        ...state,
        search: trimmed,
        parallel: rightTranslationId ? true : explicitTranslationId ? false : state.parallel,
        left: {
          ...passages[0],
          translationId: explicitTranslationId ?? state.left.translationId,
          passages
        },
        right: {
          ...passages[0],
          translationId: rightTranslationId ?? state.right.translationId,
          passages
        }
      }));

      setSearchResults([]);
      setSearchEmpty(false);
      setSearchQuery("");
      return true;
    }

    const referenceResult = parseReference(trimmed);
    if (referenceResult) {
      setTopicCommandSuggestions([]);
      const verseFilter =
        referenceResult.verse !== undefined
          ? { start: referenceResult.verse, end: referenceResult.verse }
          : undefined;

      setReader((state) => {
        const leftTranslationId = referenceResult.translationId ?? state.left.translationId;
        const rightTranslationId = referenceResult.rightTranslationId
          ?? (referenceResult.translationId
            ? (referenceResult.translationId === "catholic_org" ? "sigao" : "catholic_org")
            : state.right.translationId);

        const baseLeft: PanelState = {
          translationId: leftTranslationId,
          bookCode: referenceResult.panel.bookCode,
          chapter: referenceResult.panel.chapter
        };
        const nextLeft = verseFilter
          ? { ...baseLeft, verseFilter }
          : { ...baseLeft, verseFilter: undefined };

        const baseRight: PanelState = {
          translationId: rightTranslationId,
          bookCode: referenceResult.panel.bookCode,
          chapter: referenceResult.panel.chapter
        };
        const nextRight = verseFilter
          ? { ...baseRight, verseFilter }
          : { ...baseRight, verseFilter: undefined };

        return {
          ...state,
          search: trimmed,
          parallel: referenceResult.rightTranslationId
            ? true
            : referenceResult.translationId
              ? false
              : state.parallel,
          left: nextLeft,
          right: nextRight
        };
      });

      setSearchResults([]);
      setSearchEmpty(false);
      setSearchQuery("");
      return true;
    }

    const { reference: textQuery, translationId } = extractLanguageModifiers(trimmed);
    if (!textQuery) return false;

    const searchTranslations = translationId
      ? supportedTranslations.filter((translation) => translation.id === translationId)
      : supportedTranslations;
    const orderedTranslations = [
      ...searchTranslations.filter((translation) => translation.id === reader.left.translationId),
      ...searchTranslations.filter((translation) => translation.id !== reader.left.translationId)
    ];

    setSearchLoading(true);
    let resultCount = 0;
    let errorCount = 0;
    startSearch(
      request,
      textQuery,
      orderedTranslations.map((translation) => ({
        id: translation.id,
        bookCodes: getAvailableBooks(translation.id).map((book) => book.code)
      })),
      import.meta.env.BASE_URL,
      (event) => {
        if (event.requestId !== searchRequest.current) return;
        if (event.type === "results") {
          resultCount += event.results.length;
          setSearchResults((current) => [...current, ...event.results]);
          if (import.meta.env.DEV) {
            console.info(
              `[search-performance] ${event.translationId}: fetch ${event.fetchMs.toFixed(1)} ms; ` +
              `parse ${event.parseMs.toFixed(1)} ms; match ${event.searchMs.toFixed(1)} ms; ` +
              `${event.vocabularyEntriesScanned} tokens scanned; ${event.candidateCount} candidates`
            );
          }
        } else if (event.type === "error") {
          errorCount++;
          setSearchErrors((current) => [
            ...current,
            `${event.translationId}: ${event.message}`
          ]);
        } else {
          setSearchLoading(false);
          setSearchEmpty(
            resultCount === 0 &&
            errorCount === 0 &&
            topicSuggestions.length === 0
          );
          if (import.meta.env.DEV) {
            console.info(
              `[search-performance] completed in ${event.elapsedMs.toFixed(1)} ms`
            );
          }
        }
      }
    );
    setSearchQuery("");
    return false;
  }, [search, setReader, availability, books, translations, navigateToTopicCommand, reader.left.translationId]);

  function clearSearch() {
    dismissSearch();
    setSearch("");
    setReader((state) => ({ ...state, search: "" }));
    setSearchQuery("");
    setSearchResults([]);
    setSearchEmpty(false);
  }

  function navigateToResult(result: SearchResultItem) {
    const requestId = searchRequest.current;
    searchRequest.current++;
    cancelSearchWorker(requestId);
    setReader((state) => ({
      ...state,
      search,
      left: {
        translationId: result.translationId ?? state.left.translationId,
        bookCode: result.bookCode,
        chapter: result.chapter,
        verseFilter: { start: result.verse, end: result.verse }
      },
      right: {
        translationId: state.right.translationId,
        bookCode: result.bookCode,
        chapter: result.chapter,
        verseFilter: { start: result.verse, end: result.verse }
      }
    }));
    setSearchLoading(false);
    setSearchResults([]);
    setSearchQuery("");
  }

  return {
    search,
    setSearch,
    searchQuery,
    setSearchQuery,
    searchResults,
    topicCommandSuggestions,
    searchEmpty,
    searchLoading,
    searchErrors,
    searchDropdownRef,
    dismissSearch,
    submitSearch,
    clearSearch,
    navigateToResult,
    navigateToTopicCommand,
    preloadSearchIndex,
    getBookName: (bookCode: string, translationId?: string) => {
      const translation = translations.find((t) => t.id === translationId);
      const language = translation ? getBookLanguageName(translation.language) : "en";
      return getBookName(bookCode, language);
    },
    getTranslationName: (translationId?: string) => {
      return supportedTranslations.find((translation) => translation.id === translationId)?.name;
    }
  };
}
