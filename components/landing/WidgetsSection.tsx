import { SaintQuoteWidget } from "./SaintQuoteWidget";
import { VerseOfDayWidget } from "./VerseOfDayWidget";
import { BibleQuizWidget } from "./BibleQuizWidget";
import { CatholicTriviaWidget } from "./CatholicTriviaWidget";
import type { CitationTarget } from "../common/VerseCitationPopover";

interface WidgetsSectionProps {
  onSelectCitation?: (target: CitationTarget) => void;
  onReadScripture?: () => void;
}

const SUPPORTED_TRANSLATIONS = [
  { language: "English", name: "New Jerusalem Bible" },
  { language: "Chinese · 中文", name: "思高圣经 · 牧灵圣经" },
  { language: "Japanese · 日本語", name: "新共同訳" },
  { language: "Latin · Latina", name: "Biblia Sacra Vulgata" },
] as const;

const FAQ_ITEMS = [
  {
    question: "Is VerbumNobis free to use?",
    answer: "Yes. VerbumNobis is a free Catholic Bible reader.",
  },
  {
    question: "Which Bible translations does VerbumNobis support?",
    answer:
      "It includes the New Jerusalem Bible in English; 思高圣经 and 牧灵圣经 in Chinese; 新共同訳 in Japanese; and the Biblia Sacra Vulgata in Latin.",
  },
  {
    question: "Does VerbumNobis include the complete Catholic Bible?",
    answer:
      "Yes. The reader includes the complete 73-book Catholic canon, including the Deuterocanonical books.",
  },
  {
    question: "Can I compare Bible translations side by side?",
    answer:
      "Yes. VerbumNobis lets you read and compare two Bible translations side by side.",
  },
] as const;

export function WidgetsSection({
  onSelectCitation,
  onReadScripture,
}: WidgetsSectionProps = {}) {
  return (
    <>
      <section className="widgets-grid" aria-label="Scripture activities">
        <SaintQuoteWidget />
        <VerseOfDayWidget onSelectCitation={onSelectCitation} />
        <BibleQuizWidget onSelectCitation={onSelectCitation} />
        <CatholicTriviaWidget onSelectCitation={onSelectCitation} />
      </section>
      <section className="landing-info" aria-label="About and help">
        <div className="info-section-divider" aria-hidden="true">
          <span className="info-eyebrow">About &amp; Reader Guide</span>
        </div>

        <div className="info-bento">
          <section className="info-card" aria-labelledby="about-verbum-nobis">
            <div className="info-card-header">
              <span className="info-kicker">About</span>
            </div>
            <h2 className="info-card-title" id="about-verbum-nobis">
              About VerbumNobis
            </h2>
            <p className="info-lead">
              VerbumNobis is a free Catholic Bible reader for reading and
              comparing the complete 73-book Catholic Bible in English, Chinese,
              Japanese, and Latin. Read Scripture by book, chapter, or verse,
              and compare two translations side by side.
            </p>
          </section>

          <section className="info-card" aria-labelledby="verbum-nobis-features">
            <div className="info-card-header">
              <span className="info-kicker">Features</span>
              <span className="info-kicker info-kicker-muted">
                Study &amp; Discovery
              </span>
            </div>
            <h2 className="info-card-title" id="verbum-nobis-features">
              Reading features
            </h2>

            <ul className="feature-list">
              <li className="feature-item">
                <span className="feature-icon" aria-hidden="true">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                </span>
                <div>
                  <p className="feature-title">Search by reference or words</p>
                  <p className="feature-desc">
                    Jump straight to a book, chapter, or verse, or search across
                    Scripture by keyword.
                  </p>
                </div>
              </li>

              <li className="feature-item">
                <span className="feature-icon" aria-hidden="true">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="4" width="8" height="16" rx="1.5" />
                    <rect x="13" y="4" width="8" height="16" rx="1.5" />
                  </svg>
                </span>
                <div>
                  <p className="feature-title">Side-by-side comparison</p>
                  <p className="feature-desc">
                    Read two translations in parallel across English, Chinese,
                    Japanese, and Latin.
                  </p>
                </div>
              </li>

              <li className="feature-item">
                <span className="feature-icon" aria-hidden="true">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3v3M12 18v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M3 12h3M18 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" />
                    <circle cx="12" cy="12" r="4" />
                  </svg>
                </span>
                <div>
                  <p className="feature-title">Verse of the day</p>
                  <p className="feature-desc">
                    Return daily for a curated passage and saint quote right on
                    the home screen.
                  </p>
                </div>
              </li>

              <li className="feature-item">
                <span className="feature-icon" aria-hidden="true">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 6.5V20" />
                    <path d="M3 6.5c3-1.5 6-1.5 9 0 3-1.5 6-1.5 9 0v12c-3-1.5-6-1.5-9 0-3-1.5-6-1.5-9 0z" />
                  </svg>
                </span>
                <div>
                  <p className="feature-title">Bible quizzes &amp; Catholic trivia</p>
                  <p className="feature-desc">
                    Test your knowledge and discover passages from the complete
                    73-book canon.
                  </p>
                </div>
              </li>
            </ul>
          </section>
        </div>

        <section
          className="info-card faq-card"
          aria-labelledby="verbum-nobis-faq"
        >
          <div className="faq-aside">
            <div className="info-kicker faq-kicker">FAQ</div>
            <h2 className="info-card-title" id="verbum-nobis-faq">
              Frequently asked questions
            </h2>
            <p>
              Quick answers about the canon, supported translations, and reading
              modes in VerbumNobis.
            </p>
          </div>

          <div className="faq-list">
            {FAQ_ITEMS.map((item, index) => (
              <details
                className="faq-item"
                key={item.question}
                open={index === 0}
              >
                <summary>
                  <span>{item.question}</span>
                  <svg
                    className="faq-chevron"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </summary>
                <p className="faq-answer">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        {onReadScripture && (
          <aside className="info-cta" aria-label="Open Scripture reader">
            <div>
              <p className="info-cta-title">Begin reading Scripture</p>
              <p className="info-cta-sub">
                Open the 73-book reader or start a side-by-side translation study.
              </p>
            </div>
            <button
              type="button"
              className="info-cta-btn"
              onClick={onReadScripture}
            >
              <span>Open Bible Reader</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </button>
          </aside>
        )}
      </section>
    </>
  );
}
