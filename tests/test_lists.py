from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build import ROOT, build
from name_lists import TITLES


class PetLists(unittest.TestCase):
    def test_completed_years_and_selection(self):
        build()
        dist = ROOT / "dist"
        home = (dist / "index.html").read_text()
        for slug in TITLES:
            route = f"lists/{slug}/"
            page = (dist / route / "index.html").read_text()
            self.assertIn(f'./{route}', home)
            self.assertIn(f'rel="canonical" href="https://coolcode.ca/petnamewaves/{route}"', page)
            self.assertIn("Open Government Licence – Toronto", page)
            self.assertNotIn("year=2026", page)
            if slug == "shared-cat-dog-names":
                size = 120
                self.assertIn("lists=both", page)
                self.assertIn("6 made both top tens", page)
            elif slug == "luna-vs-charlie":
                size = 14
                for y in range(2012, 2026):
                    self.assertIn(f"mode=count&amp;year={y}&amp;", page)
                self.assertIn("2021 and dog licences in 2023", page)
            else:
                size = 25
                self.assertIn("name=Luna", page)
                self.assertIn("No. 14 to No. 5" if "dog" in slug else "each had 84", page)
            self.assertEqual(page.count('<th scope="row">'), size)
