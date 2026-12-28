import { describe, expect, it } from "vitest";
import {
  findTopicCommand,
  getTopicPassages,
  parseTopicCommandTranslationIds,
  parseTopicCommandQuery,
  suggestTopicCommands,
  TOPIC_COMMANDS
} from "../../features/search/topicCommands";

describe("topic commands", () => {
  it("resolves canonical commands and their requested aliases", () => {
    const aliasExpectations = [
      ["/eucharist", "/real-presence"],
      ["/st-peter", "/peter-the-rock"],
      ["/fnw", "/faith-and-works"],
      ["/bib-n-trad", "/bible-and-tradition"],
      ["/mary-virgin", "/mary-ever-virgin"],
      ["/mary-ever-vergin", "/mary-ever-virgin"],
      ["/salvation", "/assurance-of-salvation"],
      ["/infallibility", "/papal-infallibility"],
      ["/our-father", "/pater-noster"]
    ] as const;

    for (const [alias, expectedSlug] of aliasExpectations) {
      expect(findTopicCommand(alias)?.slug).toBe(expectedSlug);
    }

    expect(findTopicCommand("/holy-mass")?.slug).toBe("/holy-mass");
    expect(findTopicCommand("holy-mass")?.slug).toBe("/holy-mass");
  });

  it("matches topic phrases regardless of slash or separators, including Catholic Chinese terms", () => {
    expect(findTopicCommand("holy mass")?.slug).toBe("/holy-mass");
    expect(findTopicCommand("holymass")?.slug).toBe("/holy-mass");
    expect(findTopicCommand("/holy mass")?.slug).toBe("/holy-mass");
    expect(findTopicCommand("十诫")?.slug).toBe("/10-commandments");
    expect(findTopicCommand("圣体圣事")?.slug).toBe("/real-presence");
    expect(findTopicCommand("圣母升天")?.slug).toBe("/assumption-of-mary");
  });

  it("suggests nearby topics for plain phrases and short prefixes", () => {
    expect(suggestTopicCommands("/holy-mas").map((command) => command.slug))
      .toContain("/holy-mass");
    expect(suggestTopicCommands("holy mas").map((command) => command.slug))
      .toContain("/holy-mass");
    expect(suggestTopicCommands("ten").map((command) => command.slug))
      .toContain("/10-commandments");
    expect(suggestTopicCommands("圣体圣").map((command) => command.slug))
      .toContain("/real-presence");
    expect(suggestTopicCommands("/completely-unrelated")).toEqual([]);
    expect(suggestTopicCommands("/eucharist")).toEqual([]);
  });

  it("parses translation shortcuts after slash commands and natural topic phrases", () => {
    expect(parseTopicCommandQuery("/eucharist eng sigao")).toEqual({
      command: TOPIC_COMMANDS.find((command) => command.slug === "/real-presence"),
      translationIds: ["catholic_org", "sigao"]
    });
    expect(parseTopicCommandQuery("/holy-mass vulgate")).toEqual({
      command: TOPIC_COMMANDS.find((command) => command.slug === "/holy-mass"),
      translationIds: ["vulgate"]
    });
    expect(parseTopicCommandQuery("/holy-mass /eng sigao")?.translationIds)
      .toEqual(["catholic_org", "sigao"]);
    expect(parseTopicCommandQuery("/holy-mass eng sigao muling")).toBeUndefined();
    expect(parseTopicCommandQuery("/holy-mass invalid")).toBeUndefined();
    expect(parseTopicCommandQuery("holy mass eng sigao")).toEqual({
      command: TOPIC_COMMANDS.find((command) => command.slug === "/holy-mass"),
      translationIds: ["catholic_org", "sigao"]
    });
    expect(parseTopicCommandQuery("/holy mass eng sigao")?.translationIds)
      .toEqual(["catholic_org", "sigao"]);
    expect(parseTopicCommandTranslationIds("/not-a-command eng sigao"))
      .toEqual(["catholic_org", "sigao"]);
    expect(parseTopicCommandTranslationIds("/not-a-command invalid")).toBeUndefined();
  });

  it("maps every curated Scripture reference to a reader passage", () => {
    for (const command of TOPIC_COMMANDS) {
      expect(getTopicPassages(command), command.slug).toHaveLength(command.references.length);
    }

    const lordPrayer = TOPIC_COMMANDS.find((command) => command.slug === "/pater-noster");
    if (!lordPrayer) throw new Error("Missing /pater-noster topic command");
    expect(lordPrayer.references).toEqual(["Matthew 6:9-13", "Luke 11:2-4"]);
    expect(getTopicPassages(lordPrayer)).toEqual([
      { bookCode: "MAT", chapter: 6, verseFilter: { start: 9, end: 13 }, label: undefined },
      { bookCode: "LUK", chapter: 11, verseFilter: { start: 2, end: 4 }, label: undefined }
    ]);
  });

  it("labels the whole Mass outline with scriptural liturgy references", () => {
    const holyMass = TOPIC_COMMANDS.find((command) => command.slug === "/holy-mass");
    if (!holyMass) throw new Error("Missing /holy-mass topic command");

    const passages = getTopicPassages(holyMass);
    expect(passages).toHaveLength(holyMass.references.length);
    expect(passages).toHaveLength(holyMass.passageLabels?.length);
    expect(passages[0]).toMatchObject({
      bookCode: "MAT",
      chapter: 28,
      verseFilter: { start: 19, end: 19 },
      label: "Sign of the Cross"
    });
    expect(passages[1]?.label).toBe("Greeting: “The grace of our Lord Jesus Christ”");
    expect(passages.some((passage) => passage.bookCode === "REV" && passage.chapter === 19))
      .toBe(true);
    expect(passages.at(-1)?.label).toBe("Dismissal and mission");
  });

  it("keeps all source links on Catholic Answers", () => {
    expect(TOPIC_COMMANDS).toHaveLength(21);
    for (const command of TOPIC_COMMANDS) {
      expect(command.sources.length, command.slug).toBeGreaterThan(0);
      for (const source of command.sources) {
        expect(new URL(source.url).hostname).toBe("www.catholic.com");
      }
    }
  });
});
