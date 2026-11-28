import json
import os
import re

from bs4 import BeautifulSoup


class MulingParser:
    def __init__(self):
        self.raw_dir = "pipeline/data/01_raw/muling"
        self.out_dir = "pipeline/data/02_intermediate/muling"
        os.makedirs(self.out_dir, exist_ok=True)

    def parse_chapter_file(self, filename: str) -> dict:
        match = re.fullmatch(r"([A-Z0-9]{3})_(\d{3})\.html", filename)
        if not match:
            raise ValueError(f"Invalid Muling chapter filename: {filename}")

        book_code, chapter_text = match.groups()
        chapter = int(chapter_text)
        file_path = os.path.join(self.raw_dir, filename)
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"Muling chapter file missing: {file_path}")

        with open(file_path, "r", encoding="utf-8") as source:
            soup = BeautifulSoup(source.read(), "lxml")

        content = soup.find("div", class_="article-content")
        if not content:
            raise ValueError(f"No article-content in Muling chapter {filename}")

        annotation_container = content.find("div", class_="annotations")
        annotations = {}
        if annotation_container:
            annotations = {
                item["id"]: item.get_text(" ", strip=True)
                for item in annotation_container.find_all("li", id=True)
            }
            annotation_container.decompose()

        verses = []
        pending_heading = None

        for element in content.children:
            if not element.name:
                continue

            if element.name == "h4":
                heading = element.get_text(" ", strip=True)
                if heading:
                    pending_heading = heading
            elif element.name == "p":
                for span in element.find_all("span", attrs={"value": True}):
                    try:
                        verse_number = int(span["value"])
                    except (ValueError, KeyError):
                        continue

                    footnotes = []
                    for marker in span.find_all("a", class_="annotation"):
                        target = marker.get("href", "").rsplit("#", 1)[-1]
                        note = annotations.get(target)
                        if note:
                            footnotes.append(note)
                        marker.decompose()

                    verse_text = re.sub(r"\s+", " ", span.get_text(strip=True))
                    if verse_text:
                        verses.append({
                            "verse": verse_number,
                            "heading": pending_heading,
                            "text": verse_text,
                            "footnotes": footnotes,
                        })
                        pending_heading = None

        unique_verses = []
        seen = set()
        for verse in verses:
            if verse["verse"] not in seen:
                unique_verses.append(verse)
                seen.add(verse["verse"])

        if not unique_verses:
            raise ValueError(f"No verses found in Muling chapter {filename}")

        output = {
            "translationId": "muling",
            "book": book_code,
            "chapter": chapter,
            "verses": unique_verses,
        }

        destination = os.path.join(self.out_dir, f"{book_code}_{chapter:03d}.json")
        with open(destination, "w", encoding="utf-8") as target:
            json.dump(output, target, ensure_ascii=False, indent=2)

        return output
