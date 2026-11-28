import type { Verse as VerseData } from "../../lib/bible/repository";

interface VerseProps {
  verse: VerseData;
  onFootnote?: (text: string) => void;
}

const HEBREW_RE = /[\u0590-\u05FF]/;

export function Verse({ verse, onFootnote }: VerseProps) {
  const isRtl = HEBREW_RE.test(verse.text);

  return (
    <div
      className={isRtl ? "verse verse-rtl" : "verse"}
      dir={isRtl ? "rtl" : undefined}
      data-verse={verse.verse}
    >
      <span className="verse-number">{verse.verse}</span>

      <span className="verse-text">
        {verse.text}

        {verse.footnotes.length > 0 && (
          <button
            className="footnote-button"
            onClick={() => onFootnote?.(verse.footnotes.join("\n\n"))}
            aria-label={`Footnote for verse ${verse.verse}`}
          >
            *
          </button>
        )}
      </span>
    </div>
  );
}
