import argparse

from pipeline.export_original import export
from pipeline.parsers.original.nt_parser import OriginalNTParser
from pipeline.scrapers.original.nt_crawler import OriginalNTCrawler


def main() -> None:
    parser = argparse.ArgumentParser(
        description="VerbumNobis Original-language ingestion pipeline"
    )
    parser.add_argument(
        "--stage",
        choices=["crawl", "parse", "export", "all"],
        default="all",
    )
    parser.add_argument(
        "--books",
        nargs="*",
        default=None,
        help="Optional list of OSIS book codes to process (e.g. MAT MRK)",
    )
    args = parser.parse_args()

    stages = (
        ["crawl", "parse", "export"]
        if args.stage == "all"
        else [args.stage]
    )

    if "crawl" in stages:
        OriginalNTCrawler().crawl(books=args.books)
    if "parse" in stages:
        OriginalNTParser().parse_all(books=args.books)
    if "export" in stages:
        export()


if __name__ == "__main__":
    main()

