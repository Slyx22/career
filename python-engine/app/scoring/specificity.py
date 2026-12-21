"""
How specific a skill is to a career.

O*NET rates every skill for every occupation, and broad skills such as
active listening, speaking or reading comprehension come out "important"
for nearly all of them. Taken at face value, that makes "Active listening"
look essential for an accounts clerk while "Accounting" does not.

So a skill's raw O*NET importance is compared with the rest of the
database (all 900+ career models):

  rarity = how few careers list the skill at all
           (active listening: listed for ~92% of careers -> low rarity)
  lift   = how much more important it is for THIS career than for the
           average career that lists it (a z-score, squashed to 0-1)

  specificity = 0.5 * rarity + 0.5 * lift        (0 = generic, 1 = specific)

Everything is worked out offline from the free O*NET data already in
the repo: no API calls, no cost.
"""
from __future__ import annotations

import json
import statistics
from collections import defaultdict
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Optional, Dict, List

from app.scoring.career_model import DATA_DIR

BULK_SOURCE = "onet_bulk_database"
# Skills without database-wide statistics (hand-made or API-sourced career
# models) are treated as moderately specific.
DEFAULT_SPECIFICITY = 0.6

OVERRIDES_PATH = Path(__file__).resolve().parent.parent / "data" / "sa_overrides.json"


@dataclass(frozen=True)
class SkillStats:
    share: float  # share of careers that list this skill (0-1)
    mean: float  # average importance where listed
    std: float


@lru_cache(maxsize=1)
def _stats() -> Dict[str, SkillStats]:
    values: Dict[str, List[float]] = defaultdict(list)
    careers = 0
    for path in DATA_DIR.glob("*.json"):
        with open(path, "r", encoding="utf-8") as f:
            raw = json.load(f)
        careers += 1
        for s in raw.get("skills", []):
            if s.get("source") == BULK_SOURCE:
                values[s["skill_slug"]].append(float(s["market_importance"]))
    if not careers:
        return {}
    return {
        slug: SkillStats(
            share=len(v) / careers,
            mean=statistics.fmean(v),
            std=max(statistics.pstdev(v), 0.05),
        )
        for slug, v in values.items()
        if len(v) >= 2
    }


def specificity(skill_slug: str, importance: float) -> float:
    st = _stats().get(skill_slug)
    if st is None:
        return DEFAULT_SPECIFICITY
    rarity = 1.0 - st.share
    z = (importance - st.mean) / st.std
    lift = max(0.0, min(1.0, 0.5 + z / 3.0))
    return round(0.5 * rarity + 0.5 * lift, 3)


@lru_cache(maxsize=1)
def _overrides() -> Dict[str, Dict[str, List[str]]]:
    if not OVERRIDES_PATH.exists():
        return {}
    with open(OVERRIDES_PATH, "r", encoding="utf-8") as f:
        raw = json.load(f)
    return {k: v for k, v in raw.get("careers", {}).items() if isinstance(v, dict)}


def override_for(career_slug: str) -> Dict[str, List[str]]:
    """Hand corrections for one career: {"essential": [...], "drop": [...]}."""
    return _overrides().get(career_slug, {})


REVIEWED_PATH = Path(__file__).resolve().parent.parent / "data" / "reviewed_essentials.json"


@lru_cache(maxsize=1)
def _reviewed() -> Dict[str, List[str]]:
    if not REVIEWED_PATH.exists():
        return {}
    with open(REVIEWED_PATH, "r", encoding="utf-8") as f:
        raw = json.load(f)
    return {k: v["essential"] for k, v in raw.get("careers", {}).items()}


def reviewed_essentials_for(career_slug: str) -> Optional[List[str]]:
    """Essential skills checked against ESCO (Phase 2), or None if not reviewed yet."""
    return _reviewed().get(career_slug)


def clear_cache() -> None:
    _stats.cache_clear()
    _overrides.cache_clear()
    _reviewed.cache_clear()
