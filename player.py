"""Receding-horizon search. The planner only accepts a public View."""
from dataclasses import dataclass
from functools import lru_cache
from sea import Ship, SPOT, trades
from controls import opening


@dataclass(frozen=True)
class Plan:
    value: float
    out: tuple
    back: tuple
    gain: int


@lru_cache(100000)
def inward(route, cargo, previous, goal, keep_wool):
    """Optimize all return calls, including passes, for a given outward state."""
    if not route:
        if goal and goal not in cargo:
            return None
        if goal == "d" and "t" not in cargo:
            return None  # keep one timber for the rig order
        if keep_wool and "w" not in cargo:
            return None
        sale = sum(SPOT[c] for c in cargo)
        if goal:
            sale -= SPOT[goal]
            sale += 14 if goal == "d" else 16
        if goal == "d":
            sale -= SPOT["t"] + (SPOT["w"] if keep_wool else 0)
        return sale, ()
    port = route[-1]
    best = None
    for name, after, change, _ in trades(port, True, previous, cargo):
        if name == "fit" and port == "N":
            continue  # this policy has already paid for the Sailmaker
        if (name == "wool" and not keep_wool) or (name == "timber" and goal != "d"):
            continue  # cannot use a late raw purchase on these return routes
        tail = inward(route[:-1], after, port, goal, keep_wool)
        if tail is None:
            continue
        gain, back = tail
        if best is None or gain + change > best[0]:
            best = gain + change, (name,) + back
    return best


def actions(port, cargo, goal):
    if goal == "d" and port == "G":
        # S is budgeted at £7. The outward Exchange call saves £2.
        yield "S", cargo, 2
        return
    for name, after, change, _ in trades(port, False, "", cargo):
        if name == "wool" and port == "N":
            continue
        yield name, after, change


@lru_cache(100000)
def complete(route, cargo, goal, tail):
    """Search trades for the reserved pair and the entire reversed route."""
    if not tail:
        if not route:
            return None
        found = inward(route, cargo, "", goal, goal == "d" and "M" in route)
        if found is None:
            return None
        gain, back = found
        return gain, (), back
    port = tail[0]
    best = None
    for name, after, change in actions(port, cargo, goal):
        result = complete(route + port, after, goal, tail[1:])
        if result:
            gain, out, back = result
            if best is None or gain + change > best[0]:
                best = (gain + change, ((port, name),) + out, back)
    return best


def utility(goal, cash, home):
    # Reward the target, then free days. £33 covers even an uninspected
    # rig made with a £2 wool purchase, £1 weaving and £2 direct bonus.
    if goal == "d":
        return min(cash, 33) - 0.65 * home - 0.85 * max(0, home - 16)
    if cash >= 48:
        return 100 - home + 0.01 * cash
    return min(cash, 48) - 0.60 * home - (6 if home == 30 else 0)


@lru_cache(45000)
def choose(route, cargo, cash, goal, extra, tail, home, limit, min_calls):
    """Enumerate orderings and trades of visible optional ports.

    The required pair is a planning target, never a promise about the draw.
    Score after reversing, unloading and liquidating spare goods.
    """
    best = None
    if not min_calls:
        found = complete(route, cargo, goal, tail)
        if found is not None:
            gain, out, back = found
            best = Plan(utility(goal, cash + gain, home), out, back, gain)
    if home + 2 <= limit and not (best and best.value > 60):
        for p in extra:
            for name, after, change in actions(p, cargo, goal):
                if cash + change < 0:
                    continue
                option = choose(route + p, after, cash + change, goal, extra.replace(p, ""),
                                tail, home + 2, limit, max(0, min_calls - 1))
                if option and (best is None or option.value > best.value):
                    best = Plan(option.value, ((p, name),) + option.out, option.back,
                                option.gain + change)
    return best


def decide(v):
    goal = "d" if "d" in v.outstanding else "r" if "r" in v.outstanding else ""
    pair = {"d": "DL", "r": "SL", "": ""}[goal]
    if "M" in v.owned:
        pair = pair.replace("L", "M")
    # If the deadline leaves exactly the two reserved calls, use the first
    # one's refill. An unseen mill may still arrive on the very next draw.
    if pair and v.route.endswith(pair[0]):
        pair = pair[1:]
    extra = "".join(sorted(p for p in v.hand if p not in pair + "P"))
    cash = v.cash - (7 if goal == "d" and not v.booked else 0)
    home = v.day + len(v.route) + 2 * len(pair)
    if home > v.deadline:
        return "blocked", None
    plan = choose(v.route, v.cargo, cash, goal, extra, pair, home, v.deadline, 0)
    ready = set(pair).issubset(v.hand)
    if "P" in v.hand and v.unseen:
        # Discard visible ports the best current itinerary doesn't need.
        keep = {p for p, _ in plan.out} if plan else set(pair)
        if not ready or not plan or plan.value < 60:
            discard = "".join(p for p in extra if p not in keep)[:2]
            return "pilot", discard
    if not ready and (not plan or len(plan.out) == len(pair)):
        plan = choose(v.route, v.cargo, cash, goal, extra, pair, home, v.deadline, 1)
    if not plan:
        if len(pair) == 2 and pair[0] in v.hand and home == v.deadline:
            return "call", (pair[0], "")
        return "blocked", None
    if not goal and home + 4 <= v.deadline and v.unseen and plan.value < 60:
        # Keep a profitable second call open even when its buyer isn't yet
        # visible. Re-evaluate after drawing, including a possible pilot.
        if "T" in v.hand and "t" not in v.cargo and len(v.cargo) < 3 and set("CV") & v.unseen:
            return "call", ("T", "timber")
        if "F" in v.hand and "w" not in v.cargo and len(v.cargo) < 3 and "D" in v.unseen:
            return "call", ("F", "wool")
    if len(plan.out) > len(pair):
        return "call", plan.out[0]
    if not ready:
        return "blocked", None
    return "finish", plan


def play(seed, published=False):
    s = Ship(seed)
    if published:
        opening(s, better=True)
    else:
        # Reach day 8 with £19, timber and a self-supplying River Mill.
        for port, name in zip("TVCG", ("timber", "sell timber", "barrel", "L")):
            s.call(port, name)
        s.home(["", "", "wine", "timber"])
    while not s.result:
        action, detail = decide(s.view())
        if action == "pilot":
            s.support("P", detail)
        elif action == "call":
            s.call(*detail)
        elif action == "finish":
            dye = "d" in s.due
            for port, trade in detail.out:
                s.call(port, trade)
            # Reconstruct the kept timber after the automatic order delivery.
            if dye:
                # Determine the surplus by previewing the now-locked return.
                cargo = s.cargo
                previous = ""
                for p, name in zip(reversed(s.route), detail.back):
                    cargo = next(a[1] for a in trades(p, True, previous, cargo) if a[0] == name)
                    previous = p
                sell = cargo.replace("d", "", 1).replace("t", "", 1)
                if published:
                    sell = sell.replace("w", "", 1)
            else:
                sell = "*"
            s.home(detail.back, sell=sell, buy="S" if dye and not s.booked else "")
        else:
            s.result = "blocked " + ("cloth" if "d" in s.due else "rig" if s.due else "cash")
    return s
