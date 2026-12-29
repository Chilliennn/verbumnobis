import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Chapter } from "../../lib/bible/repository";
import { canon } from "../../lib/data/canon";

const root = "public/data/translations";

function readChapter(translationId: string, bookCode: string, chapter: number): Chapter {
  return JSON.parse(
    readFileSync(`${root}/${translationId}/${bookCode}/${chapter}.json`, "utf8")
  ) as Chapter;
}

function verseText(bookCode: string, chapter: number, verse: number): string | undefined {
  return readChapter("kjv", bookCode, chapter).verses.find((item) => item.verse === verse)?.text;
}

const kjv = canon.flatMap((book) =>
  Array.from({ length: book.chapters }, (_, index) => readChapter("kjv", book.code, index + 1))
);

describe("KJV data", () => {
  it("has exactly the books and chapters of the Catholic canon", () => {
    expect(readdirSync(`${root}/kjv`).sort()).toEqual(canon.map((book) => book.code).sort());
    for (const book of canon) {
      expect(readdirSync(`${root}/kjv/${book.code}`), book.code).toHaveLength(book.chapters);
    }
  });

  it("numbers every chapter from 1 without gaps and leaves no source markup", () => {
    for (const { book, chapter, verses } of kjv) {
      expect(verses.map((verse) => verse.verse), `${book} ${chapter}`)
        .toEqual(verses.map((_, index) => index + 1));
      for (const verse of verses) {
        for (const text of [verse.text, ...verse.footnotes]) {
          expect(text.trim(), `${book} ${chapter}:${verse.verse}`).not.toBe("");
          expect(text).not.toMatch(/[\\|¶]/);
        }
      }
    }
  });

  it("lines up with the New Jerusalem Bible to within one verse per chapter", () => {
    // Tobit and Sirach were translated from different Greek texts.
    const differentSource = ["TOB", "SIR"];
    for (const { book, chapter, verses } of kjv) {
      if (differentSource.includes(book) || (book === "EST" && chapter >= 10)) continue;
      if (!existsSync(`${root}/catholic_org/${book}/${chapter}.json`)) continue;
      const other = readChapter("catholic_org", book, chapter).verses.at(-1)!.verse;
      expect(Math.abs(verses.length - other), `${book} ${chapter}`).toBeLessThanOrEqual(1);
    }
  });

  it.each([
    ["GEN", 32, 1, "Laban rose up"],
    ["JOL", 3, 1, "pour out my spirit"],
    ["JOL", 4, 1, "bring again the captivity of Judah"],
    ["MAL", 3, 23, "I will send you Elijah"],
    ["DAN", 3, 24, "walked in the midst of the fire"],
    ["DAN", 3, 91, "Nebuchadnezzar the king was astonied"],
    ["DAN", 4, 1, "at rest in mine house"],
    ["DAN", 13, 1, "Joacim"],
    ["DAN", 14, 3, "Bel"],
    ["BAR", 6, 1, "Because of the sins"],
    ["EST", 10, 4, "God hath done these things"],
    ["EST", 16, 1, "Artexerxes"],
    ["TOB", 1, 1, "Tobit"],
    ["2MA", 15, 1, "Nicanor"],
    ["JHN", 3, 16, "For God so loved the world"]
  ])("puts %s %i:%i in the right place", (bookCode, chapter, verse, expected) => {
    expect(verseText(bookCode, chapter, verse)).toContain(expected);
  });

  it("keeps psalm titles and translators' footnotes", () => {
    expect(readChapter("kjv", "PSA", 51).verses[0].heading).toContain("A Psalm of David");
    expect(readChapter("kjv", "GEN", 1).verses[3].footnotes[0]).toContain("Heb. between the light");
  });
});
