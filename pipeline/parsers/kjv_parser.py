import re
import zipfile

from pipeline.normalizers.book_codes import CANON_73

# KJV splits these chapters differently from the other translations. Each entry
# re-divides the verses from (book, first chapter) into chapters of these lengths.
CHAPTER_LENGTHS: dict[tuple[str, int], tuple[int, ...]] = {
    ("GEN", 31): (54, 33),
    ("EXO", 7): (29, 28),
    ("EXO", 21): (37, 30),
    ("LEV", 5): (26, 23),
    ("NUM", 16): (35, 28),
    ("NUM", 29): (39, 17),
    ("DEU", 12): (31, 19),
    ("DEU", 22): (29, 26),
    ("DEU", 28): (69, 28),
    ("1SA", 23): (28, 23),
    ("2SA", 18): (32, 44),
    ("1KI", 4): (20, 32),
    ("2KI", 11): (20, 22),
    ("1CH", 5): (41, 66),
    ("2CH", 1): (18, 17),
    ("2CH", 13): (23, 14),
    ("NEH", 3): (38, 17),
    ("NEH", 9): (37, 40),
    ("JOB", 40): (32, 26),
    ("ECC", 4): (17, 19),
    ("SNG", 6): (12, 14),
    ("ISA", 8): (23, 20),
    ("JER", 8): (23, 25),
    ("EZK", 20): (44, 37),
    ("DAN", 3): (100, 34),
    ("DAN", 5): (30, 29),
    ("HOS", 1): (9, 25),
    ("HOS", 11): (11, 15),
    ("HOS", 13): (15, 10),
    ("JOL", 2): (27, 5, 21),
    ("JON", 1): (16, 11),
    ("MIC", 4): (14, 14),
    ("NAM", 1): (14, 14),
    ("ZEC", 1): (17, 17),
    ("MAL", 3): (24,),
}

FOOTNOTE_RE = re.compile(r"\\f .*?\\f\*", re.S)
VERSE_RE = re.compile(r"(\d+) (.*)", re.S)
# Everything that can start a line of its own: headings, prose or a verse.
BLOCK_RE = re.compile(r"\\(c|v|s1|ms1|d|p|q1|b)\b(?!\*)")


def clean_text(text: str) -> str:
    text = re.sub(r'\|strong="[^"]*"', "", text)
    text = re.sub(r"\\\+?[a-z]+\d*\*?", "", text)
    return re.sub(r"\s+", " ", text.replace("¶", "")).strip()


def parse_footnote(raw: str) -> str:
    return clean_text(re.sub(r"\\fr \S+", "", raw).replace("\\f +", ""))


def parse_usfm(usfm: str) -> dict[int, list[dict]]:
    chapters: dict[int, list[dict]] = {}
    chapter = 0
    headings: list[str] = []
    notes: list[str] = []
    parts = BLOCK_RE.split(usfm)

    def end_chapter() -> None:
        # Closing remarks such as "Written to the Romans from Corinthus"
        if chapter and headings:
            chapters[chapter][-1]["footnotes"].extend(headings)
        headings.clear()

    for marker, body in zip(parts[1::2], parts[2::2]):
        if marker == "c":
            end_chapter()
            chapter = int(body.split()[0])
            chapters[chapter] = []
        elif marker == "v":
            match = VERSE_RE.match(body.strip())
            if not match:
                raise ValueError(f"Unreadable verse in chapter {chapter}: {body[:60]!r}")
            text = match[2]
            chapters[chapter].append(
                {
                    "verse": int(match[1]),
                    "heading": " ".join(headings) or None,
                    "text": clean_text(FOOTNOTE_RE.sub("", text)),
                    "footnotes": notes + [parse_footnote(n) for n in FOOTNOTE_RE.findall(text)],
                }
            )
            headings = []
            notes = []
        elif text := clean_text(FOOTNOTE_RE.sub("", body)):
            if marker in ("s1", "ms1", "d"):
                headings.append(text)
            elif chapters.get(chapter):
                verse = chapters[chapter][-1]
                verse["text"] += f" {text}"
                verse["footnotes"] += [parse_footnote(n) for n in FOOTNOTE_RE.findall(body)]
            else:
                # Prose before verse 1: only Sirach's prologues
                notes.append("\n\n".join([*headings, text]))
                headings.clear()
    end_chapter()
    return chapters


def renumber(verses: list[dict]) -> list[dict]:
    return [{**verse, "verse": number} for number, verse in enumerate(verses, start=1)]


def match_chapters(code: str, chapters: dict[int, list[dict]]) -> dict[int, list[dict]]:
    result = dict(chapters)
    for (book, first), lengths in CHAPTER_LENGTHS.items():
        if book != code:
            continue
        verses: list[dict] = []
        source = first
        while len(verses) < sum(lengths):
            verses += chapters[source]
            result.pop(source)
            source += 1
        if len(verses) != sum(lengths):
            raise ValueError(f"{code} {first}: {len(verses)} verses, expected {sum(lengths)}")
        for offset, length in enumerate(lengths):
            result[first + offset] = renumber(verses[:length])
            verses = verses[length:]
    return dict(sorted(result.items()))


def add_daniel_additions(books: dict[str, dict[int, list[dict]]]) -> None:
    daniel = books["DAN"]
    song = [dict(verse) for verse in books["S3Y"][1]]
    song[0]["heading"] = "The Prayer of Azariah"
    # KJV splits Daniel 3:52 into two verses (29 and 30 of the Song)
    song[28]["text"] += f" {song[29]['text']}"
    song[28]["footnotes"] = song[28]["footnotes"] + song[29]["footnotes"]
    del song[29]
    daniel[3] = renumber(daniel[3][:23] + song + daniel[3][23:])
    daniel[13] = books["SUS"][1]
    daniel[14] = books["BEL"][1]


def parse_kjv(archive_path: str) -> dict[str, dict[int, list[dict]]]:
    """Returns the 73 Catholic books, numbered like the other translations."""
    with zipfile.ZipFile(archive_path) as archive:
        books = {
            name[3:6]: parse_usfm(archive.read(name).decode("utf-8-sig"))
            for name in archive.namelist()
            if name.endswith(".usfm") and "-FRT" not in name
        }

    add_daniel_additions(books)
    books["EST"][10] += books["ESG"].pop(10)
    books["EST"].update(books["ESG"])
    # KJV counts the title of Jeremiah's letter as verse 1; it is already the heading
    title, first, *rest = books["BAR"][6]
    books["BAR"][6] = renumber([{**first, "heading": title["heading"]}, *rest])

    return {
        book["code"]: match_chapters(book["code"], books[book["code"]]) for book in CANON_73
    }
