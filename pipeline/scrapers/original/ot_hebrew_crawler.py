import os
import time

import httpx
from rich.console import Console

console = Console()

# 38 Masoretic OT books on mechon-mamre.org (EST uses Esther-Greek for Catholic canon;
# DAN 1-2, 4-12 use Hebrew, while DAN 3, 13, 14 use Daniel-Greek)
MECHON_MAMRE_BOOKS: dict[str, tuple[str, int]] = {
    "GEN": ("pt01", 50),
    "EXO": ("pt02", 40),
    "LEV": ("pt03", 27),
    "NUM": ("pt04", 36),
    "DEU": ("pt05", 34),
    "JOS": ("pt06", 24),
    "JDG": ("pt07", 21),
    "RUT": ("pt29", 4),
    "1SA": ("pt08a", 31),
    "2SA": ("pt08b", 24),
    "1KI": ("pt09a", 22),
    "2KI": ("pt09b", 25),
    "1CH": ("pt25a", 29),
    "2CH": ("pt25b", 36),
    "EZR": ("pt35a", 10),
    "NEH": ("pt35b", 13),
    "JOB": ("pt27", 42),
    "PSA": ("pt26", 150),
    "PRO": ("pt28", 31),
    "ECC": ("pt31", 12),
    "SNG": ("pt30", 8),
    "ISA": ("pt10", 66),
    "JER": ("pt11", 52),
    "LAM": ("pt32", 5),
    "EZK": ("pt12", 48),
    "DAN": ("pt34", 12),
    "HOS": ("pt13", 14),
    "JOL": ("pt14", 4),
    "AMO": ("pt15", 9),
    "OBA": ("pt16", 1),
    "JON": ("pt17", 4),
    "MIC": ("pt18", 7),
    "NAM": ("pt19", 3),
    "HAB": ("pt20", 3),
    "ZEP": ("pt21", 3),
    "HAG": ("pt22", 2),
    "ZEC": ("pt23", 14),
    "MAL": ("pt24", 3),
}


def _mechon_chapter_code(chapter: int) -> str:
    """Formats chapter number for mechon-mamre.org (01..99, a0..f0 for 100..150)."""
    tens = "0123456789abcdef"[chapter // 10]
    ones = str(chapter % 10)
    return f"{tens}{ones}"


class OriginalOTHebrewCrawler:
    """Crawls Hebrew/Aramaic OT chapters from mechon-mamre.org."""

    BASE_URL = "https://mechon-mamre.org/p/pt"

    def __init__(
        self,
        raw_dir: str = "pipeline/data/01_raw/original/ot",
        delay: float = 0.2,
    ):
        self.raw_dir = raw_dir
        self.delay = delay
        os.makedirs(self.raw_dir, exist_ok=True)
        self.client = httpx.Client(
            headers={
                "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
            },
            timeout=25.0,
            follow_redirects=True,
        )

    def _fetch_html(self, url: str, cache_path: str) -> bool:
        if os.path.exists(cache_path):
            return True
        time.sleep(self.delay)
        for attempt in range(3):
            try:
                resp = self.client.get(url)
                if resp.status_code == 200 and len(resp.text) > 500:
                    with open(cache_path, "w", encoding="utf-8") as f:
                        f.write(resp.text)
                    return True
                console.print(f"[yellow]Attempt {attempt+1} HTTP {resp.status_code} for {url}[/yellow]")
            except Exception as exc:
                console.print(f"[red]Attempt {attempt+1} failed for {url}: {exc}[/red]")
                time.sleep(2)
        return False

    def crawl(self, books: list[str] | None = None) -> None:
        allowed = set(books) if books else None
        target_books = [
            (code, prefix, ch_count)
            for code, (prefix, ch_count) in MECHON_MAMRE_BOOKS.items()
            if not allowed or code in allowed
        ]
        total = sum(ch_count for _, _, ch_count in target_books)
        ok_count = 0
        console.print(
            f"[bold cyan]Crawling {len(target_books)} OT Hebrew/Aramaic books ({total} chapters) from mechon-mamre.org...[/bold cyan]"
        )

        for code, prefix, ch_count in target_books:
            for ch in range(1, ch_count + 1):
                if code == "DAN" and ch == 3:
                    # DAN 3 uses Daniel-Greek to include Prayer of Azariah & Song of Three
                    continue
                cache_path = os.path.join(self.raw_dir, f"{code}_{ch:03d}.html")
                url = f"{self.BASE_URL}/{prefix}{_mechon_chapter_code(ch)}.htm"
                if self._fetch_html(url, cache_path):
                    ok_count += 1
                else:
                    console.print(f"[red]Failed OT {code} {ch} ({url})[/red]")
            console.print(f"[green]Cached OT {code} ({ch_count} ch)[/green]")

        console.print(f"[bold green]OT Hebrew crawl complete: {ok_count} chapters cached.[/bold green]")

