import argparse
import os

from pipeline.export_muling import export as export_muling, validate as validate_muling
from pipeline.normalizers.sigao_codes import SIGAO_CANON
from pipeline.parsers.muling_parser import MulingParser
from pipeline.scrapers.muling_crawler import MulingCrawler
from rich.console import Console

console = Console()


def main() -> None:
    parser = argparse.ArgumentParser(description="Muling Bible Ingestion Pipeline")
    parser.add_argument(
        "--stage",
        choices=["crawl", "parse", "validate", "export", "all"],
        required=True,
    )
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
        failed_urls = []
        for book_code in books:
            failed_urls.extend(crawler.crawl_book(book_code))
        if failed_urls:
            console.print(
                f"[yellow]Crawl finished with {len(failed_urls)} failed chapters.[/yellow]"
            )

    if args.stage in ("parse", "all"):
        console.print("[bold green]Stage 2: Parsing Muling chapters...[/bold green]")
        parsed = 0
        missing = 0
        failed = 0
        for book in SIGAO_CANON:
            if book["code"] in books:
                for chapter in range(1, book["chapters"] + 1):
                    filename = f"{book['code']}_{chapter:03d}.html"
                    raw_path = os.path.join(dom_parser.raw_dir, filename)
                    if not os.path.exists(raw_path):
                        missing += 1
                        continue
                    try:
                        dom_parser.parse_chapter_file(filename)
                        parsed += 1
                    except Exception as exc:
                        failed += 1
                        console.print(f"[red]Failed to parse {filename}: {exc}[/red]")
        console.print(
            f"[cyan]Parsed {parsed} chapters (missing raw: {missing}, failed: {failed}).[/cyan]"
        )

    if args.stage == "validate":
        validate_muling(verbose=True)

    if args.stage == "export":
        export_muling()

    console.print("[bold cyan]Muling pipeline process completed.[/bold cyan]")


if __name__ == "__main__":
    main()
