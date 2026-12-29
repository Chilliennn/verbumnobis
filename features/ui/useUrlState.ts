import { canon } from "../../lib/data/canon";
import { translations } from "../../lib/data/translations";
import type { PanelState, PassageState, ReaderState } from "../../features/reader/readerTypes";

const TRANSLATION_TO_ALIAS: Record<string, string> = {
  catholic_org: "co",
  kjv: "kj",
  sigao: "sg",
  shinkyo: "sk",
  vulgate: "vg",
  original: "or"
};

const ALIAS_TO_TRANSLATION = new Map<string, string>();
for (const t of translations) {
  ALIAS_TO_TRANSLATION.set(t.id, t.id);
  const alias = TRANSLATION_TO_ALIAS[t.id];
  if (alias) {
    ALIAS_TO_TRANSLATION.set(alias, t.id);
  }
}

const BOOK_CHAPTERS = new Map<string, number>(
  canon.map((book) => [book.code, book.chapters])
);

const LANDING_TITLE = "VerbumNobis | Catholic Bible Reader & Parallel Scripture Study";
const LANDING_DESCRIPTION =
  "Read and compare the complete 73-book Catholic Bible in English, Chinese, Japanese, and Latin with VerbumNobis, a free parallel Bible reader.";

const PASSAGE_RE = /^([A-Za-z0-9]{3})\.(\d+)(?:\.(\d+)(?:-(\d+))?)?$/;
const MAX_VERSE_NUMBER = 200;

function resolveTranslationId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  return ALIAS_TO_TRANSLATION.get(raw.trim().toLowerCase()) ?? null;
}

function validatePassage(raw: {
  bookCode?: unknown;
  chapter?: unknown;
  verseFilter?: { start?: unknown; end?: unknown } | null;
}): PassageState | null {
  if (typeof raw.bookCode !== "string") return null;
  const bookCode = raw.bookCode.trim().toUpperCase();
  const maxChapters = BOOK_CHAPTERS.get(bookCode);
  if (!maxChapters) return null;

  const chapter = typeof raw.chapter === "number" ? raw.chapter : Number(raw.chapter);
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > maxChapters) {
    return null;
  }

  if (raw.verseFilter != null) {
    const start = Number(raw.verseFilter.start);
    const end = raw.verseFilter.end != null ? Number(raw.verseFilter.end) : start;
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 1 ||
      end < start ||
      end > MAX_VERSE_NUMBER
    ) {
      return null;
    }
    return { bookCode, chapter, verseFilter: { start, end } };
  }

  return { bookCode, chapter };
}

function parsePassageToken(token: string): PassageState | null {
  const match = PASSAGE_RE.exec(token.trim());
  if (!match) return null;

  const [, bookCode, chapterStr, startStr, endStr] = match;
  return validatePassage({
    bookCode,
    chapter: Number(chapterStr),
    verseFilter:
      startStr !== undefined
        ? { start: Number(startStr), end: endStr !== undefined ? Number(endStr) : Number(startStr) }
        : undefined
  });
}

function buildPanelState(translationId: string, passages: PassageState[]): PanelState | null {
  if (passages.length === 0) return null;
  const first = passages[0];
  if (passages.length === 1) {
    return {
      translationId,
      ...first
    };
  }
  return {
    translationId,
    ...first,
    passages
  };
}

function parseLegacyJsonPanel(value: string): PanelState | null {
  try {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }

    const translationId = resolveTranslationId(parsed.translationId);
    if (!translationId) return null;

    if (Array.isArray(parsed.passages) && parsed.passages.length > 0) {
      const validPassages = parsed.passages
        .map((p) =>
          p && typeof p === "object"
            ? validatePassage(p as { bookCode?: unknown; chapter?: unknown; verseFilter?: { start?: unknown; end?: unknown } })
            : null
        )
        .filter((p): p is PassageState => p !== null);
      return buildPanelState(translationId, validPassages);
    }

    const single = validatePassage({
      bookCode: parsed.bookCode,
      chapter: parsed.chapter,
      verseFilter:
        parsed.verseFilter && typeof parsed.verseFilter === "object"
          ? (parsed.verseFilter as { start?: unknown; end?: unknown })
          : undefined
    });
    return single ? buildPanelState(translationId, [single]) : null;
  } catch {
    return null;
  }
}

export function parsePanel(value: string | null): PanelState | null {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith("{")) {
    return parseLegacyJsonPanel(trimmed);
  }

  const firstDot = trimmed.indexOf(".");
  if (firstDot <= 0) {
    return null;
  }

  const translationId = resolveTranslationId(trimmed.slice(0, firstDot));
  if (!translationId) {
    return null;
  }

  const passagesPart = trimmed.slice(firstDot + 1);
  if (!passagesPart) {
    return null;
  }

  const validPassages = passagesPart
    .split("_")
    .map(parsePassageToken)
    .filter((p): p is PassageState => p !== null);

  return buildPanelState(translationId, validPassages);
}

export function serializePanel(panel: PanelState): string {
  const translationToken = TRANSLATION_TO_ALIAS[panel.translationId] ?? panel.translationId;
  const passages =
    panel.passages && panel.passages.length > 0
      ? panel.passages
      : [{ bookCode: panel.bookCode, chapter: panel.chapter, verseFilter: panel.verseFilter }];

  const passageTokens = passages.map((p) => {
    const base = `${p.bookCode}.${p.chapter}`;
    return p.verseFilter ? `${base}.${p.verseFilter.start}-${p.verseFilter.end}` : base;
  });

  return `${translationToken}.${passageTokens.join("_")}`;
}

export function getUrlState(): Partial<ReaderState> {
  const params = new URLSearchParams(window.location.search);

  const left = parsePanel(params.get("l") ?? params.get("left"));
  const right = parsePanel(params.get("r") ?? params.get("right"));

  const hasLeftParam = params.has("l") || params.has("left");
  const hasRightParam = params.has("r") || params.has("right");

  return {
    ...(left ? { left } : {}),
    ...(right ? { right } : {}),
    ...(left && hasLeftParam && !hasRightParam ? { parallel: false } : {}),
    ...(right ? { parallel: true } : {}),
    ...(params.has("q") ? { search: params.get("q") ?? "" } : {})
  };
}

export function updateUrl(state: ReaderState) {
  const params = new URLSearchParams();

  params.set("l", serializePanel(state.left));

  if (state.parallel) {
    params.set("r", serializePanel(state.right));
  }

  if (state.search) {
    params.set("q", state.search);
  }

  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}?${params.toString()}`
  );
}

export function updatePageMetadata(state: ReaderState, readerIsOpen: boolean) {
  if (!readerIsOpen) {
    document.title = LANDING_TITLE;
    const description = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]'
    );
    if (description) {
      description.content = LANDING_DESCRIPTION;
    }
    return;
  }

  const passage = state.left;
  const bookName =
    canon.find((book) => book.code === passage.bookCode)?.name ?? passage.bookCode;
  const verseRange = passage.verseFilter
    ? passage.verseFilter.start === passage.verseFilter.end
      ? `:${passage.verseFilter.start}`
      : `:${passage.verseFilter.start}-${passage.verseFilter.end}`
    : "";
  const translationName =
    translations.find((translation) => translation.id === passage.translationId)?.name ??
    passage.translationId;
  const reference = `${bookName} ${passage.chapter}${verseRange}`;
  document.title = `${reference} | ${translationName} | VerbumNobis`;

  const description = document.querySelector<HTMLMetaElement>(
    'meta[name="description"]'
  );
  if (description) {
    description.content =
      `Read ${reference} in ${translationName} with VerbumNobis, a free Catholic Bible reader. ` +
      "Compare Scripture across English, Chinese, Japanese, and Latin.";
  }
}
