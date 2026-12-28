import type { SearchResultItem } from "./searchIndex";

export interface SearchTranslationRequest {
  id: string;
  bookCodes: string[];
}

export type SearchWorkerEvent =
  | {
      type: "results";
      requestId: number;
      translationId: string;
      results: SearchResultItem[];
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

type SearchWorkerRequest =
  | { type: "preload"; translationId: string; baseUrl: string }
  | {
      type: "search";
      requestId: number;
      query: string;
      translations: SearchTranslationRequest[];
      baseUrl: string;
    }
  | { type: "cancel"; requestId: number };

type EventHandler = (event: SearchWorkerEvent) => void;

let searchWorker: Worker | undefined;
const handlers = new Map<number, EventHandler>();

function getWorker(): Worker {
  if (searchWorker) return searchWorker;

  const worker = new Worker(new URL("./search.worker.ts", import.meta.url), {
    type: "module"
  });
  worker.addEventListener("message", (event: MessageEvent<SearchWorkerEvent>) => {
    const handler = handlers.get(event.data.requestId);
    if (!handler) return;
    handler(event.data);
    if (event.data.type === "complete") handlers.delete(event.data.requestId);
  });
  worker.addEventListener("error", (event) => {
    const message = event.message || "Search worker stopped unexpectedly";
    for (const [requestId, handler] of handlers) {
      handler({
        type: "error",
        requestId,
        translationId: "search",
        message
      });
      handler({ type: "complete", requestId, elapsedMs: 0 });
    }
    handlers.clear();
    worker.terminate();
    searchWorker = undefined;
  });
  searchWorker = worker;
  return worker;
}

export function preloadSearchIndex(translationId: string, baseUrl: string): void {
  const request: SearchWorkerRequest = {
    type: "preload",
    translationId,
    baseUrl
  };
  getWorker().postMessage(request);
}

export function startSearch(
  requestId: number,
  query: string,
  translations: SearchTranslationRequest[],
  baseUrl: string,
  onEvent: EventHandler
): void {
  handlers.set(requestId, onEvent);
  const request: SearchWorkerRequest = {
    type: "search",
    requestId,
    query,
    translations,
    baseUrl
  };
  getWorker().postMessage(request);
}

export function cancelSearch(requestId: number): void {
  handlers.delete(requestId);
  searchWorker?.postMessage({ type: "cancel", requestId } satisfies SearchWorkerRequest);
}
