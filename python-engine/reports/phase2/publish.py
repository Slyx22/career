"""Write the reviewed essential skills from all batch logs into app/data/reviewed_essentials.json."""
import csv, glob, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "app", "data", "reviewed_essentials.json")
careers = {}
for path in sorted(glob.glob(os.path.join(HERE, "batch*.csv"))):
    batch = os.path.basename(path)[5:-4]
    for r in csv.DictReader(open(path)):
        if r["final status"] in ("agree", "changed"):   # "check later" / "no ESCO match" stay as they were
            careers[r["career"]] = {"essential": [a.strip() for a in r["final essentials"].split(",") if a.strip()],
                                    "batch": int(batch)}
json.dump({"_about": "Essential skills per career after comparing O*NET with ESCO (Phase 2). "
                     "Built by reports/phase2/publish.py from the batch logs in reports/phase2. "
                     "This service uses the ESCO classification of the European Commission; "
                     "these lists are Sirius's own adaptation.",
           "careers": careers}, open(OUT, "w"), indent=1)
print(len(careers), "careers ->", os.path.relpath(OUT))
