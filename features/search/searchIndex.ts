export interface SearchResultItem {
  bookCode: string;
  chapter: number;
  verse: number;
  text: string;
  translationId?: string;
}

export interface SearchIndexVerse {
  bookCode: string;
  chapter: number;
  verse: number;
  text: string;
}

export interface SearchIndex {
  version: number;
  translationId: string;
  verses: SearchIndexVerse[];
  postings: Record<string, number[]>;
}

export interface SearchIndexResult {
  results: SearchResultItem[];
  vocabularyEntriesScanned: number;
  candidateCount: number;
}

function normalizeSearchText(text: string): string {
  return text.normalize("NFKC").toLowerCase();
}

function getSearchTokens(text: string): string[] {
  return [...new Set(normalizeSearchText(text).match(/[\p{L}\p{N}]+/gu) ?? [])];
}

export function searchIndex(
  index: SearchIndex,
  query: string,
  bookCodes: readonly string[]
): SearchIndexResult {
  const normalized = normalizeSearchText(query);
  const queryTokens = getSearchTokens(normalized);
  if (queryTokens.length === 0) {
    return { results: [], vocabularyEntriesScanned: 0, candidateCount: 0 };
  }

  const tokenCandidates = queryTokens.map(() => new Set<number>());
  const vocabulary = Object.keys(index.postings);
  for (const token of vocabulary) {
    const matchingQueryTokens: number[] = [];
    for (let i = 0; i < queryTokens.length; i++) {
      if (token.includes(queryTokens[i])) matchingQueryTokens.push(i);
    }

    if (matchingQueryTokens.length === 0) continue;
    for (const verseId of index.postings[token]) {
      for (const tokenIndex of matchingQueryTokens) {
        tokenCandidates[tokenIndex].add(verseId);
      }
    }
  }

  const candidateIds = tokenCandidates[0];
  for (let i = 1; i < tokenCandidates.length; i++) {
    for (const verseId of candidateIds) {
      if (!tokenCandidates[i].has(verseId)) candidateIds.delete(verseId);
    }
  }

  const availableBooks = new Set(bookCodes);
  const results = [...candidateIds]
    .sort((left, right) => left - right)
    .map((id) => index.verses[id])
    .filter((verse) =>
      availableBooks.has(verse.bookCode) &&
      normalizeSearchText(verse.text).includes(normalized)
    )
    .slice(0, 200)
    .map((verse) => ({ ...verse, translationId: index.translationId }));

  return {
    results,
    vocabularyEntriesScanned: vocabulary.length,
    candidateCount: candidateIds.size
  };
}
