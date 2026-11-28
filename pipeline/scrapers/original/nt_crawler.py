import os

from rich.console import Console

from pipeline.normalizers.book_codes import CANON_73
from pipeline.scrapers.base_crawler import BaseCrawler

console = Console()

NT_SLUGS: dict[str, str] = {
    "MAT": "matthew",
    "MRK": "mark",
    "LUK": "luke",
    "JHN": "john",
    "ACT": "acts",
    "ROM": "romans",
    "1CO": "1-corinthians",
    "2CO": "2-corinthians",
    "GAL": "galatians",
    "EPH": "ephesians",
    "PHP": "philippians",
    "COL": "colossians",
    "1TH": "1-thessalonians",
    "2TH": "2-thessalonians",
    "1TI": "1-timothy",
    "2TI": "2-timothy",
    "TIT": "titus",
    "PHM": "philemon",
    "HEB": "hebrews",
    "JAS": "james",
    "1PE": "1-peter",
    "2PE": "2-peter",
    "1JN": "1-john",
    "2JN": "2-john",
    "3JN": "3-john",
    "JUD": "jude",
    "REV": "revelation",
}


class OriginalNTCrawler(BaseCrawler):
    """Crawls New Testament Koine Greek chapters from greekbible.com."""

    BASE_URL = "https://www.greekbible.com"

    def __init__(
        self,
        raw_dir: str = "pipeline/data/01_raw/original/nt",
        delay: float = 0.25,
    ):
        super().__init__(raw_dir=raw_dir, delay=delay)

    def crawl(self, books: list[str] | None = None) -> None:
        nt_books = [b for b in CANON_73 if b["testament"] == "NT"]
        if books:
            allowed = set(books)
            nt_books = [b for b in nt_books if b["code"] in allowed]

        total_chapters = sum(b["chapters"] for b in nt_books)
        fetched = 0
        console.print(
            f"[bold cyan]Crawling {len(nt_books)} NT books ({total_chapters} chapters) from greekbible.com...[/bold cyan]"
        )

        for book in nt_books:
            code = book["code"]
            slug = NT_SLUGS[code]
            for chapter in range(1, book["chapters"] + 1):
                cache_path = os.path.join(self.raw_dir, f"{code}_{chapter:03d}.html")
                url = f"{self.BASE_URL}/{slug}/{chapter}"
                html = self.fetch_page(url, cache_path)
                if html:
                    fetched += 1
                else:
                    console.print(f"[red]Failed to fetch {code} {chapter} ({url})[/red]")
            console.print(f"[green]Cached NT {code} ({book['chapters']} ch)[/green]")

        console.print(
            f"[bold green]NT crawl complete: {fetched}/{total_chapters} chapters cached.[/bold green]"
        )

