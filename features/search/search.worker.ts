import { searchIndex, type SearchIndex } from "./searchIndex";

interface SearchTranslation {
  id: string;
  bookCodes: string[];
}

type WorkerRequest =
  | { type: "preload"; translationId: string; baseUrl: string }
  | {
      type: "search";
      requestId: number;
      query: string;
      translations: SearchTranslation[];
      baseUrl: string;
    }
  | { type: "cancel"; requestId: number };

type WorkerResponse =
  | {
      type: "results";
      requestId: number;
      translationId: string;
      results: ReturnType<typeof searchIndex>["results"];
      fetchMs: number;
      parseMs: number;
      searchMs: number;
      vocabularyEntriesScanned: number;
      candidateCount: number;
    }
  | {
      type: "error";
      requestId: number;
      translationId: string;
      message: string;
    }
  | { type: "complete"; requestId: number; elapsedMs: number };

interface LoadedIndex {
  index: SearchIndex;
  fetchMs: number;
  parseMs: number;
}

let cachedTranslationId: string | undefined;
let cachedIndex: LoadedIndex | undefined;
let activeRequestId = 0;
let workQueue = Promise.resolve();

async function loadSearchIndex(
  translationId: string,
  baseUrl: string
): Promise<LoadedIndex> {
  if (cachedTranslationId === translationId && cachedIndex) {
    return { index: cachedIndex.index, fetchMs: 0, parseMs: 0 };
  }

  cachedTranslationId = undefined;
  cachedIndex = undefined;

  const fetchStartedAt = performance.now();
  const response = await fetch(`${baseUrl}data/search/${translationId}.json`);
  if (!response.ok) {
    throw new Error(`Index request returned HTTP ${response.status}`);
  }
  const text = await response.text();
  const fetchedAt = performance.now();
  const index = JSON.parse(text) as SearchIndex;
  const parsedAt = performance.now();

  if (index.translationId !== translationId || !index.postings || !index.verses) {
    throw new Error("Search index has an invalid format");
  }

  const loaded = {
    index,
    fetchMs: fetchedAt - fetchStartedAt,
    parseMs: parsedAt - fetchedAt
  };
  cachedTranslationId = translationId;
  cachedIndex = loaded;
  return loaded;
}

function postMessage(message: WorkerResponse): void {
  self.postMessage(message);
}

async function runSearch(
  request: Extract<WorkerRequest, { type: "search" }>
): Promise<void> {
  const startedAt = performance.now();
  for (const translation of request.translations) {
    if (request.requestId !== activeRequestId) return;

    try {
      const loaded = await loadSearchIndex(translation.id, request.baseUrl);
      if (request.requestId !== activeRequestId) return;

      const searchStartedAt = performance.now();
      const result = searchIndex(loaded.index, request.query, translation.bookCodes);
      const searchMs = performance.now() - searchStartedAt;
      postMessage({
        type: "results",
        requestId: request.requestId,
        translationId: translation.id,
        results: result.results,
        fetchMs: loaded.fetchMs,
        parseMs: loaded.parseMs,
        searchMs,
        vocabularyEntriesScanned: result.vocabularyEntriesScanned,
        candidateCount: result.candidateCount
      });
    } catch (error) {
      postMessage({
        type: "error",
        requestId: request.requestId,
        translationId: translation.id,
        message: error instanceof Error ? error.message : String(error)
      });
    }
  }

  if (request.requestId === activeRequestId) {
    postMessage({
      type: "complete",
      requestId: request.requestId,
      elapsedMs: performance.now() - startedAt
    });
  }
}

self.addEventListener("message", (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  if (request.type === "cancel") {
    if (activeRequestId === request.requestId) activeRequestId = -1;
    return;
  }

  if (request.type === "search") {
    activeRequestId = request.requestId;
    workQueue = workQueue.then(() => runSearch(request));
    return;
  }

  workQueue = workQueue.then(async () => {
    try {
      await loadSearchIndex(request.translationId, request.baseUrl);
    } catch (error) {
      console.warn(
        `[search] Could not prefetch ${request.translationId}:`,
        error
      );
    }
  });
});
