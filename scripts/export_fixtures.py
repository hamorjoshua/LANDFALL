"""Refresh the browser replay cases from the Python reference player."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import player

fixtures = []
for published, seed in [(False, 0), (False, 148), (True, 0), (True, 3), (False, 3)]:
    game = player.play(seed, published)
    fixtures.append(dict(
        seed=seed, published=published, win=game.result == "win", voyages=game.log,
    ))

(ROOT / "test" / "fixtures.json").write_text(
    json.dumps(fixtures, indent=2) + "\n", encoding="utf-8",
)
