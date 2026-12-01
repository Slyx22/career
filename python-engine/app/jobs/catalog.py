"""
Fixed reference data for jobs: job families (the search filters),
recognised online certification providers, job types and the starting
auto-apply bar for each job type.

Job families come from the O*NET SOC code of the career a job is filed
under, so every job lands under a filter without the employer choosing
one. The employer can still change it.
"""
from __future__ import annotations

import re
from functools import lru_cache
from typing import Dict, List, Optional

from app.scoring.career_model import _load_all_career_models, MIN_SKILLS_TO_LIST
from app.scoring.sa_titles import _load as _load_sa_titles
from app.nlp.taxonomy import SKILL_BY_SLUG

# SOC major group (first 2 digits) -> filter name. Group 15 is split so
# data jobs don't sit under the same filter as software jobs.
FAMILIES: Dict[str, str] = {
    "11": "Management",
    "13": "Business and finance",
    "15-1": "IT and software",
    "15-2": "Data and analytics",
    "17": "Engineering and architecture",
    "19": "Science",
    "21": "Community and social work",
    "23": "Legal",
    "25": "Education and training",
    "27": "Arts, design and media",
    "29": "Healthcare",
    "31": "Healthcare support",
    "33": "Safety and security",
    "35": "Food and hospitality",
    "37": "Cleaning and maintenance",
    "39": "Personal care and services",
    "41": "Sales",
    "43": "Office and admin",
    "45": "Farming and forestry",
    "47": "Construction",
    "49": "Installation and repair",
    "51": "Manufacturing",
    "53": "Transport and logistics",
    "55": "Military",
}
OTHER_FAMILY = "Other"


def family_for_soc(soc_code: Optional[str]) -> str:
    if not soc_code:
        return OTHER_FAMILY
    if soc_code.startswith("15-1"):
        return FAMILIES["15-1"]
    if soc_code.startswith("15-2"):
        return FAMILIES["15-2"]
    return FAMILIES.get(soc_code[:2], OTHER_FAMILY)


def family_names() -> List[str]:
    return sorted(set(FAMILIES.values())) + [OTHER_FAMILY]


# Job types and the starting auto-apply bar for each (Sirius plan:
# learnership/internship 40%, graduate 50%, experienced 65%).
JOB_TYPES: Dict[str, Dict] = {
    "learnership": {"label": "Learnership", "bar": 40},
    "internship": {"label": "Internship", "bar": 40},
    "graduate": {"label": "Graduate job", "bar": 50},
    "entry": {"label": "Entry-level job", "bar": 50},
    "experienced": {"label": "Experienced role", "bar": 65},
}


def recommended_bar(job_type: str) -> int:
    return JOB_TYPES.get(job_type, JOB_TYPES["entry"])["bar"]


# Online certification providers employers can say they trust. The first
# three are shown as tick boxes; the rest are found by search. Online
# providers only: universities and colleges are recognised anyway.
CERTIFICATION_PROVIDERS: List[Dict[str, str]] = [
    {"key": "google", "name": "Google Career Certificates"},
    {"key": "microsoft", "name": "Microsoft Certifications"},
    {"key": "aws", "name": "AWS Certifications"},
    {"key": "cisco", "name": "Cisco"},
    {"key": "comptia", "name": "CompTIA"},
    {"key": "hubspot", "name": "HubSpot Academy"},
    {"key": "meta", "name": "Meta Certificates"},
    {"key": "salesforce", "name": "Salesforce Trailhead"},
    {"key": "ibm", "name": "IBM Certificates"},
    {"key": "oracle", "name": "Oracle"},
    {"key": "pmi", "name": "PMI"},
    {"key": "isc2", "name": "ISC2"},
]
TOP_CERTIFICATIONS = 3
CERT_KEYS = {c["key"] for c in CERTIFICATION_PROVIDERS}


# --- matching a job title to a career ---------------------------------

_WORD = re.compile(r"[a-z0-9]+")
_STOP = {"and", "of", "the", "a", "an", "in", "for", "to", "or", "except", "all", "other", "junior", "senior", "jnr", "snr", "trainee", "intern", "learner", "graduate",
         "learnership", "learnerships", "internship", "internships", "programme", "program", "level", "entry"}
# Common short forms in South African job ads.
_SYNONYMS = {"it": "computer", "ict": "computer", "hr": "human", "admin": "administrative"}


def _stem(w: str) -> str:
    # analysts -> analyst, scientists -> scientist; leaves "access" alone.
    return w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w


def _tokens(text: str) -> set:
    return {_stem(_SYNONYMS.get(w, w)) for w in _WORD.findall(text.lower()) if w not in _STOP}


# Very common South African job titles that O*NET files under a broader
# name. Checked first, so "data analyst" doesn't tie with "data entry".
_COMMON_TITLES = {
    "data analyst": "data-scientists",
    "business analyst": "management-analysts",
    "it support": "computer-user-support-specialists",
    "computer support": "computer-user-support-specialists",
    "help desk": "computer-user-support-specialists",
    "call centre agent": "customer-service-representatives",
    "call center agent": "customer-service-representatives",
    "customer service": "customer-service-representatives",
    "admin assistant": "secretaries-and-administrative-assistants-except-legal-medical-and-executive",
    "administrative assistant": "secretaries-and-administrative-assistants-except-legal-medical-and-executive",
    "receptionist": "receptionists-and-information-clerks",
    "cashier": "cashiers",
    "sales assistant": "retail-salespersons",
    "accountant": "accountants-and-auditors",
    "hr assistant": "human-resources-assistants-except-payroll-and-timekeeping",
    "hr officer": "human-resources-specialists",
    "hr practitioner": "human-resources-specialists",
}


@lru_cache(maxsize=1)
def _title_index() -> List[Dict]:
    """Every name a career goes by: its O*NET name, plus the South African
    titles and aliases linked to it."""
    models = _load_all_career_models()
    listed = {s for s, m in models.items() if len(m.skills) >= MIN_SKILLS_TO_LIST}
    entries: List[Dict] = []
    for slug in listed:
        entries.append({"name": models[slug].name, "slug": slug})
    for o in _load_sa_titles():
        if o["career_slug"] not in listed:
            continue
        entries.append({"name": o["title"], "slug": o["career_slug"]})
        for alias in o.get("aliases", []):
            entries.append({"name": alias, "slug": o["career_slug"]})
    for e in entries:
        e["tokens"] = _tokens(e["name"])
    return entries


@lru_cache(maxsize=1)
def _idf() -> Dict[str, float]:
    import math

    entries = _title_index()
    df: Dict[str, int] = {}
    for e in entries:
        for t in e["tokens"]:
            df[t] = df.get(t, 0) + 1
    n = len(entries)
    return {t: math.log(1 + n / c) for t, c in df.items()}


def suggest_careers(title: str, limit: int = 5) -> List[Dict]:
    """Best-matching careers for a job title, best first."""
    q = _tokens(title)
    if not q:
        return []
    models = _load_all_career_models()
    idf = _idf()
    q_weight = sum(idf.get(t, 1.0) for t in q)
    best: Dict[str, float] = {}
    plain = " ".join(_WORD.findall(title.lower()))
    for phrase, slug in _COMMON_TITLES.items():
        if phrase in plain and slug in models:
            best[slug] = 2.0
    for e in _title_index():
        if not e["tokens"]:
            continue
        shared = q & e["tokens"]
        if not shared:
            continue
        # Share of the query found, weighted so rare words ("analyst")
        # count more than common ones ("data"), with a small penalty for
        # long names so "Data Analyst" beats "Data Analyst and Administrator".
        score = sum(idf.get(t, 1.0) for t in shared) / q_weight - 0.05 * len(e["tokens"] - q)
        if score > best.get(e["slug"], -1):
            best[e["slug"]] = score
    ranked = sorted(best.items(), key=lambda kv: (-kv[1], kv[0]))
    out = []
    seen = set()
    for slug, score in ranked:
        m = models[slug]
        key = m.name.lower().rstrip("s")
        if key in seen:
            continue
        seen.add(key)
        if len(out) == limit:
            break
        soc = m.onet.soc_code if m.onet else None
        out.append({
            "slug": slug,
            "name": m.name,
            "family": family_for_soc(soc),
            "skills": [SKILL_BY_SLUG[s.skill_slug].canonical for s in sorted(m.skills, key=lambda s: -s.market_importance) if s.skill_slug in SKILL_BY_SLUG][:8],
            "match": round(max(score, 0), 2),
        })
    return out


def career_family(slug: str) -> str:
    m = _load_all_career_models()[slug]
    return family_for_soc(m.onet.soc_code if m.onet else None)
