"""Reproduce the four fixed trading strategies in DESIGN.md."""
from sea import Ship


def opening(ship, better):
    if better:
        for port, action in zip("TVCF", ("timber", "sell timber", "barrel", "wool")):
            ship.call(port, action)
        ship.home(["", "", "wine", "timber"], buy="M")
    else:
        for port, action in zip("VCTF", ("", "barrel", "timber", "wool")):
            ship.call(port, action)
        ship.home(["", "", "", "wine"], buy="M")


def play(seed, better=True, pilot=True):
    s = Ship(seed)
    opening(s, better)
    for i, (pair, extra) in enumerate([("DM", "G"), ("SM", "N"), ("VC", "G")], 2):
        need_t = i == 4
        while True:
            v = s.view()
            spare = (v.deadline - v.day - len(v.route)) // 2 - 2 - int(need_t)
            if spare < 0:
                s.result = f"time on voyage {i}"
                return s
            if not need_t and set(pair).issubset(v.hand):
                if spare and extra in v.hand and (i != 4 or v.cash < 39):
                    s.call(extra, "S" if i == 2 else "")
                s.call(pair[0])
                s.call(pair[1], "weave" if i < 4 else "barrel")
                break
            if pilot and "P" in v.hand:
                protect = pair + extra + "P" + ("T" if need_t else "")
                s.support("P", "".join(c for c in v.hand if c not in protect)[:2])
            elif need_t and "T" in v.hand:
                s.call("T", "timber")
                need_t = False
            elif extra in v.hand:
                s.call(extra, "S" if i == 2 else "")
            else:
                port = next((c for c in v.hand if c not in pair + "P"), None)
                if port is None:
                    s.result = f"time on voyage {i}"
                    return s
                s.call(port)
        actions = [{"M": "wool", "D": "dye"}, {"S": "fit", "N": "inspect"},
                   {"V": "wine", "G": "sell v"}][i - 2]
        s.home([actions.get(p, "") for p in reversed(s.route)],
               sell="*" if i == 4 else "", buy="S" if i == 2 and not s.booked else "")
    if s.result != "win":
        s.result = "cash"
    return s
