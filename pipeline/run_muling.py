import argparse

from pipeline.normalizers.sigao_codes import SIGAO_CANON
from pipeline.parsers.muling_parser import MulingParser
from pipeline.scrapers.muling_crawler import MulingCrawler
from rich.console import Console

console = Console()


def main() -> None:
    parser = argparse.ArgumentParser(description="Muling Bible Ingestion Pipeline")
    parser.add_argument("--stage", choices=["crawl", "parse", "all"], required=True)
    parser.add_argument("--book", help="3-letter OSIS book code (e.g. REV, GEN)")
    args = parser.parse_args()

    books = [book["code"] for book in SIGAO_CANON]
    if args.book:
        book_code = args.book.upper()
        if book_code not in {book["code"] for book in SIGAO_CANON}:
            parser.error(f"Unknown book code: {args.book}")
        books = [book_code]

    crawler = MulingCrawler()
    dom_parser = MulingParser()

    if args.stage in ("crawl", "all"):
        console.print("[bold green]Stage 1: Crawling Muling HTML pages...[/bold green]")
        for book_code in books:
            crawler.crawl_book(book_code)

    if args.stage in ("parse", "all"):
        console.print("[bold green]Stage 2: Parsing Muling chapters...[/bold green]")
        for book in SIGAO_CANON:
            if book["code"] in books:
                for chapter in range(1, book["chapters"] + 1):
                    dom_parser.parse_chapter_file(
                        f"{book['code']}_{chapter:03d}.html"
                    )

    console.print("[bold cyan]Muling pipeline process completed.[/bold cyan]")


if __name__ == "__main__":
    main()
