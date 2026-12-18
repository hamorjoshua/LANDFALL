"""LANDFALL 0.2. Lowercase cargo IDs, uppercase port and support IDs."""
from dataclasses import dataclass
from functools import lru_cache
from random import Random

START = "VTPGCFND"
SPOT = dict(t=1, w=2, b=3, c=4, v=7, d=8, r=10)
FEE = dict(M=5, L=4, S=7, X=1, A=2)
PAY = dict(v=12, d=14, r=16)
PORTS = frozenset("VTGCFNDMLS")
# Trade names are logged verbatim. Inputs, outputs, net cash.
OUT = {
    "V": {"sell timber": ("t", "", 4)}, "T": {"timber": ("", "t", -1)},
    "C": {"barrel": ("t", "b", 0)}, "F": {"wool": ("", "w", -2)},
    "N": {"timber": ("", "t", -3), "wool": ("", "w", -3)},
    "D": {"sell wool": ("w", "", 4)}, "M": {"weave": ("w", "c", 0)},
    "L": {"wool": ("", "w", -2)}, "S": {"sell cloth": ("c", "", 6)},
}
BACK = {
    "V": {"wine": ("b", "v", 0)}, "T": {"timber": ("", "t", -2)},
    "G": {"sell " + good: (good, "", price + 1) for good, price in SPOT.items()},
    "C": {"sell barrel": ("b", "", 4)}, "F": {"wool": ("", "w", -3)},
    "N": {"inspect": ("r", "r", 3), "fit": ("ct", "r", -10)},
    "D": {"dye": ("c", "d", 0)}, "M": {"wool": ("", "w", -2)},
    "L": {"weave": ("w", "c", -1)}, "S": {"fit": ("ct", "r", 0)},
}


@lru_cache(4096)
def trades(port, inward, previous, cargo, voucher=False):
    """Enumerate legal cargo exchanges before checking affordability."""
    options = [("", cargo, 0, False)]
    for name, (inputs, outputs, change) in (BACK if inward else OUT).get(port, {}).items():
        if not all(g in cargo for g in inputs) or len(cargo) - len(inputs) + len(outputs) > 3:
            continue
        new = cargo
        for g in inputs:
            new = new.replace(g, "", 1)
        if inward and ((port == "V" and previous == "C") or
                       (port in "DS" and previous in ("L", "M"))):
            change += 2
        new = "".join(sorted(new + outputs))
        options.append((name, new, change, False))
        if voucher and name in ("timber", "wool"):
            options.append(("free " + name, new, 0, True))
    return tuple(options)


@dataclass(frozen=True)
class View:
    day: int
    deadline: int
    cash: int
    cargo: str
    hand: tuple
    unseen: frozenset
    route: str
    outstanding: frozenset
    owned: frozenset
    booked: str


class Ship:
    def __init__(self, seed=0, cloth_first=False, decks=None):
        self.rng, self.decks = Random(seed), decks
        self.due = dict(d=10, v=20, r=30) if cloth_first else dict(v=10, d=20, r=30)
        self.day, self.cash, self.cargo = 0, 6, "t"
        self.cards = list(START)
        self.result, self.log = "", []
        self.depart("")

    def depart(self, bought):
        if self.decks is not None:
            override = self.decks[len(self.log)]
            if sorted(override) != sorted(self.cards) or not override.startswith(bought):
                raise ValueError("Illegal replay deck")
            self.cards = list(override)
        self.hand, self._pile = self.cards[:4], self.cards[4:]
        self.booked, self.route, self.chart = "", "", ""
        self.voucher = False
        self.calls, self.supports = [], []
        self.ashore = False

    def view(self):
        return View(self.day, min(self.due.values(), default=30), self.cash, self.cargo,
                    tuple(self.hand), frozenset(self._pile), self.route,
                    frozenset(self.due), frozenset(self.cards), self.booked)

    def refill(self):
        while len(self.hand) < 4 and self._pile:
            self.hand.append(self._pile.pop(0))

    def support(self, card, targets=""):
        if self.ashore or card not in self.hand:
            raise ValueError("Unavailable support")
        if card == "P":
            if len(targets) > 2 or len(set(targets)) != len(targets) or not set(targets) <= set(self.hand) - {"P"}:
                raise ValueError("Invalid discards")
            for c in targets:
                self.hand.remove(c)
        elif card == "A" and not targets:
            self.voucher = True
        elif card == "X" and len(targets) == 1 and targets in self.route:
            self.chart = targets
        else:
            raise ValueError("Illegal support")
        self.supports.append((self.day, card, targets))
        self.hand.remove(card)
        self.refill()

    def buy(self, card, discount):
        if card not in FEE or card in self.cards or self.booked:
            raise ValueError("Unavailable charter")
        price = max(1, FEE[card] - discount)
        if price > self.cash:
            raise ValueError("Unaffordable charter")
        self.cash -= price
        self.booked = card

    def trade(self, port, name, inward, previous=""):
        actions = trades(port, inward, previous, self.cargo, self.voucher)
        legal = [a for a in actions if self.cash + a[2] >= 0]
        if port == "G" and not inward and name:
            self.buy(name, 2)
        else:
            match = next((a for a in legal if a[0] == name), None)
            if not match:
                raise ValueError(f"Cannot trade {name} at {port} with {self.cargo}")
            _, self.cargo, change, used = match
            self.cash += change
            if used:
                self.voucher = False
        forced = len(legal) == 1 and not (port == "G" and not inward and not self.booked
                  and any(max(1, price - 2) <= self.cash for c, price in FEE.items() if c not in self.cards))
        self.day += 1
        self.calls.append((self.day, port, name, self.cargo, self.cash, forced and not name))

    def call(self, port, trade=""):
        if self.ashore or port not in self.hand or port not in PORTS:
            raise ValueError("Unavailable port")
        if self.day + len(self.route) + 2 > min(self.due.values(), default=30):
            raise ValueError("Too late to return")
        self.trade(port, trade, False)
        self.route += port
        self.hand.remove(port)
        self.refill()

    def home(self, actions, sell="", buy=""):
        if self.ashore or not self.route or len(actions) != len(self.route):
            raise ValueError("Invalid return")
        self.ashore = True
        previous = ""
        for port, action in zip(reversed(self.route), actions):
            self.trade(port, action, True, previous)
            if port != self.chart:
                previous = port
        for g in list(self.due):
            if g in self.cargo:
                self.cash += PAY[g]
                self.cargo = self.cargo.replace(g, "", 1)
                del self.due[g]
        if self.day >= min(self.due.values(), default=31):
            self.result = "deadline"
        else:
            if sell == "*":
                sell = self.cargo
            for g in sell:
                if g not in self.cargo:
                    raise ValueError("Missing cargo")
                self.cargo = self.cargo.replace(g, "", 1)
                self.cash += SPOT[g]
            if not self.due and self.cash >= 48:
                self.result = "win"
            elif self.day == 30:
                self.result = "cash"
        if not self.result and buy:
            self.buy(buy, 0)
        self.log.append(dict(route=self.route, deck="".join(self.cards), calls=self.calls,
                             support=self.supports, day=self.day, cash=self.cash,
                             cargo=self.cargo, charter=self.booked))
        if not self.result:
            if len(self.log) > 1:
                self.cards.sort()
            if self.decks is None:
                self.rng.shuffle(self.cards)
            self.cards = list(self.booked) + self.cards
            self.depart(self.booked)
