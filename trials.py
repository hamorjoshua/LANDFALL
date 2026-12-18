"""Paired seeded comparison. Run with Python 3.12."""
from collections import Counter
import argparse
import json
import controls
import player


def run(n):
    statuses, reports = {}, {}
    strategies = {"VCTF": (False, False), "VCTF pilot": (False, True),
                  "TVCF": (True, False), "TVCF pilot": (True, True), "planner": None,
                  "planner TVCF": None}
    for name, strategy in strategies.items():
        status, examples = [], {}
        days, balances, voyages, second, third = (Counter() for _ in range(5))
        stops = empty = 0
        for seed in range(n):
            if strategy is None:
                s = player.play(seed, published=name == "planner TVCF")
            else:
                s = controls.play(seed, *strategy)
            status.append(s.result)
            examples.setdefault(s.result, seed)
            if s.result == "win":
                days[s.day] += 1
                balances[s.cash] += 1
                voyages[len(s.log)] += 1
                second[s.log[1]["route"]] += 1
                third[s.log[2]["route"]] += 1
                for row in s.log:
                    calls = row["calls"]
                    for j in range(len(row["route"])):
                        stops += 1
                        empty += not calls[j][2] and not calls[-j - 1][2]
        statuses[name] = status
        reports[name] = dict(outcomes=Counter(status), example_seeds=examples,
                             day_on_wins=days, cash_on_wins=balances, voyages_on_wins=voyages,
                             stops_on_wins=stops, empty_stops_on_wins=empty,
                             distinct_second_routes_on_wins=len(second),
                             distinct_third_routes_on_wins=len(third))
    for key in ("planner", "planner TVCF"):
        reports[key]["paired"] = Counter(f"{a} -> {b}" for a, b in
                                         zip(statuses["TVCF pilot"], statuses[key]))
    return dict(seeds=[0, n-1], plans=reports)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=10000)
    parser.add_argument("--seed", type=int)
    parser.add_argument("--published", action="store_true", help="trace the TVCF opening")
    args = parser.parse_args()
    if args.seed is None:
        result = run(args.count)
    else:
        s = player.play(args.seed, published=args.published)
        result = dict(outcome=s.result, voyages=s.log, unfinished_calls=s.calls if not s.ashore else [])
    print(json.dumps(result, indent=2, sort_keys=True))
