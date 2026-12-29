"""Builds the King James Version from eBible.org's public-domain USFM files.

Download https://ebible.org/Scriptures/eng-kjv_usfm.zip to ARCHIVE first.
"""

import json
import os

from pipeline.parsers.kjv_parser import parse_kjv

ARCHIVE = "pipeline/data/01_raw/kjv/eng-kjv_usfm.zip"
DEST_ROOT = "public/data/translations/kjv"
REGISTRY_PATH = "public/data/translations.json"
AVAILABILITY_PATH = "public/data/availability.json"

KJV_METADATA = {
    "id": "kjv",
    "name": "King James Version (with Deuterocanon)",
    "language": "en",
    "languageName": "English",
    "direction": "ltr",
    "hasHeadings": True,
    "hasFootnotes": True,
    "copyright": "Public Domain (outside the UK)",
}


def read_json(path: str):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def write_json(path: str, data) -> None:
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def main() -> None:
    books = parse_kjv(ARCHIVE)
    for code, chapters in books.items():
        os.makedirs(os.path.join(DEST_ROOT, code), exist_ok=True)
        for chapter, verses in chapters.items():
            write_json(
                os.path.join(DEST_ROOT, code, f"{chapter}.json"),
                {"translationId": "kjv", "book": code, "chapter": chapter, "verses": verses},
            )

    registry = [entry for entry in read_json(REGISTRY_PATH) if entry["id"] != "kjv"]
    write_json(REGISTRY_PATH, [*registry, KJV_METADATA])
    write_json(AVAILABILITY_PATH, {**read_json(AVAILABILITY_PATH), "kjv": list(books)})
    print(f"Exported KJV: {len(books)} books, {sum(map(len, books.values()))} chapters")


if __name__ == "__main__":
    main()
