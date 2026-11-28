import { useEffect, useRef, useState } from "react";
import {
  analyzeOriginal,
  loadOriginalExamples,
  type OriginalLookup,
  type OriginalWord
} from "../../features/original/originalLookup";

interface OriginalLookupPopoverProps {
  text: string;
  anchor: { top: number; left: number };
  onClose: () => void;
}

const LANGUAGE_LABELS: Record<OriginalWord["language"], string> = {
  greek: "Greek",
  hebrew: "Hebrew",
  aramaic: "Aramaic"
};

export function OriginalLookupPopover({ text, anchor, onClose }: OriginalLookupPopoverProps) {
  const maxDialogHeight = Math.min(520, Math.max(0, window.innerHeight - 24));
  const dialogTop = Math.max(
    12,
    Math.min(anchor.top + 10, window.innerHeight - maxDialogHeight - 12)
  );
  const [lookup, setLookup] = useState<OriginalLookup | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedWord, setExpandedWord] = useState<string | null>(null);
  const [exampleLoading, setExampleLoading] = useState(false);
  const preloadedText = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLookup(null);
    setExpandedWord(null);
    setExampleLoading(false);
    analyzeOriginal(text)
      .then((result) => {
        if (!cancelled) setLookup(result);
      })
      .catch(() => {
        if (!cancelled) setLookup(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [text]);

  useEffect(() => {
    if (!lookup || preloadedText.current === lookup.text || lookup.words.length === 0) return;

    preloadedText.current = lookup.text;
    let cancelled = false;
    setExampleLoading(true);
    Promise.all(lookup.words.map((word) => loadOriginalExamples(word)))
      .then((words) => {
        if (cancelled) return;
        setLookup((current) => current?.text === lookup.text ? { ...current, words } : current);
      })
      .finally(() => {
        if (!cancelled) setExampleLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [lookup]);

  function toggleExamples(word: OriginalWord) {
    if (!lookup) return;
    if (expandedWord === word.surface) {
      setExpandedWord(null);
      return;
    }
    setExpandedWord(word.surface);
  }

  return (
    <aside
      className="original-lookup"
      style={{ top: dialogTop, left: Math.max(12, Math.min(anchor.left, window.innerWidth - 372)) }}
      role="dialog"
      aria-label="Original text lookup"
    >
      <button
        className="original-lookup-close"
        type="button"
        onClick={onClose}
        aria-label="Close original lookup"
      >
        &times;
      </button>
      <div className="original-lookup-content">
        {loading ? (
          <p className="original-lookup-status">Reading selected text...</p>
        ) : lookup && lookup.words.length > 0 ? (
          <>
            <div className="original-lookup-selection">{lookup.text}</div>
            <div className="original-lookup-words">
              {lookup.words.map((word, index) => (
                <section className="original-word" key={`${word.surface}-${index}`}>
                  <div className="original-word-heading">
                    <strong>{word.isInflected && word.lemma ? word.lemma : word.surface}</strong>
                    <span className="original-word-badges">
                      <span className="original-word-lang">{LANGUAGE_LABELS[word.language]}</span>
                      {word.strongNumber && (
                        <span className="original-word-strong">{word.strongNumber}</span>
                      )}
                    </span>
                  </div>
                  {(word.transliteration || word.pronunciation) && (
                    <div className="original-word-pronunciation">
                      {word.transliteration && <span>{word.transliteration}</span>}
                      {word.transliteration && word.pronunciation && <span> · </span>}
                      {word.pronunciation && <span>[{word.pronunciation}]</span>}
                    </div>
                  )}
                  <div className="original-word-reading">
                    {word.isInflected && (
                      <div className="original-inflection-info">
                        <span className="original-word-form">Form: <em>{word.surface}</em></span>
                        {word.inflection && <span className="original-word-inflection"> ({word.inflection})</span>}
                      </div>
                    )}
                    <div className="original-word-grammar">
                      <span className="original-word-pos">{word.partOfSpeech}</span>
                      {word.forms && word.forms.length > 0 && (
                        <span className="original-word-parts"> · {word.forms.join(", ")}</span>
                      )}
                    </div>
                  </div>
                  <div className="original-word-definitions">
                    {word.definitions.length > 0 ? (
                      <ul className="original-definition-list">
                        {word.definitions.map((def, di) => (
                          <li key={di}>{def}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="original-word-no-def">No definition found</p>
                    )}
                  </div>
                  {word.examples.length > 0 && (
                    <button
                      className="original-example-toggle"
                      type="button"
                      onClick={() => toggleExamples(word)}
                    >
                      {exampleLoading && expandedWord === word.surface
                        ? "Loading examples..."
                        : expandedWord === word.surface
                        ? "Hide examples"
                        : "Show examples"}
                    </button>
                  )}
                  {expandedWord === word.surface && word.examples.length > 0 && (
                    <div className="original-examples">
                      {word.examples.map((example, ei) => (
                        <p key={ei}>
                          <span className="original-example-quote">{example.original}</span>
                          {example.reference && (
                            <>
                              <br />
                              <small className="original-example-ref">&mdash; {example.reference}</small>
                            </>
                          )}
                          {example.english && (
                            <>
                              <br />
                              <span className="original-example-trans">{example.english}</span>
                            </>
                          )}
                        </p>
                      ))}
                    </div>
                  )}
                </section>
              ))}
            </div>
            <small className="original-lookup-attribution">
              Definitions: FreeDictionaryAPI (Wiktionary) / Sefaria (BDB, Strong&apos;s, Jastrow).
            </small>
          </>
        ) : (
          <p className="original-lookup-status">Lookup unavailable. No definitions found.</p>
        )}
      </div>
    </aside>
  );
}

