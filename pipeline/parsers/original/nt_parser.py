import json
import os
import re

from bs4 import BeautifulSoup
from rich.console import Console

from pipeline.normalizers.book_codes import CANON_73

console = Console()


class OriginalNTParser:
    """Parses greekbible.com chapter HTML into normalized chapter JSON."""

    def __init__(
        self,
        raw_dir: str = "pipeline/data/01_raw/original/nt",
        out_dir: str = "pipeline/data/02_intermediate/original",
    ):
        self.raw_dir = raw_dir
        self.out_dir = out_dir
        os.makedirs(self.out_dir, exist_ok=True)

    def parse_chapter(self, html: str, book_code: str, chapter: int) -> dict | None:
        soup = BeautifulSoup(html, "html.parser")
        passage = soup.select_one("div.passage-output")
        if passage is None:
            return None

        verses: list[dict] = []
        current_verse: int | None = None
        current_tokens: list[str] = []

        def flush_verse() -> None:
            if current_verse is None:
                return
            text = re.sub(r"\s+", " ", " ".join(current_tokens)).strip()
            if text:
                verses.append(
                    {
                        "verse": current_verse,
                        "heading": None,
                        "text": text,
                        "footnotes": [],
                    }
                )

        for node in passage.children:
            name = getattr(node, "name", None)
            if name == "sup":
                label = node.get_text(strip=True)
                if label.isdigit():
                    flush_verse()
                    current_verse = int(label)
                    current_tokens = []
            elif name == "span" and "word" in (node.get("class") or []):
                token = node.get_text(strip=True)
                if token:
                    current_tokens.append(token)

        flush_verse()

        if not verses:
            return None

        return {
            "translationId": "original",
            "book": book_code,
            "chapter": chapter,
            "verses": verses,
        }

    def parse_all(self, books: list[str] | None = None) -> int:
        nt_books = [b for b in CANON_73 if b["testament"] == "NT"]
        if books:
            allowed = set(books)
            nt_books = [b for b in nt_books if b["code"] in allowed]

        parsed_count = 0
        for book in nt_books:
            code = book["code"]
            for chapter in range(1, book["chapters"] + 1):
                raw_path = os.path.join(self.raw_dir, f"{code}_{chapter:03d}.html")
                if not os.path.exists(raw_path):
                    continue
                with open(raw_path, "r", encoding="utf-8") as f:
                    html = f.read()
                data = self.parse_chapter(html, code, chapter)
                if data is None:
                    console.print(f"[yellow]Warning: no verses parsed for {code} {chapter}[/yellow]")
                    continue
                out_path = os.path.join(self.out_dir, f"{code}_{chapter:03d}.json")
                with open(out_path, "w", encoding="utf-8") as f:
                    json.dump(data, f, ensure_ascii=False, indent=2)
                parsed_count += 1

        console.print(f"[bold green]Parsed {parsed_count} NT Greek chapters.[/bold green]")
        return parsed_count

