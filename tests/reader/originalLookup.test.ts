import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  cleanOriginalToken,
  tokenizeOriginal,
  normalizeGreekGraveToAcute,
  stripHebrewDiacritics,
  detectTokenLanguage,
  extractLemmaFromDefinition,
  analyzeOriginalWord,
  analyzeOriginal,
  loadOriginalExamples,
  clearOriginalLookupCache
} from "../../features/original/originalLookup";

describe("originalLookup", () => {
  beforeEach(() => {
    clearOriginalLookupCache();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("tokenization and normalization", () => {
    it("cleans Greek and Hebrew punctuation", () => {
      expect(cleanOriginalToken("«θεός·»")).toBe("θεός");
      expect(cleanOriginalToken("ὑμῖν;")).toBe("ὑμῖν");
      expect(cleanOriginalToken("בְּרֵאשִׁית,")).toBe("בְּרֵאשִׁית");
      expect(cleanOriginalToken("הָאָרֶץ׃")).toBe("הָאָרֶץ");
    });

    it("splits Hebrew maqaf and hyphens when tokenizing", () => {
      expect(tokenizeOriginal("אֶת-הָאוֹר, כִּי-טוֹב׃")).toEqual(["אֶת", "הָאוֹר", "כִּי", "טוֹב"]);
      expect(tokenizeOriginal("אֶת־הַשָּׁמַיִם")).toEqual(["אֶת", "הַשָּׁמַיִם"]);
    });

    it("normalizes Greek grave accents to acute", () => {
      expect(normalizeGreekGraveToAcute("τὸν θεὸς καὶ")).toBe("τόν θεός καί");
      expect(normalizeGreekGraveToAcute("ἐπὶ")).toBe("ἐπί");
    });

    it("strips Hebrew niqqud and cantillation marks", () => {
      expect(stripHebrewDiacritics("בְּרֵאשִׁית")).toBe("בראשית");
      expect(stripHebrewDiacritics("אֱלֹהִים")).toBe("אלהים");
    });

    it("detects Greek vs Hebrew script", () => {
      expect(detectTokenLanguage("θεός")).toBe("greek");
      expect(detectTokenLanguage("אֱלֹהִים")).toBe("hebrew");
      expect(detectTokenLanguage("123")).toBeNull();
    });

    it("extracts lemma from Wiktionary form-of definitions", () => {
      expect(
        extractLemmaFromDefinition("second-person singular aorist active imperative of ἐλεέω (eleéō)")
      ).toBe("ἐλεέω");
      expect(
        extractLemmaFromDefinition("nominative/vocative plural of πόλεμος (pólemos)")
      ).toBe("πόλεμος");
    });
  });

  describe("Greek lookup", () => {
    it("resolves inflected Greek verb to lemma and definitions", async () => {
      const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("__freedictionary_grc") && url.includes(encodeURIComponent("ἐλέησον"))) {
          return new Response(
            JSON.stringify({
              word: "ἐλέησον",
              entries: [
                {
                  language: { code: "grc", name: "Ancient Greek" },
                  partOfSpeech: "verb",
                  pronunciations: [{ type: "ipa", text: "/e.lé.ɛː.son/" }],
                  forms: [{ word: "eléēson", tags: ["romanization"] }],
                  senses: [
                    {
                      definition: "second-person singular aorist active imperative of ἐλεέω (eleéō)",
                      tags: ["form of", "aorist", "imperative"]
                    }
                  ]
                }
              ]
            }),
            { status: 200 }
          );
        }
        if (url.includes("__freedictionary_grc") && url.includes(encodeURIComponent("ἐλεέω"))) {
          return new Response(
            JSON.stringify({
              word: "ἐλεέω",
              entries: [
                {
                  language: { code: "grc", name: "Ancient Greek" },
                  partOfSpeech: "verb",
                  senses: [
                    {
                      definition: "to have pity on, show mercy to",
                      quotes: [
                        {
                          text: "ἐλέησόν με, κύριε",
                          reference: "Matthew 15:22",
                          translation: "Have mercy on me, Lord"
                        }
                      ]
                    }
                  ]
                }
              ]
            }),
            { status: 200 }
          );
        }
        return new Response("Not Found", { status: 404 });
      });

      vi.stubGlobal("fetch", fetchMock);

      const word = await analyzeOriginalWord("ἐλέησον");
      expect(word.language).toBe("greek");
      expect(word.isInflected).toBe(true);
      expect(word.lemma).toBe("ἐλεέω");
      expect(word.transliteration).toBe("eléēson");
      expect(word.pronunciation).toBe("/e.lé.ɛː.son/");
      expect(word.definitions).toContain("to have pity on, show mercy to");
      expect(word.examples[0]).toEqual({
        original: "ἐλέησόν με, κύριε",
        reference: "Matthew 15:22",
        english: "Have mercy on me, Lord"
      });
    });
  });

  describe("Hebrew and Aramaic lookup", () => {
    it("combines Sefaria BDB/Strong's with FreeDictionaryAPI for Hebrew", async () => {
      const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("__sefaria")) {
          return new Response(
            JSON.stringify([
              {
                headword: "רֵאשִׁית",
                parent_lexicon: "BDB Augmented Strong",
                strong_number: "7225",
                transliteration: "rêʼshîyth",
                pronunciation: "ray-sheeth'",
                language_code: "heb",
                content: {
                  morphology: "n-f",
                  senses: [{ definition: "first, beginning, best, chief" }]
                }
              }
            ]),
            { status: 200 }
          );
        }
        if (url.includes("__freedictionary_he") && url.includes(encodeURIComponent("בראשית"))) {
          return new Response(
            JSON.stringify({
              word: "בראשית",
              entries: [
                {
                  language: { code: "he", name: "Hebrew" },
                  partOfSpeech: "adverb",
                  pronunciations: [{ type: "ipa", text: "/beˌreːˈʃit/" }],
                  senses: [{ definition: "in the beginning" }]
                }
              ]
            }),
            { status: 200 }
          );
        }
        return new Response("Not Found", { status: 404 });
      });

      vi.stubGlobal("fetch", fetchMock);

      const result = await analyzeOriginal("בְּרֵאשִׁית,");
      expect(result.words).toHaveLength(1);
      const word = result.words[0];
      expect(word.language).toBe("hebrew");
      expect(word.lemma).toBe("רֵאשִׁית");
      expect(word.strongNumber).toBe("H7225");
      expect(word.transliteration).toBe("rêʼshîyth");
      expect(word.pronunciation).toBe("/beˌreːˈʃit/");
      expect(word.partOfSpeech).toBe("noun");
      expect(word.definitions).toEqual(["first, beginning, best, chief", "in the beginning"]);
    });

    it("detects Aramaic via Sefaria BDB Aramaic Dictionary and FreeDictionaryAPI arc", async () => {
      const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("__sefaria")) {
          return new Response(
            JSON.stringify([
              {
                headword: "אֱלָהּ",
                parent_lexicon: "BDB Aramaic Dictionary",
                strong_number: "426",
                transliteration: "ʼĕlâhh",
                content: {
                  senses: [{ definition: "<strong>n.m.</strong> god, God" }]
                }
              }
            ]),
            { status: 200 }
          );
        }
        if (url.includes("__freedictionary_arc")) {
          return new Response(
            JSON.stringify({
              word: "אלהא",
              entries: [
                {
                  language: { code: "arc", name: "Aramaic" },
                  partOfSpeech: "noun",
                  forms: [{ word: "ʾĕlāhā", tags: ["romanization"] }],
                  senses: [{ definition: "god, deity" }]
                }
              ]
            }),
            { status: 200 }
          );
        }
        return new Response("Not Found", { status: 404 });
      });

      vi.stubGlobal("fetch", fetchMock);

      const word = await analyzeOriginalWord("אֱלָהָא");
      expect(word.language).toBe("aramaic");
      expect(word.strongNumber).toBe("H426");
      expect(word.definitions).toContain("n.m. god, God");
      expect(word.definitions).toContain("god, deity");
    });
  });

  describe("loadOriginalExamples", () => {
    it("fetches Tatoeba examples when fewer than 2 examples exist", async () => {
      const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("__tatoeba_grc")) {
          return new Response(
            JSON.stringify({
              data: [
                {
                  text: "Ὁ θεὸς ἀγάπη ἐστίν.",
                  translations: [{ text: "God is love.", lang: "eng" }]
                }
              ]
            }),
            { status: 200 }
          );
        }
        return new Response("Not Found", { status: 404 });
      });

      vi.stubGlobal("fetch", fetchMock);

      const updated = await loadOriginalExamples({
        surface: "θεός",
        language: "greek",
        partOfSpeech: "noun",
        definitions: ["God"],
        examples: []
      });

      expect(updated.examples).toEqual([
        { original: "Ὁ θεὸς ἀγάπη ἐστίν.", english: "God is love." }
      ]);
    });
  });
});

