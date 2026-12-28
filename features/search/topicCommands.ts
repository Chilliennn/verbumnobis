import { parseSearchQuery, resolveTranslationId } from "../references/parser";
import type { PassageState } from "../reader/readerTypes";

export interface TopicCommandSource {
  title: string;
  url: string;
}

export interface TopicCommand {
  slug: string;
  aliases: string[];
  title: string;
  category: string;
  description: string;
  references: string[];
  searchTerms?: string[];
  passageLabels?: string[];
  sources: TopicCommandSource[];
}

export interface ParsedTopicCommand {
  command: TopicCommand;
  translationIds: string[];
}

const catholicAnswers = (title: string, slug: string): TopicCommandSource => ({
  title,
  url: `https://www.catholic.com/${slug}`
});

export const TOPIC_COMMANDS: TopicCommand[] = [
  {
    slug: "/holy-mass",
    aliases: [],
    title: "Is the Holy Mass biblical?",
    category: "Sacraments and worship",
    description: "Follow the scriptural roots of the Mass from its opening rites and readings through the Eucharistic Prayer, Communion, and dismissal. Some prayers echo Scripture rather than quote it verbatim.",
    searchTerms: ["holy mass", "catholic mass", "mass", "弥撒", "彌撒", "圣弥撒", "彌撒聖祭"],
    references: [
      "Matthew 28:19",
      "2 Corinthians 13:13",
      "2 Timothy 4:22",
      "Psalm 51:3-4",
      "Matthew 9:27",
      "Luke 2:14",
      "Nehemiah 8:1-8",
      "Acts 2:42",
      "1 Corinthians 15:3-5",
      "Genesis 14:18-20",
      "Malachi 1:11",
      "Isaiah 6:3",
      "Revelation 4:8",
      "Psalm 118:25-26",
      "Matthew 21:9",
      "Luke 22:19-20",
      "1 Corinthians 10:16-21",
      "1 Corinthians 11:23-29",
      "Romans 11:36",
      "1 Peter 4:11",
      "Matthew 6:9-13",
      "John 14:27",
      "John 1:29",
      "Matthew 8:8",
      "Revelation 19:9",
      "Acts 1:8"
    ],
    passageLabels: [
      "Sign of the Cross",
      "Greeting: “The grace of our Lord Jesus Christ”",
      "Greeting response: “The Lord be with your spirit”",
      "Penitential Act",
      "Kyrie: “Lord, have mercy”",
      "Gloria",
      "Liturgy of the Word: reading and proclamation",
      "Liturgy of the Word: apostolic teaching",
      "Profession of faith",
      "Preparation of the gifts",
      "Offertory and Eucharistic sacrifice",
      "Sanctus: “Holy, Holy, Holy”",
      "Sanctus: heavenly worship",
      "Benedictus: “Blessed is he who comes”",
      "Benedictus: Jesus welcomed into Jerusalem",
      "Eucharistic Prayer: institution of the Eucharist",
      "Eucharistic Prayer: communion in Christ's body and blood",
      "Eucharistic Prayer: the Lord's command and memorial",
      "Doxology: all things are from and through God",
      "Doxology: glory through Jesus Christ",
      "Communion Rite: Our Father",
      "Sign of peace",
      "Agnus Dei: “Lamb of God”",
      "Communion: “Lord, I am not worthy”",
      "Communion: invited to the Lamb's supper",
      "Dismissal and mission"
    ],
    sources: [
      catholicAnswers("The Mass Is Profoundly Biblical", "magazine/print-edition/the-mass-is-profoundly-biblical"),
      catholicAnswers("The Sacrifice of the Mass", "tract/the-sacrifice-of-the-mass"),
      catholicAnswers("Where Does the “Holy, Holy, Holy” Prayer Come From?", "qa/where-does-the-holy-holy-holy-prayer-come-from"),
      catholicAnswers("The Many Eucharistic Prayers", "magazine/online-edition/the-many-eucharistic-prayers"),
      catholicAnswers("Asking Forgiveness Is a Big Part of the Mass", "qa/asking-forgiveness-is-a-big-part-of-the-mass"),
      catholicAnswers("The Apocalyptic Mass", "magazine/print-edition/the-apocalyptic-mass")
    ]
  },
  {
    slug: "/real-presence",
    aliases: ["/eucharist"],
    title: "Is Jesus truly present in the Eucharist?",
    category: "Sacraments and worship",
    description: "Scripture passages Catholics cite for the Eucharist as Christ's real presence.",
    searchTerms: ["eucharist", "real presence", "body and blood of christ", "holy communion", "圣体", "聖體", "圣体圣事", "聖體聖事", "圣餐"],
    references: [
      "John 6:51-58",
      "1 Corinthians 10:16-17",
      "1 Corinthians 11:27-29"
    ],
    sources: [catholicAnswers("Christ in the Eucharist", "tract/christ-in-the-eucharist")]
  },
  {
    slug: "/10-commandments",
    aliases: [],
    title: "How do Catholics understand the Ten Commandments?",
    category: "Sacraments and worship",
    description: "The commandments, Catholic numbering, and the Lord's Day.",
    searchTerms: ["ten commandments", "10 commandments", "十诫", "十誡", "天主十诫", "天主十誡", "十条诫命", "十條誡命"],
    references: [
      "Exodus 20:1-17",
      "Deuteronomy 5:6-21",
      "Matthew 19:16-19",
      "Matthew 22:36-40",
      "Revelation 1:10"
    ],
    sources: [catholicAnswers("10 Commandments in the Bible", "tract/10-commandments")]
  },
  {
    slug: "/intercession-of-saints",
    aliases: [],
    title: "Why do Catholics ask saints to pray for them?",
    category: "Mary and the saints",
    description: "Intercession in heaven and on earth, without replacing Christ's unique mediation.",
    searchTerms: ["saints", "intercession of saints", "praying to saints", "saints pray for us", "诸圣代祷", "諸聖代禱", "求圣人代祷", "求聖人代禱"],
    references: [
      "Revelation 5:8",
      "Revelation 8:3-4",
      "1 Timothy 2:1-5",
      "James 5:16"
    ],
    sources: [catholicAnswers("The Intercession of the Saints", "tract/the-intercession-of-the-saints")]
  },
  {
    slug: "/statue-worship",
    aliases: [],
    title: "Do Catholics worship statues?",
    category: "Mary and the saints",
    description: "The distinction between idolatrous worship and religious images.",
    searchTerms: ["statue worship", "religious images", "idols", "圣像", "聖像", "圣像崇敬", "聖像崇敬", "拜偶像"],
    references: [
      "Exodus 20:4-5",
      "Exodus 25:18-20",
      "Numbers 21:8-9",
      "1 Kings 6:29-32"
    ],
    sources: [catholicAnswers("Do Catholics Worship Statues?", "tract/do-catholics-worship-statues")]
  },
  {
    slug: "/assumption-of-mary",
    aliases: [],
    title: "Is the Assumption of Mary in the Bible?",
    category: "Mary and the saints",
    description: "Scriptural context and typological passages associated with the Assumption; Scripture does not narrate the event explicitly.",
    searchTerms: ["assumption of mary", "mary assumed into heaven", "圣母升天", "聖母升天", "圣母蒙召升天", "聖母蒙召升天"],
    references: [
      "Luke 1:28",
      "Luke 1:42-49",
      "Matthew 27:52-53",
      "1 Corinthians 15:20-23",
      "Revelation 12:1-6"
    ],
    sources: [
      catholicAnswers("Immaculate Conception and Assumption", "tract/immaculate-conception-and-assumption"),
      catholicAnswers("What If the Bible Doesn't Teach Mary's Assumption?", "magazine/online-edition/what-if-the-bible-doesnt-teach-marys-assumption")
    ]
  },
  {
    slug: "/confession",
    aliases: [],
    title: "Why do Catholics confess sins to a priest?",
    category: "Sacraments and worship",
    description: "Christ's commission to forgive sins and the sacrament of reconciliation.",
    searchTerms: ["confession", "confess sins", "confession to a priest", "reconciliation", "告解", "和好圣事", "和好聖事", "办告解", "辦告解"],
    references: [
      "Matthew 9:6-8",
      "John 20:21-23",
      "James 5:14-16",
      "1 John 1:9"
    ],
    sources: [catholicAnswers("Confession", "tract/confession")]
  },
  {
    slug: "/purgatory",
    aliases: [],
    title: "What is the biblical basis for purgatory?",
    category: "Salvation and the last things",
    description: "Final purification and prayer for the dead.",
    searchTerms: ["purgatory", "prayer for the dead", "炼灵", "煉靈", "炼狱", "煉獄"],
    references: [
      "2 Maccabees 12:41-46",
      "1 Corinthians 3:12-15",
      "Matthew 12:32"
    ],
    sources: [catholicAnswers("The Roots of Purgatory", "tract/the-roots-of-purgatory")]
  },
  {
    slug: "/peter-the-rock",
    aliases: ["/st-peter"],
    title: "Why do Catholics say Peter is the rock?",
    category: "Scripture and Church authority",
    description: "Peter, the keys, and the Catholic understanding of the papacy.",
    searchTerms: ["peter the rock", "pope peter", "st peter", "圣伯多禄", "聖伯多祿", "圣彼得", "聖彼得", "伯多禄为磐石", "伯多祿為磐石"],
    references: [
      "Isaiah 22:20-22",
      "Matthew 16:17-19",
      "Luke 22:31-32",
      "John 21:15-17"
    ],
    sources: [catholicAnswers("Peter the Rock", "tract/peter-the-rock")]
  },
  {
    slug: "/faith-and-works",
    aliases: ["/fnw"],
    title: "Are we saved by faith alone?",
    category: "Salvation and the last things",
    description: "Grace, living faith, and works of love.",
    searchTerms: ["faith and works", "faith works", "faith alone", "因信成义", "因信成義", "信德与行为", "信德與行為"],
    references: [
      "Ephesians 2:8-10",
      "Romans 2:6-8",
      "James 2:14-26",
      "Philippians 2:12-13"
    ],
    sources: [catholicAnswers("What Catholics Believe", "tract/pillar-of-fire-pillar-of-truth")]
  },
  {
    slug: "/bible-and-tradition",
    aliases: ["/bib-n-trad"],
    title: "Do Catholics believe in the Bible and Tradition?",
    category: "Scripture and Church authority",
    description: "Scripture, apostolic teaching, and the question of sola scriptura.",
    searchTerms: ["bible and tradition", "scripture and tradition", "sola scriptura", "圣经与圣传", "聖經與聖傳", "圣经和圣传", "聖經和聖傳"],
    references: [
      "2 Thessalonians 2:15",
      "2 Timothy 2:2",
      "2 Timothy 3:14-17",
      "1 Timothy 3:15"
    ],
    sources: [catholicAnswers("Scripture and Tradition", "tract/scripture-and-tradition")]
  },
  {
    slug: "/worship-mary",
    aliases: [],
    title: "Do Catholics worship Mary?",
    category: "Mary and the saints",
    description: "Worship due to God alone and the distinct honor Catholics give Mary.",
    searchTerms: ["mary worship", "do catholics worship mary", "veneration of mary", "敬礼圣母", "敬禮聖母", "崇敬圣母", "崇敬聖母"],
    references: [
      "Luke 1:28",
      "Luke 1:42-49",
      "Matthew 10:41",
      "Revelation 12:1-6"
    ],
    sources: [catholicAnswers("Saint Worship?", "tract/saint-worship")]
  },
  {
    slug: "/mary-ever-virgin",
    aliases: ["/mary-virgin", "/mary-ever-vergin"],
    title: "Was Mary always a virgin?",
    category: "Mary and the saints",
    description: "Mary's perpetual virginity and the passages about the brothers of Jesus.",
    searchTerms: ["mary ever virgin", "perpetual virginity of mary", "mary virgin", "圣母终身童贞", "聖母終身童貞", "圣母童贞", "聖母童貞"],
    references: [
      "Matthew 1:18-25",
      "Matthew 13:55-56",
      "Luke 1:34",
      "John 19:25-27"
    ],
    sources: [catholicAnswers("The Perpetual Virginity of Mary", "tract/mary-ever-virgin")]
  },
  {
    slug: "/immaculate-conception",
    aliases: [],
    title: "What is the Immaculate Conception?",
    category: "Mary and the saints",
    description: "The Catholic teaching that Mary was preserved from original sin by Christ's grace.",
    searchTerms: ["immaculate conception", "mary without sin", "无染原罪", "無染原罪", "圣母始胎无染原罪", "聖母始胎無染原罪"],
    references: [
      "Luke 1:28-30",
      "Luke 1:42",
      "Genesis 3:15",
      "Romans 3:23"
    ],
    sources: [catholicAnswers("Bible Mary, Conceived Without Sin", "magazine/online-edition/bible-mary-conceived-without-sin")]
  },
  {
    slug: "/rosary",
    aliases: [],
    title: "Is the Rosary biblical?",
    category: "Mary and the saints",
    description: "Biblical prayers and Marian devotion in the Rosary.",
    searchTerms: ["rosary", "pray the rosary", "玫瑰经", "玫瑰經", "念玫瑰经", "念玫瑰經"],
    references: [
      "Luke 1:28",
      "Luke 1:42",
      "Matthew 6:9-13",
      "Luke 11:1-4"
    ],
    sources: [catholicAnswers("The Rosary", "tract/the-rosary")]
  },
  {
    slug: "/infant-baptism",
    aliases: [],
    title: "Why do Catholics baptize infants?",
    category: "Sacraments and worship",
    description: "Baptism, grace, and the baptism of household members.",
    searchTerms: ["infant baptism", "baby baptism", "婴儿洗礼", "嬰兒洗禮", "婴孩洗礼", "嬰孩洗禮"],
    references: [
      "John 3:5",
      "Acts 2:38-39",
      "Acts 16:15",
      "Acts 16:33",
      "1 Corinthians 1:16",
      "1 Corinthians 7:14",
      "Colossians 2:11-12",
      "1 Peter 3:21"
    ],
    sources: [catholicAnswers("Infant Baptism", "tract/infant-baptism")]
  },
  {
    slug: "/assurance-of-salvation",
    aliases: ["/salvation"],
    title: "Can a Christian lose salvation?",
    category: "Salvation and the last things",
    description: "Salvation as grace, perseverance, and the possibility of falling from grace.",
    searchTerms: ["assurance of salvation", "lose salvation", "once saved always saved", "救恩确据", "救恩確據", "永远得救", "永遠得救"],
    references: [
      "Matthew 24:13",
      "Luke 8:13",
      "Romans 11:22",
      "1 Corinthians 9:27",
      "Philippians 2:12-13",
      "Hebrews 10:26-29"
    ],
    sources: [catholicAnswers("Assurance of Salvation?", "tract/assurance-of-salvation")]
  },
  {
    slug: "/bible-canon",
    aliases: [],
    title: "Why does the Catholic Bible have more books?",
    category: "Scripture and Church authority",
    description: "The Catholic Old Testament canon and the deuterocanonical books.",
    searchTerms: ["bible canon", "catholic bible books", "deuterocanonical books", "旧约正典", "舊約正典", "次经", "次經"],
    references: [
      "2 Maccabees 12:41-46",
      "Luke 24:44"
    ],
    sources: [catholicAnswers("The Old Testament Canon", "tract/the-old-testament-canon")]
  },
  {
    slug: "/papal-infallibility",
    aliases: ["/infallibility"],
    title: "What does papal infallibility mean?",
    category: "Scripture and Church authority",
    description: "What papal infallibility means and does not mean.",
    searchTerms: ["papal infallibility", "pope infallibility", "教宗不可错误", "教宗不可錯誤", "教宗无误", "教宗無誤"],
    references: [
      "Matthew 16:17-19",
      "Luke 10:16",
      "Luke 22:31-32",
      "John 21:15-17",
      "1 Timothy 3:15"
    ],
    sources: [catholicAnswers("Papal Infallibility", "tract/papal-infallibility")]
  },
  {
    slug: "/call-no-man-father",
    aliases: [],
    title: "Why do Catholics call priests “Father”?",
    category: "Scripture and Church authority",
    description: "Matthew 23 in context and spiritual fatherhood in the New Testament.",
    searchTerms: ["call no man father", "priest father", "father title", "神父称呼", "神父稱呼", "不可称人为父", "不可稱人為父"],
    references: [
      "Matthew 23:8-10",
      "1 Corinthians 4:14-17",
      "1 Timothy 1:2",
      "2 Timothy 1:11"
    ],
    sources: [catholicAnswers("Call No Man “Father”?", "tract/call-no-man-father")]
  },
  {
    slug: "/pater-noster",
    aliases: ["/our-father"],
    title: "What is the Lord's Prayer?",
    category: "Prayer",
    description: "The prayer Jesus taught in Matthew and Luke.",
    searchTerms: ["our father", "lords prayer", "pater noster", "天主经", "天主經", "主祷文", "主禱文"],
    references: [
      "Matthew 6:9-13",
      "Luke 11:2-4"
    ],
    sources: [catholicAnswers("The Our Father", "tract/the-lords-prayer")]
  }
];

function normalizeCommand(command: string): string {
  return command.trim().normalize("NFKC").replace(/^\/+/, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function getCommandNames(command: TopicCommand): string[] {
  return [command.slug, ...command.aliases, command.title, ...(command.searchTerms ?? [])];
}

export function findTopicCommand(input: string): TopicCommand | undefined {
  const normalized = normalizeCommand(input);
  if (!normalized) return undefined;
  return TOPIC_COMMANDS.find((command) =>
    getCommandNames(command).some((name) => normalizeCommand(name) === normalized)
  );
}

function parseTranslationIds(translationTokens: string[]): string[] | undefined {
  if (translationTokens.length === 0) return [];
  const normalizedTranslationTokens = translationTokens
    .join(" ")
    .replace(/^[/@#]+/, "")
    .split(/[/,@#\s]+/)
    .filter(Boolean);

  if (normalizedTranslationTokens.length === 0 || normalizedTranslationTokens.length > 2) {
    return undefined;
  }

  const translationIds: string[] = [];
  for (const token of normalizedTranslationTokens) {
    const translationId = resolveTranslationId(token);
    if (!translationId) return undefined;
    translationIds.push(translationId);
  }

  return translationIds;
}

function getTranslationSuffix(input: string): { phrase: string; translationIds: string[] } | undefined {
  const tokens = input.trim().split(/\s+/);
  for (let count = Math.min(2, tokens.length - 1); count > 0; count--) {
    const translationIds = parseTranslationIds(tokens.slice(-count));
    if (translationIds) {
      return {
        phrase: tokens.slice(0, -count).join(" "),
        translationIds
      };
    }
  }
  return undefined;
}

export function parseTopicCommandTranslationIds(input: string): string[] | undefined {
  const tokens = input.trim().split(/\s+/);
  if (tokens.length < 2) return [];

  if (tokens[0]?.startsWith("/")) {
    return parseTranslationIds(tokens.slice(1));
  }

  return getTranslationSuffix(input)?.translationIds ?? [];
}

export function parseTopicCommandQuery(input: string): ParsedTopicCommand | undefined {
  const trimmed = input.trim();
  if (!trimmed) return undefined;

  const suffix = getTranslationSuffix(trimmed);
  const commandText = suffix?.phrase ?? trimmed;
  const command = findTopicCommand(commandText);
  return command
    ? { command, translationIds: suffix?.translationIds ?? [] }
    : undefined;
}

function getEditDistance(left: string, right: string): number {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex++) {
    let diagonal = previous[0];
    previous[0] = leftIndex;

    for (let rightIndex = 1; rightIndex <= right.length; rightIndex++) {
      const previousAbove = previous[rightIndex];
      previous[rightIndex] = Math.min(
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + 1,
        diagonal + (left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1)
      );
      diagonal = previousAbove;
    }
  }

  return previous[right.length];
}

export function suggestTopicCommands(input: string, limit = 4): TopicCommand[] {
  const suffix = getTranslationSuffix(input);
  const phrase = suffix?.phrase ?? input.trim();
  const normalized = normalizeCommand(phrase);
  if (normalized.length < 2 || findTopicCommand(phrase)) return [];

  const maximumDistance = Math.min(3, Math.max(1, Math.ceil(normalized.length * 0.3)));

  return TOPIC_COMMANDS
    .map((command) => {
      const score = Math.min(
        ...getCommandNames(command).map((name) => {
          const candidate = normalizeCommand(name);
          if (candidate.startsWith(normalized)) return 0;
          const words = name
            .replace(/^\/+/, "")
            .toLocaleLowerCase()
            .split(/[^\p{L}\p{N}]+/u)
            .filter(Boolean);
          if (words.some((word) => normalizeCommand(word).startsWith(normalized))) return 1;
          if (candidate.includes(normalized)) return 2;
          return 3 + getEditDistance(normalized, candidate);
        })
      );
      return { command, score };
    })
    .filter(({ score }) => score < 3 || score <= 3 + maximumDistance)
    .sort((left, right) =>
      left.score - right.score ||
      left.command.title.localeCompare(right.command.title)
    )
    .slice(0, limit)
    .map(({ command }) => command);
}

export function getTopicPassages(command: TopicCommand): PassageState[] {
  return command.references.map((reference, index) => {
    const [parsed] = parseSearchQuery(reference);
    if (!parsed) {
      throw new Error(`Invalid Scripture reference "${reference}" in ${command.slug}`);
    }

    return {
      bookCode: parsed.panel.bookCode,
      chapter: parsed.panel.chapter,
      verseFilter: parsed.verse === undefined
        ? undefined
        : {
          start: parsed.verse,
          end: parsed.verseEnd ?? parsed.verse
        },
      label: command.passageLabels?.[index]
    };
  });
}
