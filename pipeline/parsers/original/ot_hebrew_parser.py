import json
import os
import re

from bs4 import BeautifulSoup
from rich.console import Console

from pipeline.scrapers.original.ot_hebrew_crawler import MECHON_MAMRE_BOOKS

console = Console()

# Strip Hebrew cantillation marks (te'amim U+0591..U+05AF) and meteg (U+05BD),
# while preserving nikkud (vowel points) for clear readability.
CANTILLATION_RE = re.compile(r"[\u0591-\u05AF\u05BD]")


def clean_hebrew_text(text: str) -> str:
    text = CANTILLATION_RE.sub("", text)
    text = text.replace("\xa0", " ")
    # Remove parashah markers like {פ} or {ס}
    text = re.sub(r"\{[פס]\}", "", text)
    return re.sub(r"\s+", " ", text).strip()


class OriginalOTHebrewParser:
    """Parses mechon-mamre.org chapter HTML into normalized chapter JSON."""

    def __init__(
        self,
        raw_dir: str = "pipeline/data/01_raw/original/ot",
        out_dir: str = "pipeline/data/02_intermediate/original",
    ):
        self.raw_dir = raw_dir
        self.out_dir = out_dir
        os.makedirs(self.out_dir, exist_ok=True)

    @staticmethod
    def parse_verses(html: str) -> list[dict]:
        soup = BeautifulSoup(html, "html.parser")
        verses: list[dict] = []

        for tr in soup.find_all("tr"):
            heb_td = tr.find("td", class_="h")
            if heb_td is None:
                continue

            anchor = heb_td.find("a", attrs={"name": True})
            if anchor is None:
                continue
            verse_str = str(anchor.get("name", "")).strip()
            if not verse_str.isdigit():
                continue
            verse_num = int(verse_str)

            # Remove the leading Hebrew verse-number <B>...</B> and anchor
            anchor.decompose()
            first_b = heb_td.find("b")
            if first_b is not None:
                first_b.decompose()

            text = clean_hebrew_text(heb_td.get_text("", strip=False))
            if text:
                verses.append(
                    {
                        "verse": verse_num,
                        "heading": None,
                        "text": text,
                        "footnotes": [],
                    }
                )

        return verses

    def _write_chapter(self, book_code: str, chapter: int, verses: list[dict]) -> None:
        out_path = os.path.join(self.out_dir, f"{book_code}_{chapter:03d}.json")
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(
                {
                    "translationId": "original",
                    "book": book_code,
                    "chapter": chapter,
                    "verses": verses,
                },
                f,
                ensure_ascii=False,
                indent=2,
            )

    def parse_all(self, books: list[str] | None = None) -> int:
        allowed = set(books) if books else None
        parsed_count = 0

        for code, (_, ch_count) in MECHON_MAMRE_BOOKS.items():
            if allowed and code not in allowed:
                continue

            if code == "JOL":
                # CANON_73 has 3 chapters for Joel: Hebrew ch 3 + ch 4 -> CANON_73 ch 3
                for ch in (1, 2):
                    raw_path = os.path.join(self.raw_dir, f"JOL_{ch:03d}.html")
                    if os.path.exists(raw_path):
                        with open(raw_path, "r", encoding="utf-8") as f:
                            verses = self.parse_verses(f.read())
                        if verses:
                            self._write_chapter("JOL", ch, verses)
                            parsed_count += 1

                merged_verses: list[dict] = []
                for ch in (3, 4):
                    raw_path = os.path.join(self.raw_dir, f"JOL_{ch:03d}.html")
                    if os.path.exists(raw_path):
                        with open(raw_path, "r", encoding="utf-8") as f:
                            merged_verses.extend(self.parse_verses(f.read()))
                if merged_verses:
                    for idx, v in enumerate(merged_verses, start=1):
                        v["verse"] = idx
                    self._write_chapter("JOL", 3, merged_verses)
                    parsed_count += 1
                continue

            for ch in range(1, ch_count + 1):
                if code == "DAN" and ch == 3:
                    continue
                raw_path = os.path.join(self.raw_dir, f"{code}_{ch:03d}.html")
                if not os.path.exists(raw_path):
                    continue
                with open(raw_path, "r", encoding="utf-8") as f:
                    verses = self.parse_verses(f.read())
                if not verses:
                    console.print(f"[yellow]Warning: no verses parsed for OT {code} {ch}[/yellow]")
                    continue
                self._write_chapter(code, ch, verses)
                parsed_count += 1

        console.print(f"[bold green]Parsed {parsed_count} OT Hebrew/Aramaic chapters.[/bold green]")
        return parsed_count

