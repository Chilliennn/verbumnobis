import json
import os
import re

from rich.console import Console

console = Console()


class OriginalLXXParser:
    """Parses thehistoricfaith.com lxx-tokens JSON into normalized chapter JSON."""

    def __init__(
        self,
        raw_dir: str = "pipeline/data/01_raw/original/lxx",
        out_dir: str = "pipeline/data/02_intermediate/original",
    ):
        self.raw_dir = raw_dir
        self.out_dir = out_dir
        os.makedirs(self.out_dir, exist_ok=True)

    @staticmethod
    def _parse_verses_dict(verses_obj: dict) -> list[dict]:
        verses: list[dict] = []
        sortable: list[tuple[int, str]] = []
        for k in verses_obj.keys():
            if str(k).isdigit():
                sortable.append((int(k), str(k)))
        sortable.sort(key=lambda item: item[0])

        for verse_num, key in sortable:
            tokens = verses_obj.get(key) or []
            words = [
                str(tok.get("word", "")).strip()
                for tok in tokens
                if isinstance(tok, dict) and str(tok.get("word", "")).strip()
            ]
            text = re.sub(r"\s+", " ", " ".join(words)).strip()
            if text:
                verses.append(
                    {
                        "verse": verse_num,
                        "heading": None,
                        "text": text,
                        "footnotes": [],
                    }
                )
        return verses

    def parse_all(self, books: list[str] | None = None) -> int:
        allowed = set(books) if books else None
        parsed_count = 0

        for fname in sorted(os.listdir(self.raw_dir)):
            if not fname.endswith(".json"):
                continue
            stem = fname[:-5]
            if "_" not in stem:
                continue
            code, ch_str = stem.rsplit("_", 1)
            if allowed and code not in allowed:
                continue
            if not ch_str.isdigit():
                continue
            chapter = int(ch_str)

            raw_path = os.path.join(self.raw_dir, fname)
            with open(raw_path, "r", encoding="utf-8") as f:
                raw = json.load(f)

            verses_obj = raw.get("verses")
            if not isinstance(verses_obj, dict):
                continue

            verses = self._parse_verses_dict(verses_obj)
            if not verses:
                console.print(f"[yellow]Warning: no verses parsed for LXX {code} {chapter}[/yellow]")
                continue

            out_data = {
                "translationId": "original",
                "book": code,
                "chapter": chapter,
                "verses": verses,
            }
            out_path = os.path.join(self.out_dir, f"{code}_{chapter:03d}.json")
            with open(out_path, "w", encoding="utf-8") as f:
                json.dump(out_data, f, ensure_ascii=False, indent=2)
            parsed_count += 1

        console.print(f"[bold green]Parsed {parsed_count} LXX Greek chapters.[/bold green]")
        return parsed_count

