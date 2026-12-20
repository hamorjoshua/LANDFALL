import unittest
from sea import Ship
from controls import opening
from player import decide, play

DECKS = ["VTPGCFND", "MGDFPTNCV", "SDFPCGNTMV", "TGDFPVNCMS"]
CLOTH = ["VTPGCFND", "MDVTCFGNP", "ATVCFGNDPM", "SNMDGVTCFPA", "XVTGCFNDPMSA"]


def sail(ship, route, *actions):
    for port, trade in zip(route, actions, strict=True):
        ship.call(port, trade)


def standard(better=False, short=False):
    s = Ship(decks=DECKS)
    opening(s, better)
    sail(s, "GDMF", "S", "", "weave", "wool")
    s.home(["", "", "dye", ""])
    s.support("P", "DF")
    assert s.hand == list("SCGN")
    sail(s, "NSM", "", "", "weave")
    s.home(["", "fit", "inspect"])
    s.call("T", "timber")
    if not short:
        s.call("G")
    s.support("P", "DF")
    sail(s, "VC", "", "barrel")
    s.home(["", "wine", ""] if short else ["", "wine", "sell v", ""], sell="*")
    return s


def cloth_first(support="AX", timber_first=False):
    # Preserve each remaining card's relative position in the published deal.
    decks = ["".join(c for c in deck if c not in "AX" or c in support) for deck in CLOTH]
    s = Ship(cloth_first=True, decks=decks)
    s.call("G", "M")
    s.support("P", "C")
    s.call("F", "wool")
    s.home(["", ""])
    sail(s, "DM", "", "weave")
    s.home(["", "dye"], buy="A" if "A" in support else "")
    if "A" in support:
        s.support("A")
    sail(s, "TVCF", "timber", "sell timber", "barrel", "free wool" if "A" in support else "wool")
    s.home(["", "", "wine", "timber"], buy="S")
    sail(s, "NSM", "", "", "weave")
    s.home(["", "fit", "inspect"], buy="X" if "X" in support else "")
    if timber_first:
        sail(s, "TV", "timber", "")
    else:
        sail(s, "VT", "", "timber")
    if "X" in support:
        s.support("X", "T")
    s.call("C", "barrel")
    s.home(["", "wine", ""] if timber_first else ["", "", "wine"], sell="*")
    return s


class Replays(unittest.TestCase):
    def test_original_and_better(self):
        for better in (False, True):
            s = standard(better)
            self.assertEqual(s.result, "win")
            self.assertEqual([r["day"] for r in s.log], [8,16,22,30])
            self.assertEqual([r["cargo"] for r in s.log], ["tw","tw","",""])
            self.assertEqual([r["cash"] for r in s.log],
                             [14,23,44,53] if better else [12,21,42,51])
        calls = [c for r in standard().log for c in r["calls"]]
        self.assertEqual([c[0] for c in calls if c[-1]], [5,6,13,14,18])
        self.assertEqual(sum(not c[2] for c in calls), 15)
        self.assertEqual([c[4] for c in calls[:8]], [6,6,5,3,3,3,3,5])

    def test_shorter_and_first_return(self):
        s = standard(short=True)
        self.assertEqual((s.result, s.day, s.cash), ("win", 28, 50))
        s = Ship()
        sail(s, "VC", "", "barrel")
        s.home(["", "wine"])
        self.assertEqual((s.day, s.cash), (4, 20))

    def test_cloth_first(self):
        s = cloth_first()
        self.assertEqual([r["cash"] for r in s.log], [1,15,23,43,51])
        self.assertEqual([r["day"] for r in s.log], [4,8,16,22,28])
        self.assertEqual([r["cargo"] for r in s.log], ["tw","t","tw","",""])
        self.assertEqual(s.result, "win")

    def test_cloth_first_without_charters(self):
        for support, reorder, cash in [("X", False, 51), ("A", False, 50),
                                       ("", False, 50), ("", True, 52)]:
            with self.subTest(support=support, reorder=reorder):
                s = cloth_first(support, reorder)
                self.assertEqual((s.result, s.day, s.cash, s.cargo), ("win", 28, cash, ""))
                self.assertEqual(s.log[-1]["route"], "TVC" if reorder else "VTC")

    def test_capacity_deadline_and_charter(self):
        s = Ship()
        sail(s, "VCTF", "", "barrel", "timber", "wool")
        with self.assertRaises(ValueError):
            s.call("N", "wool")
        s.call("G", "X")
        with self.assertRaises(ValueError):
            s.call("D")
        s.home(["", "", "", "", "wine"])
        self.assertEqual(s.day, 10)
        self.assertNotIn("v", s.due)
        self.assertEqual(s.hand[0], "X")
        with self.assertRaises(ValueError):
            s.support("X", "C")

    def test_hidden_order_cannot_affect_decision(self):
        s = Ship()
        sail(s, "TVCG", "timber", "sell timber", "barrel", "L")
        s.home(["", "", "wine", "timber"])
        self.assertEqual((s.cash, s.cargo, s.day), (19, "t", 8))
        v = s.view()
        s._pile.reverse()
        self.assertEqual(v, s.view())
        self.assertEqual(decide(v), decide(s.view()))
        self.assertFalse(hasattr(v, "_pile"))

    def test_adaptive_routes(self):
        games = [play(i) for i in range(40)]
        self.assertGreater(len({g.log[1]["route"] for g in games}), 5)
        self.assertTrue(any(g.result == "win" and len(g.log) == 3 for g in games))
        for g in games:
            self.assertTrue(all(len(c[3]) <= 3 and c[4] >= 0 for r in g.log for c in r["calls"]))


    def test_replanning_from_both_openings(self):
        for published, routes, cash in [(True, ["TVCF", "FGDM", "NVCDFSM"], 52),
                                         (False, ["TVCG", "FGDL", "CNVDFSL"], 51)]:
            s = play(0, published=published)
            self.assertEqual([r["route"] for r in s.log], routes)
            self.assertEqual((s.result, s.cash, s.day, s.due), ("win", cash, 30, {}))
        self.assertEqual(play(148).result, "cash")
        self.assertEqual(play(1787).result, "blocked rig")

    def test_naval_yard_and_no_borrowing(self):
        s = Ship()
        with self.assertRaises(ValueError):
            s.trade("N", "fit", True)
        s.cargo = "ct"
        with self.assertRaises(ValueError):
            s.trade("N", "fit", True)
        s.cash = 10
        s.trade("N", "fit", True)
        self.assertEqual((s.cargo, s.cash), ("r", 0))


if __name__ == "__main__":
    unittest.main()
