import json
import os
import shutil

from pipeline.normalizers.sigao_codes import SIGAO_CANON
from rich.console import Console

console = Console()
SRC_DIR = "pipeline/data/02_intermediate/muling"
DEST_ROOT = "public/data/translations/muling"


def export() -> None:
    os.makedirs(DEST_ROOT, exist_ok=True)
    available_books = []

    for book in SIGAO_CANON:
        book_code = book["code"]
        book_destination = os.path.join(DEST_ROOT, book_code)
        os.makedirs(book_destination, exist_ok=True)
        copied_chapters = 0

        for chapter in range(1, book["chapters"] + 1):
            source = os.path.join(SRC_DIR, f"{book_code}_{chapter:03d}.json")
            destination = os.path.join(book_destination, f"{chapter}.json")
            if os.path.exists(source):
                shutil.copyfile(source, destination)
                copied_chapters += 1

        if copied_chapters == book["chapters"]:
            available_books.append(book_code)
        elif copied_chapters:
            console.print(
                f"[yellow]Incomplete Muling book {book_code}: "
                f"{copied_chapters}/{book['chapters']} chapters[/yellow]"
            )

    registry_path = "public/data/translations.json"
    with open(registry_path, "r", encoding="utf-8") as source:
        registry = json.load(source)
    registry = [entry for entry in registry if entry.get("id") != "muling"]
    muling_metadata = {
        "id": "muling",
        "name": "牧灵圣经",
        "language": "zh-Hans",
        "languageName": "简体中文",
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
