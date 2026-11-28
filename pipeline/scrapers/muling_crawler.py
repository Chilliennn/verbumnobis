import os

from pipeline.normalizers.sigao_codes import SIGAO_CANON
from pipeline.scrapers.base_crawler import BaseCrawler
from rich.console import Console

console = Console()


class MulingCrawler(BaseCrawler):
    def __init__(self):
        super().__init__(raw_dir="pipeline/data/01_raw/muling", delay=0.5)
        self.base_url = "https://www.wanyouzhenyuan.cn/index.php"

    def crawl_book(self, book_code: str) -> list[str]:
        book = next((item for item in SIGAO_CANON if item["code"] == book_code), None)
        if not book:
            raise ValueError(f"Book {book_code} not recognized")

        console.print(
            f"[cyan]Downloading Muling {book['name']} ({book_code}): "
            f"{book['chapters']} chapters...[/cyan]"
        )

        failed_urls: list[str] = []
        for chapter in range(1, book["chapters"] + 1):
            url = (
                f"{self.base_url}?m=bible&version=muling"
                f"&template={book['template_id']}&chapter={chapter}"
            )
            filename = f"{book_code}_{chapter:03d}.html"
            destination = os.path.join(self.raw_dir, filename)

            if os.path.exists(destination):
                if os.path.getsize(destination) > 500:
                    continue
                # Remove truncated/empty cached file so BaseCrawler.fetch_page re-fetches it.
                os.remove(destination)

            html = self.fetch_page(url, destination)
            if not html or len(html) <= 500:
                console.print(f"[red]Failed to download Muling chapter: {url}[/red]")
                failed_urls.append(url)

        return failed_urls
