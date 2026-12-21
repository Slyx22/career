"""
Phase 2: compare each Sirius career's essential skills (from O*NET) with
ESCO, the European Commission's classification, which labels skills
"essential" for each occupation.

    python scripts/compare_esco.py --build            # ESCO profiles for all careers -> app/data/esco_profiles.json
    python scripts/compare_esco.py --batch FILE       # compare the careers listed in FILE (one slug per line)

ESCO data: v1.2.1 classification, English CSV (download from
esco.ec.europa.eu, unzip into ESCO_DIR) and the official O*NET-ESCO
crosswalk CSV. This service uses the ESCO classification of the European
Commission; the area mapping (app/data/esco_group_map.py) is Sirius's own.
"""
import collections
import csv
import json
import os
import sys

ENGINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ENGINE)
ESCO_DIR = os.environ.get("ESCO_DIR", os.path.expanduser("~/.cache/sirius/esco_v1.2.1"))
CROSSWALK = os.environ.get("ESCO_ONET_CROSSWALK", os.path.expanduser("~/.cache/sirius/onet_esco_crosswalk.csv"))
PROFILES = os.path.join(ENGINE, "app", "data", "esco_profiles.json")

# How much an ESCO occupation counts towards an O*NET career, by crosswalk match.
MATCH_WEIGHT = {"exactMatch": 1.0, "closeMatch": 0.7, "narrowMatch": 0.5, "broadMatch": 0.25}


def _read(name):
    with open(os.path.join(ESCO_DIR, name), encoding="utf-8") as f:
        return list(csv.DictReader(f))


def build_profiles():
    from app.data.esco_group_map import GROUP_TO_AREAS
    groups = {r["conceptUri"]: r.get("code", "") for r in _read("skillGroups_en.csv")}
    broader = collections.defaultdict(list)
    for r in _read("broaderRelationsSkillPillar_en.csv"):
        broader[r["conceptUri"]].append(r["broaderUri"])

    def areas_of(skill_uri):
        seen, stack, found = set(), [skill_uri], []
        while stack:
            for b in broader.get(stack.pop(), []):
                if b not in seen:
                    seen.add(b)
                    stack.append(b)
                    if b in groups:
                        found.append(groups[b])
        if not found:
            return ()
        # most specific group: knowledge fields (digits) and longer codes first
        best = max(found, key=lambda c: (c[:1].isdigit(), len(c)))
        return GROUP_TO_AREAS.get(best, ())

    occ_areas = collections.defaultdict(collections.Counter)  # ESCO occupation -> area -> weight
    occ_label = {}
    area_cache = {}
    for r in _read("occupationSkillRelations_en.csv"):
        if r["relationType"] != "essential":
            continue
        occ_label[r["occupationUri"]] = r["occupationLabel"]
        a = area_cache.setdefault(r["skillUri"], areas_of(r["skillUri"]))
        for area in a:
            occ_areas[r["occupationUri"]][area] += 1 / len(a)

    with open(CROSSWALK, encoding="utf-8-sig") as f:
        rows = list(csv.reader(f))
    start = next(i for i, r in enumerate(rows) if r and r[0] == "O*NET Id") + 1
    by_soc = collections.defaultdict(list)
    for r in rows[start:]:
        if len(r) >= 7 and r[6] in MATCH_WEIGHT and r[3] in occ_areas:
            by_soc[r[0]].append((r[3], r[6]))

    profiles = {}
    for soc, matches in by_soc.items():
        total = collections.Counter()
        weight = 0.0
        for uri, kind in matches:
            dist = occ_areas[uri]
            n = sum(dist.values())
            w = MATCH_WEIGHT[kind]
            for area, v in dist.items():
                total[area] += w * v / n
            weight += w
        best = max(MATCH_WEIGHT[k] for _, k in matches)
        profiles[soc] = {
            "match": next(k for k, v in MATCH_WEIGHT.items() if v == best),
            "esco_occupations": sorted({occ_label[u] for u, k in matches if MATCH_WEIGHT[k] == best})[:6],
            "areas": {a: round(v / weight, 4) for a, v in total.most_common() if v / weight >= 0.01},
        }
    with open(PROFILES, "w", encoding="utf-8") as f:
        json.dump({"_about": "Share of each career's ESCO essential skills that falls in each Sirius area. "
                             "Built by scripts/compare_esco.py from ESCO v1.2.1 and the O*NET-ESCO crosswalk. "
                             "This service uses the ESCO classification of the European Commission.",
                   "profiles": profiles}, f, indent=0)
    print(f"{len(profiles)} O*NET occupations profiled -> {PROFILES}")


if __name__ == "__main__":
    if "--build" in sys.argv:
        build_profiles()


# ---------------------------------------------------------------- compare
ESCO_MIN_SHARE = 0.08     # an area needs at least this share of the career's ESCO essentials...
ESCO_MIN_LIFT = 1.3       # ...and this much more than the average career, to count as ESCO-essential
ESCO_STRONG_SHARE = 0.20  # or this share on its own
ESCO_HARDLY = 0.02        # below this share ESCO hardly mentions the area
MAX_ESSENTIAL = 7


def compare(slugs):
    from app.extractors.cv_extractor import extract_from_text
    from app.nlp.skill_extractor import extract_skill_evidence
    from app.nlp.taxonomy import SKILL_BY_SLUG
    from app.scoring.career_model import get_career_model
    from app.scoring.scorer import GENERAL_SKILL_CATEGORIES, score_career_readiness
    from pathlib import Path
    import app.scoring.specificity as sp
    sp.REVIEWED_PATH = Path("/nonexistent")  # always compare against the original O*NET essentials
    sp.clear_cache()
    with open(PROFILES, encoding="utf-8") as f:
        profiles = json.load(f)["profiles"]
    mean = collections.Counter()
    for p in profiles.values():
        for a, v in p["areas"].items():
            mean[a] += v / len(profiles)
    ev = extract_skill_evidence(extract_from_text("x"))
    rows = []
    for slug in slugs:
        m = get_career_model(slug)
        soc = m.onet.soc_code if m.onet else None
        p = profiles.get(soc)
        r = score_career_readiness(ev, m, "x")
        onet_imp = {d.slug: d.market_importance for d in r.skill_details if not d.is_tool}
        current = [d.slug for d in r.skill_details if d.importance_level == "essential" and not d.is_tool]
        general = lambda a: SKILL_BY_SLUG[a].category in GENERAL_SKILL_CATEGORIES if a in SKILL_BY_SLUG else False
        row = {"career": slug, "soc": soc, "match": p["match"] if p else "none",
               "esco_job": "; ".join(p["esco_occupations"][:3]) if p else "", "current": current}
        if not p:
            row.update(status="no ESCO match", keep=[], remove=[], add=[], decide=current, proposed=current)
            rows.append(row)
            continue
        share = p["areas"]
        esco_ess = [a for a, v in share.items() if not general(a) and
                    (v >= ESCO_STRONG_SHARE or (v >= ESCO_MIN_SHARE and v / max(mean[a], 1e-6) >= ESCO_MIN_LIFT))]
        keep = [a for a in current if a in esco_ess]
        # ESCO can only remove knowledge areas (computers, psychology...). Hands-on skills
        # (troubleshooting, repairing, monitoring) sit under other headings in ESCO, so
        # "ESCO hardly mentions it" isn't evidence there (20 Dec review: electricians
        # would have lost troubleshooting).
        knowledge = lambda a: a in SKILL_BY_SLUG and SKILL_BY_SLUG[a].category == "Knowledge"
        remove = [a for a in current if a not in esco_ess and share.get(a, 0) < ESCO_HARDLY and knowledge(a)]
        weak = [a for a in current if a not in esco_ess and a not in remove]          # ESCO mentions it a little
        add = [a for a in esco_ess if a not in current and onet_imp.get(a, 0) >= 0.5]  # both sources agree
        esco_only = [a for a in esco_ess if a not in current and a not in add]         # O*NET low or missing
        strong = [a for a in esco_only if share[a] >= ESCO_STRONG_SHARE]               # ESCO clearly says so
        add += strong
        esco_only = [a for a in esco_only if a not in strong]
        proposed = (keep + add + sorted(weak, key=lambda a: -onet_imp.get(a, 0)))[:MAX_ESSENTIAL]
        # Top up to 2: ESCO's next-strongest job areas first, then O*NET's most important.
        fill = [a for a in esco_only] + sorted(
            (a for a, i in onet_imp.items() if a not in proposed and not general(a) and i >= 0.5),
            key=lambda a: -onet_imp[a])
        while len(proposed) < 2 and fill:
            a = fill.pop(0)
            if a not in proposed:
                proposed.append(a)
                add.append(a)
                if a in esco_only:
                    esco_only.remove(a)
        decide = esco_only + ([] if len(proposed) >= 2 else ["(fewer than 2 essentials)"])
        broad = p["match"] == "broadMatch"
        status = ("needs decision" if decide or broad else
                  "agree" if not (remove or add) else "fix: both sources agree")
        row.update(status=status, keep=keep, remove=remove, weak=weak, add=add, decide=decide, proposed=proposed,
                   esco_top=", ".join(f"{a} {v:.0%}" for a, v in list(share.items())[:5]))
        rows.append(row)
    return rows


def write_log(rows, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["career", "status", "esco match", "esco job", "current essentials", "keep", "remove",
                    "add (O*NET + ESCO agree)", "ESCO only (decide)", "proposed essentials", "ESCO top areas"])
        for r in rows:
            j = lambda k: ", ".join(r.get(k, []))
            w.writerow([r["career"], r["status"], r["match"], r["esco_job"], j("current"), j("keep"), j("remove"),
                        j("add"), j("decide"), j("proposed"), r.get("esco_top", "")])


if __name__ == "__main__" and "--batch" in sys.argv:
    src = sys.argv[sys.argv.index("--batch") + 1]
    with open(src) as f:
        slugs = [l.strip() for l in f if l.strip()]
    rows = compare(slugs)
    out = os.path.join(ENGINE, "reports", "phase2", os.path.splitext(os.path.basename(src))[0] + ".csv")
    write_log(rows, out)
    c = collections.Counter(r["status"] for r in rows)
    print(f"{len(rows)} careers -> {out}")
    for k, v in c.most_common():
        print(f"  {k}: {v}")
