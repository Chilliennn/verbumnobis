import { describe, expect, it } from "vitest";
import {
  findTopicCommand,
  getTopicPassages,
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
    expect(findTopicCommand("holy-mass")).toBeUndefined();
  });

  it("suggests nearby commands without fuzzy-matching non-command text", () => {
    expect(suggestTopicCommands("/holy-mas").map((command) => command.slug))
      .toContain("/holy-mass");
    expect(suggestTopicCommands("holy-mas")).toEqual([]);
    expect(suggestTopicCommands("/completely-unrelated")).toEqual([]);
    expect(suggestTopicCommands("/eucharist")).toEqual([]);
  });

  it("maps every curated Scripture reference to a reader passage", () => {
    for (const command of TOPIC_COMMANDS) {
      expect(getTopicPassages(command), command.slug).toHaveLength(command.references.length);
    }

    const lordPrayer = TOPIC_COMMANDS.find((command) => command.slug === "/pater-noster");
    if (!lordPrayer) throw new Error("Missing /pater-noster topic command");
    expect(lordPrayer.references).toEqual(["Matthew 6:9-13", "Luke 11:2-4"]);
    expect(getTopicPassages(lordPrayer)).toEqual([
      { bookCode: "MAT", chapter: 6, verseFilter: { start: 9, end: 13 } },
      { bookCode: "LUK", chapter: 11, verseFilter: { start: 2, end: 4 } }
    ]);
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
