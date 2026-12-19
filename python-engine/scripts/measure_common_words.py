"""
Re-measure which proof words are "too common" (app/data/common_words.json).

Counts, for every skill alias, the share of the 13,389 ResumeAtlas CVs that
contain it. Words in at least THRESHOLD of CVs ("management", "design",
"Work History"...) give only partial credit on their own. Run this after
adding aliases. Uses the same download as scripts/big_test.py.
"""
import json
import os
import re
import sys

ENGINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ENGINE)
sys.path.insert(0, os.path.join(ENGINE, "scripts"))

THRESHOLD = 0.15
OUT = os.path.join(ENGINE, "app", "data", "common_words.json")


def main():
    import pandas as pd
    from big_test import CACHE, URL
    import urllib.request
    from app.nlp.taxonomy import SKILL_TAXONOMY
    if not os.path.exists(CACHE):
        os.makedirs(os.path.dirname(CACHE), exist_ok=True)
        urllib.request.urlretrieve(URL, CACHE)
    texts = [t.lower() for t in pd.read_csv(CACHE).Text.fillna("")]
    aliases = sorted({a.lower() for s in SKILL_TAXONOMY for a in (s.canonical, *s.aliases)})
    share = {}
    for a in aliases:
        pat = re.compile(r"(?<![a-z0-9])" + re.escape(a) + r"(?![a-z0-9])")
        share[a] = sum(1 for t in texts if pat.search(t)) / len(texts)
    words = {a: round(v, 3) for a, v in sorted(share.items(), key=lambda x: -x[1]) if v >= THRESHOLD}
    with open(OUT, encoding="utf-8") as f:
        about = json.load(f).get("_about", "")
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"_about": about, "threshold": THRESHOLD, "words": words}, f, indent=1)
    print(f"{len(words)} common words written to {OUT}")


if __name__ == "__main__":
    main()
