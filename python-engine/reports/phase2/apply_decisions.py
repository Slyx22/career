"""Apply Claude's calls (decisions.py) to a batch log produced by scripts/compare_esco.py."""
import csv, sys, collections, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from decisions import ADD, WHY_NOT
try:
    from decisions import FIX, SKIP, ACCEPT_BROAD
except ImportError:
    FIX, SKIP, ACCEPT_BROAD = {}, {}, set()
path = sys.argv[1]
R = list(csv.DictReader(open(path)))
L = lambda s: [x.strip() for x in s.split(",") if x.strip()]
out = []
for r in R:
    prop = L(r["proposed essentials"]); notes = []
    for a in L(r["ESCO only (decide)"]):
        if (r["career"], a) in ADD:
            prop.append(a); notes.append(f"+{a}: {ADD[(r['career'], a)]}")
        elif not a.startswith("("):
            notes.append(f"not {a}: {WHY_NOT.get(a, 'kept as important')}")
    prop = prop[:7]
    if r["career"] in FIX:
        prop, why = FIX[r["career"]]; notes = [f"Claude's list: {why}"]
    if r["career"] in SKIP:
        prop = L(r["current essentials"]); notes = [f"left as it was: {SKIP[r['career']]}"]
    status = ("check later (" + SKIP[r["career"]][:40] + ")" if r["career"] in SKIP else
              "changed" if r["career"] in FIX and set(prop) != set(L(r["current essentials"])) else
              "no ESCO match" if r["esco match"] == "none" else
              "check later (only a broad ESCO match)" if r["esco match"] == "broadMatch" and r["career"] not in ACCEPT_BROAD else
              "agree" if set(prop) == set(L(r["current essentials"])) else "changed")
    out.append({**r, "final essentials": ", ".join(prop), "claude's calls": "; ".join(notes), "final status": status})
w = csv.DictWriter(open(path, "w", newline=""), fieldnames=list(out[0].keys())); w.writeheader(); w.writerows(out)
print(dict(collections.Counter(o["final status"] for o in out)))
n = [len(L(o["final essentials"])) for o in out]
print("essentials per career:", dict(sorted(collections.Counter(n).items())))
rem = sum(1 for o in out for a in L(o["current essentials"]) if a not in L(o["final essentials"]))
add = sum(1 for o in out for a in L(o["final essentials"]) if a not in L(o["current essentials"]))
print("removed:", rem, "| added:", add)
