import copy
from datetime import date
import unittest

from update_polls import refresh


TODAY = date(2026, 12, 4)
CATALOG = {"a": "Édouard Exemple", "b": "Émilie Autre", "c": "Charles Test"}
OFFICIAL = {
    "id": "official", "label": "Sondage officiel", "sourceDate": "2026-12-01",
    "fieldStart": "2026-11-25", "fieldEnd": "2026-11-26", "sample": 700,
    "sourceUrl": "https://example.test/notice.pdf", "notes": "Notice originale",
    "candidateIds": ["a", "b"], "values": {"a": 55, "b": 45},
}


def feed(day, names=None, rows=None, duplicates=False):
    names = names or ["Edouard Exemple", "Émilie Autre"]
    rows = rows or [{"candidat": n, "intentions": 60 if i == 0 else 40}
                    for i, n in enumerate(names)]
    poll = {"poll_id": day, "tour": "1er Tour", "fin_enquete": day,
            "echantillon": 1000, "hypothese": "same",
            "institut": "Institut", "candidats": rows}
    return {"hypotheses": [{"id": "same", "candidates": names}],
            "polls": [poll, copy.deepcopy(poll)] if duplicates else [poll]}


class RefreshTests(unittest.TestCase):
    def setUp(self):
        self.data = {"defaultConfiguration": "official",
                     "configurations": [copy.deepcopy(OFFICIAL)]}

    def test_old_equal_and_different_lineups_never_replace_snapshot(self):
        for upstream in [feed("2026-11-19"), feed("2026-11-26"),
                         feed("2026-12-03", ["Edouard Exemple", "Charles Test"])]:
            self.assertEqual(refresh(self.data, CATALOG, upstream, TODAY), [])
            self.assertEqual(self.data["configurations"], [OFFICIAL])
            self.assertEqual(self.data["defaultConfiguration"], "official")

    def test_new_same_lineup_creates_separate_average_and_preserves_notice(self):
        self.assertEqual(refresh(self.data, CATALOG, feed("2026-12-02", duplicates=True), TODAY),
                         ["auto-official"])
        self.assertEqual(self.data["configurations"][0], OFFICIAL)
        average = self.data["configurations"][1]
        self.assertEqual(average["fieldEnd"], "2026-12-02")
        self.assertEqual(average["sourceDate"], "2026-12-04")
        self.assertEqual(average["values"], {"a": 60, "b": 40})
        self.assertEqual(average["pollCount"], 1)
        self.assertNotIn("sample", average)
        self.assertNotIn("notes", average)
        self.assertEqual(self.data["defaultConfiguration"], "auto-official")
        self.assertEqual(refresh(self.data, CATALOG, feed("2026-12-01"), TODAY), [])
        self.assertEqual(refresh(self.data, CATALOG, feed("2026-12-03"), TODAY), ["auto-official"])
        self.assertEqual(len(self.data["configurations"]), 2)
        self.assertEqual(self.data["configurations"][1]["fieldEnd"], "2026-12-03")

    def test_partial_and_future_feeds_preserve_local_data(self):
        for upstream in [feed("2026-12-03", rows=[{"candidat": "Édouard Exemple", "intentions": 60}]),
                         feed("2026-12-05"),
                         feed("2026-12-03", rows=[{"candidat": "Édouard Exemple", "intentions": 60},
                                                   {"candidat": "Émilie Autre", "intentions": 35}])]:
            self.assertEqual(refresh(self.data, CATALOG, upstream, TODAY), [])
        self.assertEqual(self.data["configurations"], [OFFICIAL])
        with self.assertRaises(ValueError):
            refresh(self.data, CATALOG, {"hypotheses": [], "polls": []}, TODAY)
        self.assertEqual(self.data["configurations"], [OFFICIAL])

    def test_new_alternative_never_displaces_default(self):
        alternative = {**copy.deepcopy(OFFICIAL), "id": "alternative", "candidateIds": ["a", "c"],
                       "values": {"a": 50, "c": 50}}
        self.data["configurations"].append(alternative)
        self.assertEqual(refresh(self.data, CATALOG, feed("2026-12-03", ["Edouard Exemple", "Charles Test"]), TODAY),
                         ["auto-alternative"])
        self.assertEqual(self.data["defaultConfiguration"], "official")


if __name__ == "__main__":
    unittest.main()
