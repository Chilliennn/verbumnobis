import argparse

from pipeline.export_original import export
from pipeline.parsers.original.lxx_parser import OriginalLXXParser
from pipeline.parsers.original.nt_parser import OriginalNTParser
from pipeline.parsers.original.ot_hebrew_parser import OriginalOTHebrewParser
from pipeline.scrapers.original.lxx_crawler import OriginalLXXCrawler
from pipeline.scrapers.original.nt_crawler import OriginalNTCrawler
from pipeline.scrapers.original.ot_hebrew_crawler import OriginalOTHebrewCrawler


def main() -> None:
    parser = argparse.ArgumentParser(
        description="VerbumNobis Original-language ingestion pipeline"
    )
    parser.add_argument(
        "--corpus",
        choices=["nt", "lxx", "ot", "all"],
        default="all",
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

    corpora = ["nt", "lxx", "ot"] if args.corpus == "all" else [args.corpus]
    stages = ["crawl", "parse", "export"] if args.stage == "all" else [args.stage]

    if "crawl" in stages:
        if "nt" in corpora:
            OriginalNTCrawler().crawl(books=args.books)
        if "lxx" in corpora:
            OriginalLXXCrawler().crawl(books=args.books)
        if "ot" in corpora:
            OriginalOTHebrewCrawler().crawl(books=args.books)

    if "parse" in stages:
        if "nt" in corpora:
            OriginalNTParser().parse_all(books=args.books)
        if "lxx" in corpora:
            OriginalLXXParser().parse_all(books=args.books)
        if "ot" in corpora:
            OriginalOTHebrewParser().parse_all(books=args.books)

    if "export" in stages:
        export()


if __name__ == "__main__":
    main()
