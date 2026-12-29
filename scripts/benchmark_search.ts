import { readFile, stat } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { join } from "node:path";
import { searchIndex, type SearchIndex } from "../features/search/searchIndex";

const indexRoot = "public/data/search";
const translationIds = [
  "catholic_org",
  "kjv",
  "sigao",
  "muling",
  "shinkyo",
  "vulgate",
  "original"
];
const query = process.argv[2] ?? "Jesus Christ";
const iterations = 3;

function legacySearch(index: SearchIndex, text: string): number[] {
  const normalized = text.normalize("NFKC").toLowerCase();
  const tokens = [...new Set(normalized.match(/[\p{L}\p{N}]+/gu) ?? [])];
  let candidates: Set<number> | undefined;

  for (const token of tokens) {
    const tokenMatches = Object.entries(index.postings)
      .filter(([indexedToken]) => indexedToken.includes(token))
      .flatMap(([, verseIds]) => verseIds);
    const tokenIds = new Set(tokenMatches);
    candidates = candidates
      ? new Set([...candidates].filter((id) => tokenIds.has(id)))
      : tokenIds;
  }

  return [...(candidates ?? [])]
    .sort((left, right) => left - right)
    .filter((id) =>
      index.verses[id].text.normalize("NFKC").toLowerCase().includes(normalized)
    )
    .slice(0, 200);
}

function median(values: number[]): number {
  return values.sort((left, right) => left - right)[Math.floor(values.length / 2)];
}

async function main(): Promise<void> {
  let totalBytes = 0;
  let totalReadMs = 0;
  let totalParseMs = 0;
  let totalLegacyMs = 0;
  let totalOptimizedMs = 0;

  console.log(`Search benchmark: ${JSON.stringify(query)} (${iterations} runs/index)`);
  console.log("Times are local file-read/parse/query times, not browser network timings.");

  for (const translationId of translationIds) {
    const path = join(indexRoot, `${translationId}.json`);
    const bytes = (await stat(path)).size;
    totalBytes += bytes;
    const readTimes: number[] = [];
    const parseTimes: number[] = [];
    const legacyTimes: number[] = [];
    const optimizedTimes: number[] = [];
    let index: SearchIndex | undefined;

    for (let iteration = 0; iteration < iterations; iteration++) {
      const readStartedAt = performance.now();
      const text = await readFile(path, "utf8");
      readTimes.push(performance.now() - readStartedAt);

      const parseStartedAt = performance.now();
      index = JSON.parse(text) as SearchIndex;
      parseTimes.push(performance.now() - parseStartedAt);

      const legacyStartedAt = performance.now();
      const expected = legacySearch(index, query);
      legacyTimes.push(performance.now() - legacyStartedAt);

      const optimizedStartedAt = performance.now();
      const bookCodes = [...new Set(index.verses.map((verse) => verse.bookCode))];
      const actual = searchIndex(index, query, bookCodes).results;
      optimizedTimes.push(performance.now() - optimizedStartedAt);

      const actualIds = actual.map((verse) =>
        index!.verses.findIndex((candidate) =>
          candidate.bookCode === verse.bookCode &&
          candidate.chapter === verse.chapter &&
          candidate.verse === verse.verse
        )
      );
      if (expected.join(",") !== actualIds.join(",")) {
        throw new Error(`Search result mismatch for ${translationId}`);
      }
    }

    const readMs = median(readTimes);
    const parseMs = median(parseTimes);
    const legacyMs = median(legacyTimes);
    const optimizedMs = median(optimizedTimes);
    totalReadMs += readMs;
    totalParseMs += parseMs;
    totalLegacyMs += legacyMs;
    totalOptimizedMs += optimizedMs;

    console.log(
      `${translationId}: ${(bytes / 1048576).toFixed(2)} MiB | ` +
      `read ${readMs.toFixed(1)} ms | parse ${parseMs.toFixed(1)} ms | ` +
      `legacy ${legacyMs.toFixed(1)} ms | optimized ${optimizedMs.toFixed(1)} ms | ` +
      `speedup ${(legacyMs / Math.max(optimizedMs, 0.01)).toFixed(2)}x`
    );
  }

  console.log(
    `TOTAL ${(totalBytes / 1048576).toFixed(2)} MiB | ` +
    `read ${totalReadMs.toFixed(1)} ms | parse ${totalParseMs.toFixed(1)} ms | ` +
    `legacy query ${totalLegacyMs.toFixed(1)} ms | ` +
    `optimized query ${totalOptimizedMs.toFixed(1)} ms`
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
