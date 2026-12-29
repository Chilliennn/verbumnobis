import type { Chapter } from "../../lib/bible/repository";
import { Verse } from "./Verse";

interface ChapterReaderProps {
  chapter: Chapter | null;
  bookName: string;
  chapterNumber: number;
  showHeadings: boolean;
  searchQuery?: string;
  onFootnote: (text: string) => void;
  verseFilter?: { start: number; end: number } | null;
}

export function ChapterReader({
  chapter,
  bookName,
  chapterNumber,
  showHeadings,
  searchQuery,
  onFootnote,
  verseFilter
}: ChapterReaderProps) {
  if (!chapter) {
    return (
      <article className="chapter-reader">
        <h1 className="chapter-reader-title">{bookName} {chapterNumber}</h1>
        <p className="empty-chapter">
          This chapter is not available in this translation yet.
        </p>
      </article>
    );
  }

  let filteredVerses = chapter.verses;

  if (verseFilter) {
    filteredVerses = filteredVerses.filter(
      (verse) =>
        verse.verse >= verseFilter.start && verse.verse <= verseFilter.end
    );
  }

  const query = searchQuery?.trim().toLowerCase();

  const verses = query
    ? filteredVerses.filter((verse) =>
        verse.text.toLowerCase().includes(query)
      )
    : filteredVerses;

  return (
    <article className="chapter-reader">
      <h1 className="chapter-reader-title">{bookName} {chapterNumber}</h1>
      {query && (
        <div className="search-result">
          <strong>{verses.length}</strong> matching verse
          {verses.length === 1 ? "" : "s"} for &ldquo;{searchQuery?.trim()}&rdquo;
        </div>
      )}

      {verses.map((verse) => (
        <div key={verse.verse}>
          {showHeadings && verse.heading && (
            <h2 className="section-heading">{verse.heading}</h2>
          )}

          <Verse verse={verse} onFootnote={onFootnote} />
        </div>
      ))}
    </article>
  );
}
