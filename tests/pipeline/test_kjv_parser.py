"""Run from the project root: python -m unittest tests.pipeline.test_kjv_parser"""

import os
import re
import unittest
import zipfile

from pipeline.parsers.kjv_parser import match_chapters, parse_kjv, parse_usfm
from pipeline.run_kjv import ARCHIVE


class ParseUsfmTest(unittest.TestCase):
    def test_strips_markup_and_keeps_headings_and_footnotes(self):
        chapters = parse_usfm(
            "\\id PSA\n\\c 1\n\\d A \\w Psalm|strong=\"H4210\"\\w*\n\\q1\n"
            "\\v 1 ¶ The \\nd \\+w LORD|strong=\"H3068\"\\+w*\\nd* \\add is\\add* good"
            "\\f + \\fr 1.1 \\ft good: or, kind\\f*\n\\p\n\\v 2 Amen.\n\\s1 The end"
        )
        self.assertEqual(
            chapters,
            {
                1: [
                    {"verse": 1, "heading": "A Psalm", "text": "The LORD is good", "footnotes": ["good: or, kind"]},
                    {"verse": 2, "heading": None, "text": "Amen.", "footnotes": ["The end"]},
                ]
            },
        )

    def test_refuses_to_renumber_when_verse_totals_differ(self):
        verses = [{"verse": 1, "text": "x"}] * 20
        with self.assertRaises(ValueError):
            match_chapters("MAL", {3: verses, 4: verses})


@unittest.skipUnless(os.path.exists(ARCHIVE), "KJV source archive not downloaded")
class FullArchiveTest(unittest.TestCase):
    def test_loses_no_verses(self):
        with zipfile.ZipFile(ARCHIVE) as archive:
            source = sum(
                len(re.findall(r"\\v \d+", archive.read(name).decode("utf-8-sig")))
                for name in archive.namelist()
                if name.endswith(".usfm") and name[3:6] not in ("FRT", "1ES", "2ES", "MAN")
            )
        exported = sum(len(v) for book in parse_kjv(ARCHIVE).values() for v in book.values())
        # Two joins: Daniel 3:52, and Baruch 6's title becoming a heading
        self.assertEqual(exported, source - 2)


if __name__ == "__main__":
    unittest.main()
