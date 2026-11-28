import json
import os
import shutil

from rich.console import Console

from pipeline.normalizers.book_codes import CANON_73

console = Console()

SRC_DIR = "pipeline/data/02_intermediate/original"
DEST_ROOT = "public/data/translations/original"
REGISTRY_PATH = "public/data/translations.json"
AVAILABILITY_PATH = "public/data/availability.json"

ORIGINAL_METADATA = {
    "id": "original",
    "name": "Original (Hebrew / Aramaic / Greek)",
    "language": "el",
    "languageName": "Original",
    "direction": "ltr",
    "hasHeadings": False,
    "hasFootnotes": False,
    "copyright": "Public Domain",
}


def export() -> None:
    os.makedirs(DEST_ROOT, exist_ok=True)
    available_books: list[str] = []

    for book in CANON_73:
        code = book["code"]
        expected_chapters = book["chapters"]
        copied = 0
        book_dest = os.path.join(DEST_ROOT, code)

        for chapter in range(1, expected_chapters + 1):
            src = os.path.join(SRC_DIR, f"{code}_{chapter:03d}.json")
            if not os.path.exists(src):
                continue
            os.makedirs(book_dest, exist_ok=True)
            shutil.copyfile(src, os.path.join(book_dest, f"{chapter}.json"))
            copied += 1

        if copied == expected_chapters:
            available_books.append(code)
        elif copied > 0:
            console.print(
                f"[yellow]Partial book {code}: {copied}/{expected_chapters} chapters[/yellow]"
            )

    with open(REGISTRY_PATH, "r", encoding="utf-8") as f:
        registry = json.load(f)
    registry = [entry for entry in registry if entry.get("id") != "original"]
    registry.append(ORIGINAL_METADATA)
    with open(REGISTRY_PATH, "w", encoding="utf-8") as f:
        json.dump(registry, f, ensure_ascii=False, indent=2)

    with open(AVAILABILITY_PATH, "r", encoding="utf-8") as f:
        availability = json.load(f)
    availability["original"] = available_books
    with open(AVAILABILITY_PATH, "w", encoding="utf-8") as f:
        json.dump(availability, f, ensure_ascii=False, indent=2)

    console.print(
        f"[bold green]Exported Original to {DEST_ROOT}; "
        f"{len(available_books)} complete books available[/bold green]"
    )


if __name__ == "__main__":
    export()

