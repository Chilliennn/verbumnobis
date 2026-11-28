import json
import os
import shutil

from pipeline.normalizers.sigao_codes import SIGAO_CANON
from rich.console import Console

console = Console()
SRC_DIR = "pipeline/data/02_intermediate/muling"
DEST_ROOT = "public/data/translations/muling"


def validate(verbose: bool = True) -> dict:
    """Validate parsed Muling intermediate JSON files and return summary stats."""
    complete_books = []
    incomplete_books = []
    missing_books = []
    total_chapters = 0
    total_verses = 0
    total_footnotes = 0
    issues = []

    for book in SIGAO_CANON:
        book_code = book["code"]
        expected = book["chapters"]
        found = 0

        for chapter in range(1, expected + 1):
            source = os.path.join(SRC_DIR, f"{book_code}_{chapter:03d}.json")
            if not os.path.exists(source):
                continue
            found += 1
            total_chapters += 1
            with open(source, "r", encoding="utf-8") as f:
                data = json.load(f)
            verses = data.get("verses", [])
            if not verses:
                issues.append(f"{book_code} {chapter}: empty verses")
            total_verses += len(verses)
            for v in verses:
                if not v.get("text", "").strip():
                    issues.append(f"{book_code} {chapter}:{v.get('verse')} empty text")
                total_footnotes += len(v.get("footnotes", []))

        if found == expected:
            complete_books.append(book_code)
        elif found > 0:
            incomplete_books.append((book_code, found, expected))
        else:
            missing_books.append(book_code)

    if verbose:
        console.print(
            f"[cyan]Muling validation: {len(complete_books)}/{len(SIGAO_CANON)} complete books, "
            f"{total_chapters} chapters, {total_verses} verses, {total_footnotes} footnotes[/cyan]"
        )
        for book_code, found, expected in incomplete_books:
            console.print(
                f"[yellow]Incomplete Muling book {book_code}: {found}/{expected} chapters[/yellow]"
            )
        if issues:
            console.print(f"[red]Found {len(issues)} content issues (showing first 5): {issues[:5]}[/red]")

    return {
        "complete_books": complete_books,
        "incomplete_books": incomplete_books,
        "missing_books": missing_books,
        "total_chapters": total_chapters,
        "total_verses": total_verses,
        "total_footnotes": total_footnotes,
        "issues": issues,
    }


def export() -> None:
    os.makedirs(DEST_ROOT, exist_ok=True)
    summary = validate(verbose=True)
    available_books = summary["complete_books"]

    for book in SIGAO_CANON:
        book_code = book["code"]
        if book_code not in available_books:
            continue
        book_destination = os.path.join(DEST_ROOT, book_code)
        os.makedirs(book_destination, exist_ok=True)

        for chapter in range(1, book["chapters"] + 1):
            source = os.path.join(SRC_DIR, f"{book_code}_{chapter:03d}.json")
            destination = os.path.join(book_destination, f"{chapter}.json")
            shutil.copyfile(source, destination)

    registry_path = "public/data/translations.json"
    with open(registry_path, "r", encoding="utf-8") as source:
        registry = json.load(source)
    registry = [entry for entry in registry if entry.get("id") != "muling"]
    muling_metadata = {
        "id": "muling",
        "name": "牧灵圣经",
        "language": "zh-Hans",
        "languageName": "中文 (简体)",
        "direction": "ltr",
        "hasHeadings": True,
        "hasFootnotes": True,
    }
    sigao_index = next(
        (index for index, entry in enumerate(registry) if entry.get("id") == "sigao"),
        len(registry) - 1,
    )
    registry.insert(sigao_index + 1, muling_metadata)
    with open(registry_path, "w", encoding="utf-8") as target:
        json.dump(registry, target, ensure_ascii=False, indent=2)

    availability_path = "public/data/availability.json"
    with open(availability_path, "r", encoding="utf-8") as source:
        availability = json.load(source)
    availability["muling"] = available_books
    with open(availability_path, "w", encoding="utf-8") as target:
        json.dump(availability, target, ensure_ascii=False, indent=2)

    console.print(
        f"[bold green]Exported Muling to {DEST_ROOT}; "
        f"{len(available_books)} complete books available[/bold green]"
    )


if __name__ == "__main__":
    export()
