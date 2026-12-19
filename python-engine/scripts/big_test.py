"""
Big test: score real CVs from the internet and check Sirius isn't too generous.

Uses ResumeAtlas (13,389 CVs in 43 job types, CC BY-NC-ND 4.0, Heakl et al.
2024, https://github.com/noran-mohamed/Resume-Classification-Dataset). The
data is downloaded at run time and never stored in this repo (the licence
allows non-commercial use only and no changed copies).

    python scripts/big_test.py            # 40 CVs per job type (~2 min)
    python scripts/big_test.py --all      # all 10,985 matched CVs (~13 min)

Each CV is scored against 47 careers. It fails if:
  - more than MAX_UNRELATED_READY of (CV, unrelated-job-family career) pairs reach 70+
  - the CV's own job family is in its top 3 careers for fewer than MIN_FAMILY_TOP3
"""
import io
import multiprocessing as mp
import os
import statistics
import sys
import urllib.request

ENGINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ENGINE)

URL = "https://media.githubusercontent.com/media/noran-mohamed/Resume-Classification-Dataset/main/Dataset.csv"
CACHE = os.path.join(os.path.expanduser("~"), ".cache", "sirius", "resume_atlas.csv")
MAX_UNRELATED_READY = 0.05   # 19 Dec 2026: 3.6% (was 14.9% before the fixes)
MIN_FAMILY_TOP3 = 0.65       # 19 Dec 2026: 70.6%

# ResumeAtlas job type -> (Sirius career, other careers that also count as a match)
MAP = {
    "Accountant": ("accountants-and-auditors", []),
    "Electrical Engineering": ("electrical-engineers", []),
    "Mechanical Engineer": ("mechanical-engineers", []),
    "Civil Engineer": ("civil-engineers", ["construction-managers"]),
    "Human Resources": ("human-resources-specialists", []),
    "Java Developer": ("software-developers", ["web-developers"]),
    "DotNet Developer": ("software-developers", ["web-developers"]),
    "Python Developer": ("software-developers", ["web-developers", "data-scientists"]),
    "React Developer": ("software-developers", ["web-developers"]),
    "SQL Developer": ("database-administrators", ["database-architects", "software-developers"]),
    "Database": ("database-administrators", ["database-architects"]),
    "Web Designing": ("web-and-digital-interface-designers", ["web-developers", "graphic-designers"]),
    "Data Science": ("data-scientists", []),
    "Network Security Engineer": ("information-security-analysts",
                                  ["network-and-computer-systems-administrators", "computer-network-architects"]),
    "DevOps": ("network-and-computer-systems-administrators", ["software-developers", "computer-network-architects"]),
    "Business Analyst": ("management-analysts", ["computer-systems-analysts"]),
    "Finance": ("financial-and-investment-analysts", ["accountants-and-auditors", "personal-financial-advisors"]),
    "Banking": ("loan-officers", ["tellers", "financial-and-investment-analysts", "personal-financial-advisors"]),
    "Advocate": ("lawyers", []),
    "Public Relations": ("public-relations-specialists", ["marketing-managers"]),
    "Architecture": ("architects-except-landscape-and-naval", []),
    "Building and Construction": ("construction-managers", ["civil-engineers"]),
    "Operations Manager": ("general-and-operations-managers", []),
    "Education": ("secondary-school-teachers-except-special-and-careertechnical-education",
                  ["elementary-school-teachers-except-special-education", "tutors"]),
    "Automobile": ("automotive-service-technicians-and-mechanics", []),
    "Testing": ("software-quality-assurance-analysts-and-testers", ["software-developers"]),
    "Information Technology": ("computer-user-support-specialists",
                               ["network-and-computer-systems-administrators", "computer-systems-analysts"]),
    "BPO": ("customer-service-representatives", []),
    "Food and Beverages": ("food-service-managers", []),
    "Health and Fitness": ("exercise-trainers-and-group-fitness-instructors", []),
    "Agriculture": ("farmers-ranchers-and-other-agricultural-managers", []),
    "Sales": ("sales-representatives-wholesale-and-manufacturing-except-technical-and-scientific-products",
              ["retail-salespersons",
               "sales-representatives-of-services-except-advertising-insurance-financial-services-and-travel"]),
    "PMO": ("project-management-specialists", ["general-and-operations-managers"]),
    "Designing": ("graphic-designers", ["web-and-digital-interface-designers", "fashion-designers"]),
    "Apparel": ("fashion-designers", []),
}
POOL = sorted({c for own, also in MAP.values() for c in [own, *also]})


def _init():
    global _score, _models, _family
    from app.extractors.cv_extractor import extract_from_text
    from app.nlp.skill_extractor import extract_skill_evidence
    from app.scoring.career_model import get_career_model
    from app.scoring.scorer import score_career_readiness
    _models = {c: get_career_model(c) for c in POOL}
    _family = {c: (m.onet.soc_code or "")[:2] if m.onet else "?" for c, m in _models.items()}

    def score(text):
        cv = extract_from_text(text)
        ev = extract_skill_evidence(cv)
        return {c: score_career_readiness(ev, _models[c], cv.raw_text).overall_score for c in POOL}
    _score = score


def _work(row):
    category, text = row
    own, also = MAP[category]
    scores = _score(text)
    fams = {_family[c] for c in [own, *also]}
    unrelated = [s for c, s in scores.items() if _family[c] not in fams]
    top3 = sorted(POOL, key=lambda c: -scores[c])[:3]
    return {"own": scores[own], "unrelated_ready": sum(s >= 70 for s in unrelated),
            "unrelated_pairs": len(unrelated), "family_top3": any(_family[c] in fams for c in top3)}


def main():
    import pandas as pd
    if not os.path.exists(CACHE):
        os.makedirs(os.path.dirname(CACHE), exist_ok=True)
        print("Downloading ResumeAtlas (65 MB)...")
        urllib.request.urlretrieve(URL, CACHE)
    d = pd.read_csv(CACHE)
    d = d[d.Category.isin(MAP)]
    if "--all" not in sys.argv:
        d = d.sample(frac=1, random_state=7).groupby("Category").head(40)
    rows = [(c, t if isinstance(t, str) else "") for c, t in zip(d.Category, d.Text)]
    with mp.Pool(min(4, os.cpu_count() or 2), initializer=_init) as pool:
        out = pool.map(_work, rows, chunksize=20)
    unrelated = sum(r["unrelated_ready"] for r in out) / sum(r["unrelated_pairs"] for r in out)
    top3 = sum(r["family_top3"] for r in out) / len(out)
    own = [r["own"] for r in out]
    print(f"{len(out)} CVs")
    print(f"  unrelated-family careers scored 70+ : {unrelated:.1%}  (max {MAX_UNRELATED_READY:.0%})")
    print(f"  own job family in top 3            : {top3:.1%}  (min {MIN_FAMILY_TOP3:.0%})")
    print(f"  own career: median {statistics.median(own)}, 70+ for {sum(s >= 70 for s in own) / len(own):.1%}")
    ok = unrelated <= MAX_UNRELATED_READY and top3 >= MIN_FAMILY_TOP3
    print("PASS" if ok else "FAIL")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
