import { originalDebug } from "./debug";

export type OriginalLanguage = "greek" | "hebrew" | "aramaic";

export interface OriginalExample {
  original: string;
  english?: string;
  reference?: string;
}

export interface OriginalWord {
  surface: string;
  language: OriginalLanguage;
  lemma?: string;
  isInflected?: boolean;
  inflection?: string;
  transliteration?: string;
  pronunciation?: string;
  strongNumber?: string;
  partOfSpeech: string;
  forms?: string[];
  definitions: string[];
  examples: OriginalExample[];
}

export interface OriginalLookup {
  text: string;
  words: OriginalWord[];
}

interface FreeDictionarySense {
  definition?: string;
  tags?: string[];
  examples?: string[];
  quotes?: Array<{
    text?: string;
    reference?: string;
    translation?: string;
  }>;
  subsenses?: FreeDictionarySense[];
}

interface FreeDictionaryPronunciation {
  type?: string;
  text?: string;
  tags?: string[];
}

interface FreeDictionaryEntry {
  language?: string | { code?: string; name?: string };
  partOfSpeech?: string;
  pronunciations?: FreeDictionaryPronunciation[];
  forms?: Array<{
    word?: string;
    tags?: string[];
  }>;
  senses?: FreeDictionarySense[];
}

interface FreeDictionaryResponse {
  word?: string;
  entries?: FreeDictionaryEntry[];
}

interface SefariaSense {
  definition?: string;
  senses?: SefariaSense[];
}

interface SefariaEntry {
  headword?: string;
  parent_lexicon?: string;
  strong_number?: string;
  transliteration?: string;
  pronunciation?: string;
  language_code?: string;
  content?: {
    morphology?: string;
    senses?: SefariaSense[];
  };
}

interface TatoebaSentence {
  id?: number;
  text?: string;
  translations?: Array<{
    id?: number;
    text?: string;
    lang?: string;
  }>;
}

interface TatoebaResponse {
  data?: TatoebaSentence[];
}

type FreeDictLang = "grc" | "he" | "arc";

const freeDictCache = new Map<string, FreeDictionaryResponse | null>();
const sefariaCache = new Map<string, SefariaEntry[] | null>();
const tatoebaCache = new Map<string, OriginalExample[]>();

export function clearOriginalLookupCache(): void {
  freeDictCache.clear();
  sefariaCache.clear();
  tatoebaCache.clear();
}

const GREEK_CHAR_RE = /[\u0370-\u03FF\u1F00-\u1FFF]/;
const HEBREW_CHAR_RE = /[\u0590-\u05FF]/;
const HEBREW_DIACRITICS_RE = /[\u0591-\u05C7]/g;

/**
 * Maps Greek characters with grave accent (varia) to acute accent (oxia/tonos),
 * since Wiktionary headwords use acute rather than sentence-sandhi grave accents.
 */
const GRAVE_TO_ACUTE_MAP: Record<string, string> = {
  "\u1F70": "\u1F71", // ὰ -> ά
  "\u1F72": "\u1F73", // ὲ -> έ
  "\u1F74": "\u1F75", // ὴ -> ή
  "\u1F76": "\u1F77", // ὶ -> ί
  "\u1F78": "\u1F79", // ὸ -> ό
  "\u1F7A": "\u1F7B", // ὺ -> ύ
  "\u1F7C": "\u1F7D", // ὼ -> ώ
  "\u1F02": "\u1F04", // ἂ -> ἄ
  "\u1F03": "\u1F05", // ἃ -> ἅ
  "\u1F12": "\u1F14", // ἒ -> ἔ
  "\u1F13": "\u1F15", // ἓ -> ἕ
  "\u1F22": "\u1F24", // ἢ -> ἤ
  "\u1F23": "\u1F25", // ἣ -> ἥ
  "\u1F32": "\u1F34", // ἲ -> ἴ
  "\u1F33": "\u1F35", // ἳ -> ἵ
  "\u1F42": "\u1F44", // ὂ -> ὄ
  "\u1F43": "\u1F45", // ὃ -> ὅ
  "\u1F52": "\u1F54", // ὒ -> ὔ
  "\u1F53": "\u1F55", // ὓ -> ὕ
  "\u1F62": "\u1F64", // ὢ -> ὤ
  "\u1F63": "\u1F65", // ὣ -> ὥ
  "\u1F82": "\u1F84", // ᾂ -> ᾄ
  "\u1F83": "\u1F85", // ᾃ -> ᾅ
  "\u1F92": "\u1F94", // ᾒ -> ᾔ
  "\u1F93": "\u1F95", // ᾓ -> ᾕ
  "\u1FA2": "\u1FA4", // ᾢ -> ᾤ
  "\u1FA3": "\u1FA5", // ᾣ -> ᾥ
  "\u0300": "\u0301"  // combining grave -> combining acute
};

export function normalizeGreekGraveToAcute(text: string): string {
  let result = "";
  for (const ch of text) {
    result += GRAVE_TO_ACUTE_MAP[ch] ?? ch;
  }
  return result.normalize("NFC");
}

export function stripHebrewDiacritics(text: string): string {
  return text.replace(HEBREW_DIACRITICS_RE, "");
}

export function detectTokenLanguage(token: string): OriginalLanguage | null {
  if (GREEK_CHAR_RE.test(token)) return "greek";
  if (HEBREW_CHAR_RE.test(token)) return "hebrew";
  return null;
}

export function cleanOriginalToken(token: string): string {
  return token
    .replace(/^[\s.,;:!?·"“”'‘’`´()\[\]{}<>«»—–\-\d׃׀]+/, "")
    .replace(/[\s.,;:!?·"“”'‘’`´()\[\]{}<>«»—–\-\d׃׀]+$/, "");
}

export function tokenizeOriginal(text: string): string[] {
  return text
    .split(/[\s\-־]+/)
    .map(cleanOriginalToken)
    .filter((token) => token.length > 0 && detectTokenLanguage(token) !== null);
}

export function getGreekSearchCandidates(word: string): string[] {
  const candidates: string[] = [];
  const add = (value: string) => {
    const trimmed = value.trim();
    if (trimmed && !candidates.includes(trimmed)) {
      candidates.push(trimmed);
    }
  };

  add(word);
  const acute = normalizeGreekGraveToAcute(word);
  add(acute);
  add(word.toLowerCase());
  add(acute.toLowerCase());
  return candidates;
}

export function getHebrewSearchCandidates(word: string): string[] {
  const candidates: string[] = [];
  const add = (value: string) => {
    const trimmed = value.trim();
    if (trimmed && !candidates.includes(trimmed)) {
      candidates.push(trimmed);
    }
  };

  const unpointed = stripHebrewDiacritics(word);
  add(unpointed);
  add(word);
  return candidates;
}

async function fetchWithTimeout(url: string, timeoutMs = 4000): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchJsonWithFallback<T>(
  localUrl: string,
  directUrl: string,
  useAllOrigins = true
): Promise<T | null> {
  try {
    const res = await fetchWithTimeout(localUrl, 10000);
    if (res.ok) {
      return (await res.json()) as T;
    }
  } catch {
    // Local proxy unavailable or timed out
  }

  try {
    const res = await fetchWithTimeout(directUrl, 4500);
    if (res.ok) {
      return (await res.json()) as T;
    }
  } catch {
    // Direct call failed or CORS blocked
  }

  if (useAllOrigins) {
    try {
      const alloriginsUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(directUrl)}`;
      const res = await fetchWithTimeout(alloriginsUrl, 5000);
      if (res.ok) {
        const wrapper = (await res.json()) as { contents?: string };
        if (wrapper.contents) {
          return JSON.parse(wrapper.contents) as T;
        }
      }
    } catch {
      // Fallback failed
    }
  }

  return null;
}

async function fetchFreeDictionarySingle(lang: FreeDictLang, word: string): Promise<FreeDictionaryResponse | null> {
  const cacheKey = `${lang}:${word}`;
  if (freeDictCache.has(cacheKey)) {
    return freeDictCache.get(cacheKey)!;
  }

  const localEndpoint =
    lang === "grc"
      ? "__freedictionary_grc"
      : lang === "he"
      ? "__freedictionary_he"
      : "__freedictionary_arc";
  const localUrl = `${import.meta.env.BASE_URL}${localEndpoint}?word=${encodeURIComponent(word)}`;
  const directUrl = `https://freedictionaryapi.com/api/v1/entries/${lang}/${encodeURIComponent(word)}`;

  const data = await fetchJsonWithFallback<FreeDictionaryResponse>(localUrl, directUrl);
  freeDictCache.set(cacheKey, data);
  return data;
}

async function fetchFreeDictionaryData(lang: FreeDictLang, word: string): Promise<FreeDictionaryResponse | null> {
  const candidates = lang === "grc" ? getGreekSearchCandidates(word) : getHebrewSearchCandidates(word);
  for (const candidate of candidates) {
    const data = await fetchFreeDictionarySingle(lang, candidate);
    if (data && data.entries && data.entries.length > 0) {
      return data;
    }
  }
  return null;
}

async function fetchSefariaData(word: string): Promise<SefariaEntry[] | null> {
  const cacheKey = word.trim();
  if (sefariaCache.has(cacheKey)) {
    return sefariaCache.get(cacheKey)!;
  }

  const localUrl = `${import.meta.env.BASE_URL}__sefaria?word=${encodeURIComponent(cacheKey)}`;
  const directUrl = `https://www.sefaria.org/api/words/${encodeURIComponent(cacheKey)}?always_consonants=1`;

  const data = await fetchJsonWithFallback<SefariaEntry[]>(localUrl, directUrl);
  const normalized = Array.isArray(data) && data.length > 0 ? data : null;
  sefariaCache.set(cacheKey, normalized);
  return normalized;
}

function getEntryLanguageCode(entry: FreeDictionaryEntry): string {
  if (!entry.language) return "";
  if (typeof entry.language === "string") return entry.language.toLowerCase();
  return (entry.language.code ?? entry.language.name ?? "").toLowerCase();
}

function isFormOfSense(sense: FreeDictionarySense): boolean {
  const tags = sense.tags ?? [];
  if (tags.some((t) => t.toLowerCase() === "form of" || t.toLowerCase() === "alt of")) {
    return true;
  }
  const def = sense.definition ?? "";
  return /\b(?:form|plural|singular|genitive|dative|accusative|vocative|aorist|imperfect|perfect|future|present|imperative|infinitive|participle|subjunctive|optative|construct|spelling)\s+of\s+/i.test(def);
}

export function extractLemmaFromDefinition(def: string): string | null {
  const cleaned = def.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  const match = cleaned.match(/\bof\s+([^\s,;:.!?()]+)/i);
  if (match?.[1]) {
    return match[1].replace(/[.,;:!?]+$/, "");
  }
  return null;
}

function extractFreeDictDefinitions(entries: FreeDictionaryEntry[]): {
  definitions: string[];
  inflections: string[];
  lemmas: string[];
  examples: OriginalExample[];
  pronunciation?: string;
  transliteration?: string;
  partOfSpeech: string;
  forms: string[];
} {
  const definitions: string[] = [];
  const inflections: string[] = [];
  const lemmas: string[] = [];
  const examples: OriginalExample[] = [];
  const forms: string[] = [];
  let pronunciation: string | undefined;
  let transliteration: string | undefined;
  let partOfSpeech = "";

  for (const entry of entries) {
    if (!partOfSpeech && entry.partOfSpeech) {
      partOfSpeech = entry.partOfSpeech;
    }

    if (!pronunciation && entry.pronunciations) {
      const ipa = entry.pronunciations.find((p) => p.text);
      if (ipa?.text) pronunciation = ipa.text;
    }

    for (const form of entry.forms ?? []) {
      const tags = form.tags ?? [];
      if (tags.includes("romanization") && form.word && !transliteration) {
        transliteration = form.word;
      } else if (
        form.word &&
        forms.length < 5 &&
        !tags.includes("table-tags") &&
        !tags.includes("inflection-template") &&
        !tags.includes("class") &&
        !tags.includes("romanization") &&
        !forms.includes(form.word)
      ) {
        forms.push(form.word);
      }
    }

    const collectSense = (sense: FreeDictionarySense) => {
      const def = sense.definition?.trim();
      if (def) {
        if (isFormOfSense(sense)) {
          if (!inflections.includes(def)) inflections.push(def);
          const lemma = extractLemmaFromDefinition(def);
          if (lemma && !lemmas.includes(lemma)) lemmas.push(lemma);
        } else if (!definitions.includes(def)) {
          definitions.push(def);
        }
      }

      for (const quote of sense.quotes ?? []) {
        if (quote.text && examples.length < 3) {
          examples.push({
            original: quote.text,
            english: quote.translation,
            reference: quote.reference
          });
        }
      }

      for (const ex of sense.examples ?? []) {
        if (ex && examples.length < 3) {
          examples.push({ original: ex });
        }
      }

      for (const sub of sense.subsenses ?? []) {
        collectSense(sub);
      }
    };

    for (const sense of entry.senses ?? []) {
      collectSense(sense);
    }
  }

  return {
    definitions,
    inflections,
    lemmas,
    examples,
    pronunciation,
    transliteration,
    partOfSpeech,
    forms
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function collectSefariaSenses(senses: SefariaSense[] | undefined, out: string[]): void {
  if (!senses) return;
  for (const sense of senses) {
    if (sense.definition) {
      const clean = stripHtml(sense.definition);
      if (clean && !out.includes(clean)) {
        out.push(clean);
      }
    }
    if (sense.senses && out.length < 6) {
      collectSefariaSenses(sense.senses, out);
    }
    if (out.length >= 6) break;
  }
}

function mapSefariaMorphology(morph?: string): string {
  if (!morph) return "";
  const lower = morph.toLowerCase();
  if (lower.startsWith("n-")) return "noun";
  if (lower.startsWith("v")) return "verb";
  if (lower.startsWith("adj")) return "adjective";
  if (lower.startsWith("adv")) return "adverb";
  if (lower.startsWith("prep")) return "preposition";
  if (lower.startsWith("conj")) return "conjunction";
  if (lower.startsWith("pron")) return "pronoun";
  if (lower.startsWith("n pr")) return "proper noun";
  return morph;
}

async function analyzeGreekWord(surface: string): Promise<OriginalWord> {
  originalDebug("Analyzing Greek word", { surface });
  const data = await fetchFreeDictionaryData("grc", surface);
  const entries = (data?.entries ?? []).filter((e) => {
    const code = getEntryLanguageCode(e);
    return !code || code === "grc" || code === "ancient greek";
  });

  const parsed = extractFreeDictDefinitions(entries);
  let lemma: string | undefined;
  let isInflected = false;
  let inflection: string | undefined;
  let definitions = [...parsed.definitions];
  let partOfSpeech = parsed.partOfSpeech;
  let pronunciation = parsed.pronunciation;
  let transliteration = parsed.transliteration;
  let forms = [...parsed.forms];
  const examples = [...parsed.examples];

  if (parsed.lemmas.length > 0 && definitions.length === 0) {
    lemma = parsed.lemmas[0];
    isInflected = true;
    inflection = parsed.inflections[0];
    originalDebug("Fetching Greek lemma entry", { surface, lemma });
    const lemmaData = await fetchFreeDictionaryData("grc", lemma);
    const lemmaEntries = (lemmaData?.entries ?? []).filter((e) => {
      const code = getEntryLanguageCode(e);
      return !code || code === "grc" || code === "ancient greek";
    });
    const lemmaParsed = extractFreeDictDefinitions(lemmaEntries);
    if (lemmaParsed.definitions.length > 0) {
      definitions = lemmaParsed.definitions;
    }
    if (!partOfSpeech && lemmaParsed.partOfSpeech) partOfSpeech = lemmaParsed.partOfSpeech;
    if (!pronunciation && lemmaParsed.pronunciation) pronunciation = lemmaParsed.pronunciation;
    if (!transliteration && lemmaParsed.transliteration) transliteration = lemmaParsed.transliteration;
    if (forms.length === 0 && lemmaParsed.forms.length > 0) forms = lemmaParsed.forms;
    for (const ex of lemmaParsed.examples) {
      if (examples.length < 3) examples.push(ex);
    }
  } else if (parsed.inflections.length > 0) {
    inflection = parsed.inflections[0];
  }

  return {
    surface,
    language: "greek",
    lemma,
    isInflected,
    inflection,
    transliteration,
    pronunciation,
    partOfSpeech: partOfSpeech || "word",
    forms: forms.slice(0, 4),
    definitions: definitions.slice(0, 5),
    examples: examples.slice(0, 3)
  };
}

async function analyzeHebrewOrAramaicWord(surface: string): Promise<OriginalWord> {
  originalDebug("Analyzing Hebrew/Aramaic word", { surface });

  const [sefariaEntries, heData] = await Promise.all([
    fetchSefariaData(surface),
    fetchFreeDictionaryData("he", surface)
  ]);

  // Detect whether Sefaria identifies this as Aramaic (e.g., BDB Aramaic Dictionary or Jastrow without BDB Hebrew)
  const hasBdbAramaic = Boolean(
    sefariaEntries?.some((e) => e.parent_lexicon?.toLowerCase().includes("aramaic"))
  );
  const hasBdbHebrew = Boolean(
    sefariaEntries?.some((e) => e.parent_lexicon?.toLowerCase().includes("bdb augmented strong"))
  );

  let language: OriginalLanguage = hasBdbAramaic && !hasBdbHebrew ? "aramaic" : "hebrew";
  let freeData = heData;

  // Query Aramaic endpoint if Sefaria points to Aramaic or if Hebrew FreeDictionary returned nothing
  if (hasBdbAramaic || !freeData?.entries?.length) {
    const arcData = await fetchFreeDictionaryData("arc", surface);
    if (arcData?.entries?.length) {
      if (hasBdbAramaic || !freeData?.entries?.length) {
        freeData = arcData;
        language = "aramaic";
      }
    }
  }

  const freeEntries = freeData?.entries ?? [];
  const freeParsed = extractFreeDictDefinitions(freeEntries);

  // Resolve lemma on FreeDictionary if it's an inflected/defective form
  let freeDefs = [...freeParsed.definitions];
  let freeInflection = freeParsed.inflections[0];
  let freeLemma: string | undefined;
  if (freeParsed.lemmas.length > 0 && freeDefs.length === 0) {
    freeLemma = freeParsed.lemmas[0];
    const targetLang: FreeDictLang = language === "aramaic" ? "arc" : "he";
    const lemmaData = await fetchFreeDictionaryData(targetLang, freeLemma);
    if (lemmaData?.entries?.length) {
      const lemmaParsed = extractFreeDictDefinitions(lemmaData.entries);
      freeDefs = lemmaParsed.definitions;
      if (!freeParsed.pronunciation && lemmaParsed.pronunciation) {
        freeParsed.pronunciation = lemmaParsed.pronunciation;
      }
      if (!freeParsed.transliteration && lemmaParsed.transliteration) {
        freeParsed.transliteration = lemmaParsed.transliteration;
      }
    }
  }

  // Extract Sefaria BDB / Strong's / Jastrow definitions
  const sefariaDefs: string[] = [];
  let strongNumber: string | undefined;
  let sefariaHeadword: string | undefined;
  let sefariaTranslit: string | undefined;
  let sefariaPronunciation: string | undefined;
  let sefariaPos = "";

  if (sefariaEntries && sefariaEntries.length > 0) {
    // Prefer BDB Augmented Strong or BDB Aramaic Dictionary first
    const sorted = [...sefariaEntries].sort((a, b) => {
      const score = (lex?: string) => {
        const l = lex?.toLowerCase() ?? "";
        if (l.includes("bdb augmented")) return 0;
        if (l.includes("bdb aramaic")) return 1;
        if (l.includes("klein")) return 2;
        if (l.includes("jastrow")) return 3;
        return 4;
      };
      return score(a.parent_lexicon) - score(b.parent_lexicon);
    });

    for (const entry of sorted) {
      if (!sefariaHeadword && entry.headword) sefariaHeadword = entry.headword;
      if (!strongNumber && entry.strong_number) strongNumber = `H${entry.strong_number}`;
      if (!sefariaTranslit && entry.transliteration) sefariaTranslit = entry.transliteration;
      if (!sefariaPronunciation && entry.pronunciation) sefariaPronunciation = entry.pronunciation;
      if (!sefariaPos && entry.content?.morphology) {
        sefariaPos = mapSefariaMorphology(entry.content.morphology);
      }
      collectSefariaSenses(entry.content?.senses, sefariaDefs);
    }
  }

  const combinedDefs: string[] = [];
  for (const d of [...sefariaDefs, ...freeDefs]) {
    if (!combinedDefs.includes(d)) {
      combinedDefs.push(d);
    }
  }

  const lemma = sefariaHeadword || freeLemma;
  const isInflected = Boolean(
    lemma && stripHebrewDiacritics(lemma) !== stripHebrewDiacritics(surface)
  ) || Boolean(freeInflection);

  return {
    surface,
    language,
    lemma,
    isInflected,
    inflection: freeInflection,
    transliteration: sefariaTranslit || freeParsed.transliteration,
    pronunciation: freeParsed.pronunciation || sefariaPronunciation,
    strongNumber,
    partOfSpeech: sefariaPos || freeParsed.partOfSpeech || "word",
    forms: freeParsed.forms.slice(0, 4),
    definitions: combinedDefs.slice(0, 5),
    examples: freeParsed.examples.slice(0, 3)
  };
}

export async function analyzeOriginalWord(surface: string): Promise<OriginalWord> {
  const clean = cleanOriginalToken(surface);
  const lang = detectTokenLanguage(clean);
  if (lang === "greek") {
    return analyzeGreekWord(clean);
  }
  return analyzeHebrewOrAramaicWord(clean);
}

export async function analyzeOriginal(text: string): Promise<OriginalLookup> {
  originalDebug("Original text analysis started", { text });
  const tokens = tokenizeOriginal(text);
  const words = await Promise.all(tokens.map((token) => analyzeOriginalWord(token)));
  originalDebug("Original text analysis complete", { text, count: words.length });
  return { text, words };
}

export async function loadOriginalExamples(word: OriginalWord): Promise<OriginalWord> {
  if (word.examples.length >= 2) return word;

  const langCode = word.language === "greek" ? "grc" : "heb";
  const queryWord = word.lemma || word.surface;
  const cacheKey = `${langCode}:${queryWord}`;

  if (tatoebaCache.has(cacheKey)) {
    const cached = tatoebaCache.get(cacheKey)!;
    return {
      ...word,
      examples: [...word.examples, ...cached].slice(0, 3)
    };
  }

  const localEndpoint = word.language === "greek" ? "__tatoeba_grc" : "__tatoeba_heb";
  const localUrl = `${import.meta.env.BASE_URL}${localEndpoint}?word=${encodeURIComponent(queryWord)}`;

  const tatoebaUrl = new URL("https://api.tatoeba.org/v1/sentences");
  tatoebaUrl.searchParams.set("lang", langCode);
  tatoebaUrl.searchParams.set("q", queryWord);
  tatoebaUrl.searchParams.set("trans:lang", "eng");
  tatoebaUrl.searchParams.set("showtrans:lang", "eng");
  tatoebaUrl.searchParams.set("sort", "relevance");
  tatoebaUrl.searchParams.set("limit", "3");

  const data = await fetchJsonWithFallback<TatoebaResponse>(localUrl, tatoebaUrl.toString());
  const fetched: OriginalExample[] = (data?.data ?? [])
    .filter((item) => item.text)
    .map((item) => ({
      original: item.text!,
      english: item.translations?.[0]?.text
    }))
    .slice(0, 3);

  tatoebaCache.set(cacheKey, fetched);

  const combined = [...word.examples];
  for (const ex of fetched) {
    if (!combined.some((existing) => existing.original === ex.original)) {
      combined.push(ex);
    }
  }

  return {
    ...word,
    examples: combined.slice(0, 3)
  };
}

