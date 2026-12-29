import express from "express";

const app = express();
const userAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)";
const tatoebaUserAgent = "VerbumNobis/0.1";
const timeoutMs = 10_000;

function requiredQuery(req, res, key) {
  const value = req.query[key];
  if (typeof value !== "string" || value.length === 0) {
    res.status(400).json({ error: `Missing ${key}` });
    return undefined;
  }
  return value;
}

async function proxyJson(res, url, label, agent = userAgent) {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": agent },
      signal: AbortSignal.timeout(timeoutMs),
    });
    res.status(response.status);
    res.set("Content-Type", "application/json");
    res.send(await response.text());
  } catch (error) {
    console.error(`[Lookup] ${label} proxy error:`, error);
    res.status(502).json({
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

function registerFreeDictionary(path, language, label) {
  app.get(path, async (req, res) => {
    const word = requiredQuery(req, res, "word");
    if (word === undefined) return;
    await proxyJson(
      res,
      `https://freedictionaryapi.com/api/v1/entries/${language}/${encodeURIComponent(word)}`,
      label,
    );
  });
}

function registerTatoeba(path, language, options = {}) {
  app.get(path, async (req, res) => {
    const word = requiredQuery(req, res, "word");
    if (word === undefined) return;

    const target = new URL("https://api.tatoeba.org/v1/sentences");
    target.searchParams.set("lang", language);
    target.searchParams.set("q", word);
    target.searchParams.set("sort", "relevance");
    target.searchParams.set("limit", "3");
    for (const [key, value] of Object.entries(options)) {
      target.searchParams.set(key, value);
    }
    await proxyJson(res, target, `Tatoeba ${language}`, tatoebaUserAgent);
  });
}

app.get("/__jisho", async (req, res) => {
  const keyword = requiredQuery(req, res, "keyword");
  if (keyword === undefined) return;
  const target = new URL("https://jisho.org/api/v1/search/words");
  target.searchParams.set("keyword", keyword);
  await proxyJson(res, target, "Jisho");
});

app.get("/__latinwordnet", async (req, res) => {
  const lemma = requiredQuery(req, res, "lemma");
  if (lemma === undefined) return;
  const endpoint = req.query.endpoint === "lemma" ? "" : "synsets/";
  const target = `https://latinwordnet.exeter.ac.uk/api/lemmas/${encodeURIComponent(lemma)}/${endpoint}`;
  await proxyJson(res, target, "LatinWordNet");
});

app.get("/__dictionaryapi_dev", async (req, res) => {
  const word = requiredQuery(req, res, "word");
  if (word === undefined) return;
  await proxyJson(
    res,
    `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
    "DictionaryApi.dev",
  );
});

app.get("/__youdao_jsonapi", async (req, res) => {
  const word = requiredQuery(req, res, "word");
  if (word === undefined) return;
  const target = new URL("https://dict.youdao.com/jsonapi");
  target.searchParams.set("q", word);
  await proxyJson(res, target, "Youdao jsonapi");
});

app.get("/__youdao_suggest", async (req, res) => {
  const word = requiredQuery(req, res, "word");
  if (word === undefined) return;
  const target = new URL("https://dict.youdao.com/suggest");
  target.searchParams.set("num", "5");
  target.searchParams.set("doctype", "json");
  target.searchParams.set("q", word);
  await proxyJson(res, target, "Youdao suggest");
});

app.get("/__sefaria", async (req, res) => {
  const word = requiredQuery(req, res, "word");
  if (word === undefined) return;
  const target = new URL(`https://www.sefaria.org/api/words/${encodeURIComponent(word)}`);
  target.searchParams.set("always_consonants", "1");
  await proxyJson(res, target, "Sefaria");
});

registerFreeDictionary("/__freedictionary", "la", "FreeDictionary Latin");
registerFreeDictionary("/__freedictionary_en", "en", "FreeDictionary English");
registerFreeDictionary("/__freedictionary_zh", "zh", "FreeDictionary Chinese");
registerFreeDictionary("/__freedictionary_grc", "grc", "FreeDictionary Greek");
registerFreeDictionary("/__freedictionary_he", "he", "FreeDictionary Hebrew");
registerFreeDictionary("/__freedictionary_arc", "arc", "FreeDictionary Aramaic");

registerTatoeba("/__tatoeba", "jpn", {
  "trans:lang": "eng",
  "showtrans:lang": "eng",
  "trans:is_direct": "yes",
  "trans:is_orphan": "no",
  is_unapproved: "no",
  "trans:is_unapproved": "no",
  include: "transcriptions",
});
registerTatoeba("/__tatoeba_lat", "lat", {
  "trans:lang": "eng",
  "showtrans:lang": "eng",
  "trans:is_direct": "yes",
  "trans:is_orphan": "no",
});
registerTatoeba("/__tatoeba_eng", "eng");
registerTatoeba("/__tatoeba_cmn", "cmn", {
  "trans:lang": "eng",
  "showtrans:lang": "eng",
});
registerTatoeba("/__tatoeba_grc", "grc", {
  "trans:lang": "eng",
  "showtrans:lang": "eng",
});
registerTatoeba("/__tatoeba_heb", "heb", {
  "trans:lang": "eng",
  "showtrans:lang": "eng",
});

app.post(
  [
    "/__japanese-debug",
    "/__latin-debug",
    "/__english-debug",
    "/__chinese-debug",
    "/__original-debug",
  ],
  express.text({ type: "*/*", limit: "64kb" }),
  (req, res) => {
    const category = req.path.slice(3, -6);
    try {
      const event = JSON.parse(req.body || "{}");
      console.log(
        `[${category} ${event.timestamp ?? ""}] ${event.message ?? "event"}`,
        event.details ?? "",
      );
    } catch {
      console.log(`[${category}] Received malformed debug event`, req.body);
    }
    res.sendStatus(204);
  },
);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

export default app;
