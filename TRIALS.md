# LANDFALL shuffle trials

**Changing the route as cards appear won 8,686 seasons from the published £14 opening. Starting with the River Mill raised that to 9,825.** In the latter run, 5,381 wins needed just three voyages. Both players used the original clock, prices, three-space hold and £48 target.

## Results for revision 0.2

Each row uses 10,000 seeds and the standard wine-first deadlines.

| Opening and policy | Wins | Route blocked | Below £48 |
| --- | ---: | ---: | ---: |
| V C T F, no pilot | 481 | 8,655 | 864 |
| V C T F, pilot | 3,058 | 5,002 | 1,940 |
| T V C F, no pilot | 1,064 | 8,655 | 281 |
| T V C F, pilot | 4,696 | 5,002 | 302 |
| T V C F, planner | 8,686 | 16 | 1,298 |
| T V C G, planner | 9,825 | 14 | 161 |

The first four rows reproduce the [scripted controls](DESIGN.md#shuffle-trials). They stop on the first blocked itinerary or after the fourth voyage. The planner keeps trading while time remains. A blocked planner run means its reserved rig sequence could no longer fit. The results bound what a player can achieve with these strategies. They do not establish optimal play or human difficulty.

Compared with the stronger pilot control, the planner using the same opening recovered 4,281 failures and lost 291 previously successful seeds. Changing to the River Mill opening recovered 5,164 control failures and lost 35 control wins. Matching a seed aligns the random generator. Buying different cards changes the deck that gets shuffled.

| Successful seasons only | Stops without any trade | Distinct voyage 3 routes |
| --- | ---: | ---: |
| T V C F, pilot control | 6,681 / 65,563 (10.2%) | 182 |
| T V C F, planner | 4,348 / 119,909 (3.6%) | 311 |
| T V C G, planner | 4,699 / 128,278 (3.7%) | 426 |

## A day 8 opening with £19

Buy timber at T, sell one at V, make a barrel at C and secure L at the Exchange for £2. On the return, pass at G and C. Make wine at V for the £2 connection bonus, buy timber at T and deliver the wine. The River Mill is now guaranteed in the next hand. It can buy wool outward and weave on the return.

Seed 0 then takes F G D L, reaches home with £29 and uses C N V D F S L for the final voyage. It finishes on day 30 with £51. Seed 148 ends short of cash. Seed 1787 runs out of room for the rig sequence.

## How the planner decides

The engine owns the hidden deck. The player sees the hand and the unordered remaining cards. At each outward decision it searches permutations of visible extra ports and legal trades, then works through the return in reverse to compare receipts after settlement. It may discard unwanted cards with the pilot, add a profitable detour, change its next trade, turn early or take further voyages. Missing production cards are goals. The player must actually draw them before calling.

The search reserves D then the weaving port for cloth and S then the weaving port for the rig. It keeps timber for fitting and, with M, replacement wool. It favors earlier docking once projected earnings suffice. It commits to one of two openings and the Sailmaker, so it misses strategies involving other charters, order sequences or fitting at N. Its score does not use the hidden order or a seed lookup.

## Reproduce

Run from the repository root with Python 3.12 and its standard library.

~~~sh
python3 -m unittest -v
python3 trials.py --seed 0
python3 trials.py --seed 0 --published
python3 trials.py --count 10000
FULL_TRIALS=1 python3 -m unittest -v
~~~

Each strategy starts a fresh generator per seed from 0 through 9,999. Shuffle VTPGCFND at the first return, sort the old deck before later shuffles and put purchases on top afterward. The last command compares newly computed aggregates to [results.json](results.json). Single-seed traces include the deck for retrospective inspection. Each call records day, port, action, sorted cargo, cash and whether a pass was forced.

[sea.py](sea.py) implements both order schedules and the trading rules. [controls.py](controls.py) runs the four controls and [player.py](player.py) searches routes. [test_replays.py](test_replays.py) covers the £51, £53, shorter £50 and cloth-first £51 seasons, the early wine return, cargo limits, deadlines, hidden information and adaptive examples.
