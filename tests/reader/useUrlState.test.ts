import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_READER_STATE } from "../../features/reader/readerStore";
import {
  getUrlState,
  parsePanel,
  serializePanel,
  updatePageMetadata,
  updateUrl
} from "../../features/ui/useUrlState";

describe("useUrlState", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
  });

  describe("serializePanel & updateUrl", () => {
    it("serializes single passage with short translation alias and no percent-encoding", () => {
      const token = serializePanel({
        translationId: "catholic_org",
        bookCode: "JHN",
        chapter: 3
      });
      expect(token).toBe("co.JHN.3");

      updateUrl(DEFAULT_READER_STATE);
      expect(window.location.search).toBe("?l=co.JHN.3&r=sg.JHN.3");
    });

    it("serializes multiple passages and verse filters compactly", () => {
      const token = serializePanel({
        translationId: "vulgate",
        bookCode: "JHN",
        chapter: 3,
        verseFilter: { start: 1, end: 16 },
        passages: [
          { bookCode: "JHN", chapter: 3, verseFilter: { start: 1, end: 16 } },
          { bookCode: "ROM", chapter: 8, verseFilter: { start: 1, end: 11 } },
          { bookCode: "PSA", chapter: 23 }
        ]
      });

      expect(token).toBe("vg.JHN.3.1-16_ROM.8.1-11_PSA.23");
    });

    it("omits right panel when parallel is false and preserves search query", () => {
      updateUrl({
        ...DEFAULT_READER_STATE,
        parallel: false,
        search: "grace"
      });

      expect(window.location.search).toBe("?l=co.JHN.3&q=grace");
    });
  });

  describe("getUrlState & parsePanel", () => {
    it.each(["EST.16", "JOL.4"])("round-trips KJV passage %s", (passage) => {
      const panel = parsePanel(`kj.${passage}`);
      expect(panel?.translationId).toBe("kjv");
      expect(serializePanel(panel!)).toBe(`kj.${passage}`);
    });

    it("rejects chapters past the end of Esther and Joel", () => {
      expect(parsePanel("kj.EST.17")).toBeNull();
      expect(parsePanel("kj.JOL.5")).toBeNull();
    });

    it("parses compact single and multi-passage URLs", () => {
      window.history.replaceState(
        null,
        "",
        "/?l=co.JHN.3.1-16_ROM.8.1-11_PSA.23&r=sk.JHN.3&q=logos"
      );

      expect(getUrlState()).toEqual({
        left: {
          translationId: "catholic_org",
          bookCode: "JHN",
          chapter: 3,
          verseFilter: { start: 1, end: 16 },
          passages: [
            { bookCode: "JHN", chapter: 3, verseFilter: { start: 1, end: 16 } },
            { bookCode: "ROM", chapter: 8, verseFilter: { start: 1, end: 11 } },
            { bookCode: "PSA", chapter: 23 }
          ]
        },
        right: {
          translationId: "shinkyo",
          bookCode: "JHN",
          chapter: 3
        },
        parallel: true,
        search: "logos"
      });
    });

    it("infers parallel: false when only left param is present", () => {
      window.history.replaceState(null, "", "/?l=co.JHN.3");
      expect(getUrlState()).toEqual({
        left: {
          translationId: "catholic_org",
          bookCode: "JHN",
          chapter: 3
        },
        parallel: false
      });
    });

    it("accepts full translation IDs, lowercase book codes, and single-verse shorthand", () => {
      expect(parsePanel("catholic_org.jhn.3.16")).toEqual({
        translationId: "catholic_org",
        bookCode: "JHN",
        chapter: 3,
        verseFilter: { start: 16, end: 16 }
      });
    });

    it("rejects truncated JSON and malformed strings instead of producing garbage", () => {
      expect(parsePanel('"catholic_org","bookCode":"JHN","chapter":3}')).toBeNull();
      expect(parsePanel('{"translationId":"catholic_org","bookCode":')).toBeNull();
      expect(parsePanel("unknown.JHN.3")).toBeNull();
      expect(parsePanel("co.XYZ.3")).toBeNull();
      expect(parsePanel("co.JHN.99")).toBeNull();
      expect(parsePanel("co.JHN.0")).toBeNull();
      expect(parsePanel("co.JHN.3.10-5")).toBeNull();
      expect(parsePanel("co.JHN.3.0-5")).toBeNull();
    });

    it("keeps valid passages when a multi-passage URL is truncated at the end", () => {
      expect(parsePanel("co.JHN.3_ROM.8_PS")).toEqual({
        translationId: "catholic_org",
        bookCode: "JHN",
        chapter: 3,
        passages: [
          { bookCode: "JHN", chapter: 3 },
          { bookCode: "ROM", chapter: 8 }
        ]
      });
    });

    it("supports valid legacy JSON URLs while rejecting invalid legacy JSON fields", () => {
      expect(
        parsePanel('{"translationId":"catholic_org","bookCode":"JHN","chapter":3}')
      ).toEqual({
        translationId: "catholic_org",
        bookCode: "JHN",
        chapter: 3
      });

      expect(
        parsePanel('{"translationId":"bad","bookCode":"JHN","chapter":3}')
      ).toBeNull();
      expect(
        parsePanel('{"translationId":"catholic_org","bookCode":"JHN","chapter":999}')
      ).toBeNull();
    });
  });

  describe("updatePageMetadata", () => {
    it("sets passage-specific metadata and restores landing metadata", () => {
      const description = document.createElement("meta");
      description.name = "description";
      document.head.append(description);

      updatePageMetadata({
        ...DEFAULT_READER_STATE,
        left: {
          ...DEFAULT_READER_STATE.left,
          bookCode: "JHN",
          chapter: 3,
          verseFilter: { start: 16, end: 18 }
        }
      }, true);

      expect(document.title).toBe(
        "John 3:16-18 | New Jerusalem Bible | VerbumNobis"
      );
      expect(description.content).toContain("Read John 3:16-18");

      updatePageMetadata(DEFAULT_READER_STATE, false);

      expect(document.title).toBe(
        "VerbumNobis | Catholic Bible Reader & Parallel Scripture Study"
      );
      expect(description.content).toContain("complete 73-book Catholic Bible");
      description.remove();
    });
  });
});
