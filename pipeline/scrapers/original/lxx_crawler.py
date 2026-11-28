import json
import os
import time

import httpx
from rich.console import Console

console = Console()

LXX_BOOKS: dict[str, tuple[str, int]] = {
    "TOB": ("Tobit", 14),
    "JDT": ("Judith", 16),
    "WIS": ("Wisdom", 19),
    "SIR": ("Sirach", 51),
    "BAR": ("Baruch", 5),
    "1MA": ("1-Maccabees", 16),
    "2MA": ("2-Maccabees", 15),
}


class OriginalLXXCrawler:
    """Crawls Deuterocanonical & Greek OT additions from thehistoricfaith.com API."""

    BASE_URL = "https://thehistoricfaith.com/api/bible/lxx-tokens"

    def __init__(
        self,
        raw_dir: str = "pipeline/data/01_raw/original/lxx",
        delay: float = 0.6,
    ):
        self.raw_dir = raw_dir
        self.delay = delay
        os.makedirs(self.raw_dir, exist_ok=True)
        self.client = httpx.Client(
            headers={"Accept": "application/json"},
            timeout=20.0,
            follow_redirects=True,
        )

    def _fetch_json(self, slug: str, remote_ch: int, cache_path: str) -> bool:
        if os.path.exists(cache_path):
            return True
        time.sleep(self.delay)
        url = f"{self.BASE_URL}/{slug}/{remote_ch}?v=7"
        for attempt in range(3):
            try:
                resp = self.client.get(url)
                if resp.status_code == 200:
                    data = resp.json()
                    if data.get("success") and data.get("verses"):
                        with open(cache_path, "w", encoding="utf-8") as f:
                            json.dump(data, f, ensure_ascii=False)
                        return True
                console.print(f"[yellow]Attempt {attempt+1} unexpected response for {url}[/yellow]")
                time.sleep(1.5 * (attempt + 1))
            except Exception as exc:
                console.print(f"[red]Attempt {attempt+1} failed for {url}: {exc}[/red]")
                time.sleep(2)
        return False

    def crawl(self, books: list[str] | None = None) -> None:
        allowed = set(books) if books else None
        tasks: list[tuple[str, int, str, int]] = []

        for code, (slug, chapters) in LXX_BOOKS.items():
            if allowed and code not in allowed:
                continue
            for ch in range(1, chapters + 1):
                tasks.append((code, ch, slug, ch))

        # Baruch chapter 6 in CANON_73 is Letter of Jeremiah chapter 1
        if not allowed or "BAR" in allowed:
            tasks.append(("BAR", 6, "Letter-of-Jeremiah", 1))

        # Esther Greek (chapters 1-10 include Additions A-F)
        if not allowed or "EST" in allowed:
            for ch in range(1, 11):
                tasks.append(("EST", ch, "Esther-Greek", ch))

        # Daniel Greek additions (ch 3 has Prayer of Azariah/Song of Three, ch 13 Susanna, ch 14 Bel & Dragon)
        if not allowed or "DAN" in allowed:
            for ch in (3, 13, 14):
                tasks.append(("DAN", ch, "Daniel-Greek", ch))

        console.print(f"[bold cyan]Crawling {len(tasks)} LXX Greek chapters from thehistoricfaith.com...[/bold cyan]")
        ok_count = 0
        for code, local_ch, slug, remote_ch in tasks:
            cache_path = os.path.join(self.raw_dir, f"{code}_{local_ch:03d}.json")
            if self._fetch_json(slug, remote_ch, cache_path):
                ok_count += 1
            else:
                console.print(f"[red]Failed LXX {code} {local_ch} ({slug}/{remote_ch})[/red]")

        console.print(f"[bold green]LXX crawl complete: {ok_count}/{len(tasks)} chapters cached.[/bold green]")

