"""Saved CVs and smart auto-apply.

Saved CVs
    When a signed-in person checks their CV and leaves "Save this CV to my
    account" ticked, its text (never the file) is kept so they can apply
    with it later and auto-apply can send it. The same CV checked for
    several careers is kept once. They can delete it at any time.

Auto-apply picks
    Each career someone checks adds its industry (job family) to their
    auto-apply picks, up to 3. Checking is never limited; after 3 picks a
    new check can be swapped in.

Smart auto-apply
    Runs when a job is posted and when someone saves their settings. For a
    job to be sent a CV, in this order:
      1. location: the job is in a province they chose, or remote and they
         said remote suits them (jobs with no location are skipped);
      2. industry: the job is in one of their 3 picks;
      3. skills: their CV, scored against this job, clears the employer's
         auto-apply bar.
    The best scores are sent first, at most AUTO_APPLY_CAP per job. Each
    application keeps the reasons it was sent, so the applicant can see
    why this job was picked.
"""
from __future__ import annotations

import hashlib
import re
import uuid
from datetime import date
from typing import Any, Dict, List, Optional, Tuple

from app.db.interface import Repository
from app.extractors.cv_extractor import CVExtractionError, ExtractedCV, extract_cv
from app.jobs.catalog import career_family, family_names
from app.jobs.service import _EMAIL, AUTO_APPLY_CAP, JobError, _clean, _now, apply_to_job
from app.jobs.store import JobsStore
from app.nlp.skill_extractor import extract_skill_evidence
from app.scoring.career_model import CareerModel, get_career_model
from app.scoring.sa_requirements import sa_requirements_for
from app.scoring.scorer import ScoringResult, score_career_readiness
from app.services.analysis_service import AnalysisError, run_analysis

MAX_PICKS = 3
MAX_SAVED_CVS = 10
PROVINCES = [
    "Eastern Cape", "Free State", "Gauteng", "KwaZulu-Natal", "Limpopo",
    "Mpumalanga", "North West", "Northern Cape", "Western Cape",
]
EDUCATION_LABELS = {
    "doctoral": "Doctorate",
    "masters": "Master's degree",
    "bachelor": "Bachelor's degree",
    "diploma": "Diploma",
    "certificate": "Certificate",
    "associate": "Associate degree",
}
DEFAULT_SETTINGS: Dict[str, Any] = {
    "enabled": False,
    "families": [],
    "provinces": [],
    "remote": True,
    "cv_id": None,
    "email": "",
    "phone": "",
}


# --- saved CVs ----------------------------------------------------------

def _hash(text: str) -> str:
    return hashlib.sha256(re.sub(r"\s+", " ", text.strip().lower()).encode("utf-8")).hexdigest()


def _public_cv(cv: Dict[str, Any]) -> Dict[str, Any]:
    first = next((ln.strip() for ln in (cv.get("cv_text") or "").splitlines() if ln.strip()), "")
    return {
        "id": cv["id"],
        "first_name": cv.get("first_name") or "",
        "surname": cv.get("surname") or "",
        "filename": cv.get("filename") or "",
        "careers": cv.get("careers") or [],
        "first_line": first[:80],
        "created_at": cv.get("created_at"),
        "updated_at": cv.get("updated_at"),
    }


def save_cv(
    store: JobsStore, user_id: str, *, text: str, first_name: str, surname: str,
    filename: str = "", career: str = "",
) -> str:
    """Keeps a checked CV's text in the user's account; returns its id. The
    same CV checked again is updated, not duplicated."""
    text = (text or "").strip()[:20000]
    if not user_id or not text:
        raise JobError("There's no CV to save.")
    h = _hash(text)
    now = _now()
    existing = store.list_cvs(user_id)
    for cv in existing:
        if cv.get("text_hash") == h:
            careers = list(cv.get("careers") or [])
            if career and career not in careers:
                careers = (careers + [career])[-8:]
            store.update_cv(cv["id"], {
                "careers": careers,
                "first_name": _clean(first_name, 80) or cv.get("first_name"),
                "surname": _clean(surname, 80) or cv.get("surname"),
                "filename": _clean(filename, 120) or cv.get("filename"),
                "updated_at": now,
            })
            return cv["id"]
    # Keep the account tidy: at most MAX_SAVED_CVS, the oldest goes first.
    for old in existing[MAX_SAVED_CVS - 1:]:
        _forget_cv(store, user_id, old["id"])
    cv_id = str(uuid.uuid4())
    store.save_cv({
        "id": cv_id, "user_id": user_id, "text_hash": h, "cv_text": text,
        "first_name": _clean(first_name, 80), "surname": _clean(surname, 80),
        "filename": _clean(filename, 120), "careers": [career] if career else [],
        "previews": {}, "created_at": now, "updated_at": now,
    })
    settings = _settings(store, user_id)
    if not settings.get("cv_id"):
        _save_settings(store, user_id, settings | {"cv_id": cv_id})
    return cv_id


def _own_cv(store: JobsStore, user_id: str, cv_id: str) -> Dict[str, Any]:
    if not user_id:
        raise JobError("Sign in first.", 401)
    cv = next((c for c in store.list_cvs(user_id) if c["id"] == cv_id), None)
    if not cv:
        raise JobError("That CV wasn't found in your account.", 404)
    return cv


def _forget_cv(store: JobsStore, user_id: str, cv_id: str) -> None:
    store.delete_cv(cv_id)
    settings = _settings(store, user_id)
    if settings.get("cv_id") == cv_id:
        left = [c for c in store.list_cvs(user_id) if c["id"] != cv_id]
        settings["cv_id"] = left[0]["id"] if left else None
        if not left:
            settings["enabled"] = False
        _save_settings(store, user_id, settings)


def delete_saved_cv(store: JobsStore, user_id: str, cv_id: str) -> Dict[str, Any]:
    _own_cv(store, user_id, cv_id)
    _forget_cv(store, user_id, cv_id)
    return status(store, user_id)


# --- settings and picks ---------------------------------------------------

def _settings(store: JobsStore, user_id: str) -> Dict[str, Any]:
    p = store.get_profile(user_id) or {}
    return DEFAULT_SETTINGS | (p.get("auto_apply") or {})


def _save_settings(store: JobsStore, user_id: str, settings: Dict[str, Any]) -> None:
    clean = {k: settings.get(k, v) for k, v in DEFAULT_SETTINGS.items()}
    store.upsert_profile({"user_id": user_id, "auto_apply": clean, "updated_at": _now()})


def _family_of(career_slug: str) -> Optional[str]:
    try:
        return career_family(career_slug)
    except KeyError:
        return None


def _ready(settings: Dict[str, Any]) -> bool:
    return bool(
        settings.get("enabled") and settings.get("cv_id") and settings.get("families")
        and (settings.get("provinces") or settings.get("remote"))
        and _EMAIL.match(settings.get("email") or "")
    )


def status(store: JobsStore, user_id: str, career_slug: str = "") -> Dict[str, Any]:
    if not user_id:
        raise JobError("Sign in first.", 401)
    settings = _settings(store, user_id)
    out = settings | {
        "ready": _ready(settings),
        "max_picks": MAX_PICKS,
        "cap": AUTO_APPLY_CAP,
        "all_families": family_names(),
        "provinces_all": PROVINCES,
        "cvs": [_public_cv(c) for c in store.list_cvs(user_id)],
    }
    if career_slug:
        fam = _family_of(career_slug)
        out["career_family"] = fam
        out["is_pick"] = bool(fam and fam in settings["families"])
    return out


def add_pick_from_check(store: JobsStore, user_id: str, career_slug: str) -> Dict[str, Any]:
    """Each career someone checks adds its industry, until they have 3."""
    settings = _settings(store, user_id)
    fam = _family_of(career_slug)
    if fam and fam not in settings["families"] and len(settings["families"]) < MAX_PICKS:
        settings["families"] = settings["families"] + [fam]
        _save_settings(store, user_id, settings)
    return status(store, user_id, career_slug)


def update_settings(store: JobsStore, user_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    if not user_id:
        raise JobError("Sign in first.", 401)
    s = _settings(store, user_id)
    if "families" in data:
        fams = [f for f in dict.fromkeys(data.get("families") or []) if f in family_names()]
        if len(fams) > MAX_PICKS:
            raise JobError(f"Pick up to {MAX_PICKS} industries.")
        s["families"] = fams
    if "provinces" in data:
        s["provinces"] = [p for p in PROVINCES if p in (data.get("provinces") or [])]
    if "remote" in data:
        s["remote"] = bool(data.get("remote"))
    if "cv_id" in data:
        s["cv_id"] = _own_cv(store, user_id, data["cv_id"])["id"] if data.get("cv_id") else None
    if "email" in data:
        s["email"] = _clean(data.get("email"), 200)
    if "phone" in data:
        s["phone"] = _clean(data.get("phone"), 40)
    if "enabled" in data:
        s["enabled"] = bool(data.get("enabled"))
    if s["enabled"]:
        if not s["cv_id"]:
            cvs = store.list_cvs(user_id)
            if not cvs:
                raise JobError("Save a checked CV to your account first: check your CV with “Save this CV” ticked.")
            s["cv_id"] = cvs[0]["id"]
        if not s["families"]:
            raise JobError("Pick at least one industry.")
        if not (s["provinces"] or s["remote"]):
            raise JobError("Choose at least one province, or say remote work suits you.")
        if not _EMAIL.match(s["email"] or ""):
            raise JobError("Add the email address employers can reach you on.")
    _save_settings(store, user_id, s)
    return status(store, user_id)


# --- scoring a saved CV ----------------------------------------------------

def _parse(text: str) -> Tuple[ExtractedCV, Dict[str, Any]]:
    cv = extract_cv("cv.txt", text.encode("utf-8"))
    return cv, extract_skill_evidence(cv)


def _score(parsed: Tuple[ExtractedCV, Dict[str, Any]], career_slug: str) -> Tuple[CareerModel, ScoringResult]:
    model = get_career_model(career_slug)
    cv, evidence = parsed
    return model, score_career_readiness(evidence, model, cv_text=cv.raw_text)


def _open_job(store: JobsStore, job_id: str) -> Dict[str, Any]:
    job = store.get_job(job_id)
    if not job or job["status"] != "open":
        raise JobError("This job is no longer taking applications.", 404)
    return job


def rank_cvs_for_job(store: JobsStore, user_id: str, job_id: str) -> Dict[str, Any]:
    """The user's saved CVs, each scored against this job, best match first.
    They can still choose any of them."""
    if not user_id:
        raise JobError("Sign in first.", 401)
    job = _open_job(store, job_id)
    out = []
    for cv in store.list_cvs(user_id):
        try:
            _, result = _score(_parse(cv["cv_text"]), job["career_slug"])
        except (CVExtractionError, KeyError):
            continue
        out.append(_public_cv(cv) | {"score": result.overall_score, "strengths": result.strengths[:4]})
    out.sort(key=lambda c: -c["score"])
    already = any(a.get("applicant_user_id") == user_id for a in store.list_applications(job_id))
    return {"cvs": out, "already_applied": already}


def preview_for_job(store: JobsStore, analyses: Repository, user_id: str, job_id: str, cv_id: str) -> Dict[str, Any]:
    """The full evaluation of one saved CV for this job, for "Why 72%?".
    Made once per CV and career, then reused."""
    job = _open_job(store, job_id)
    cv = _own_cv(store, user_id, cv_id)
    previews = dict(cv.get("previews") or {})
    key = job["career_slug"]
    if previews.get(key) and analyses.get_analysis(previews[key]):
        return {"analysis_id": previews[key]}
    try:
        result = run_analysis(
            store=analyses, filename="cv.txt", file_bytes=cv["cv_text"].encode("utf-8"),
            first_name=cv.get("first_name") or "Your", surname=cv.get("surname") or "CV",
            career_slug=key, career_title=None,
        )
    except AnalysisError as exc:
        raise JobError(exc.message, exc.status_code) from exc
    previews[key] = result.analysis_id
    if len(previews) > 25:
        previews = dict(list(previews.items())[-25:])
    store.update_cv(cv_id, {"previews": previews})
    return {"analysis_id": result.analysis_id}


def apply_with_saved_cv(
    store: JobsStore, analyses: Repository, *, user_id: str, job_id: str, cv_id: str,
    email: str, phone: Optional[str] = None, first_name: str = "", surname: str = "",
    source: str = "manual", match_reasons: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    cv = _own_cv(store, user_id, cv_id)
    result = apply_to_job(
        store=store, analyses=analyses, job_id=job_id,
        first_name=_clean(first_name, 80) or cv.get("first_name") or "",
        surname=_clean(surname, 80) or cv.get("surname") or "",
        email=email, phone=phone, filename="cv.txt", file_bytes=cv["cv_text"].encode("utf-8"),
        source=source, applicant_user_id=user_id, saved_cv_id=cv_id, match_reasons=match_reasons,
    )
    store.update_cv(cv_id, {"updated_at": _now()})
    return result


# --- smart auto-apply --------------------------------------------------------

def _job_province(location: str) -> Optional[str]:
    loc = (location or "").lower()
    return next((p for p in PROVINCES if p.lower() in loc), None)


def _location_reason(job: Dict[str, Any], s: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """Location comes first: None means this job is in the wrong place."""
    if job.get("work_setting") == "remote":
        if not s.get("remote"):
            return None
        return {"kind": "location", "title": "Location", "detail": "It's a remote job, and you said remote work suits you."}
    province = _job_province(job.get("location") or "")
    if not province or province not in (s.get("provinces") or []):
        return None
    where = job["location"] + (" (hybrid)" if job.get("work_setting") == "hybrid" else "")
    return {"kind": "location", "title": "Location", "detail": f"{where} is in {province}, one of the provinces you chose."}


def _reasons(job, location, model: CareerModel, result: ScoringResult, cv: ExtractedCV) -> List[Dict[str, Any]]:
    reasons = [
        location,
        {"kind": "industry", "title": "Industry",
         "detail": f"{job['family']} is one of your auto-apply picks."},
        {"kind": "skills", "title": "Skills",
         "detail": f"Your CV scored {result.overall_score}% for this job, above the employer's bar of {job['auto_apply_bar']}%. "
                   "Skills your CV shows for it:",
         "items": result.strengths[:6]},
    ]
    shows: List[str] = []
    edu = result.education_info
    if edu and edu.level.value in EDUCATION_LABELS:
        label = EDUCATION_LABELS[edu.level.value]
        shows.append(f"{label} in {edu.field}" if edu.field else label)
    soc = model.onet.soc_code if model.onet else None
    for req in sa_requirements_for(soc, cv.raw_text):
        if req["found_in_cv"] and req["label"] not in shows:
            shows.append(req["label"])
    if shows:
        reasons.append({"kind": "education", "title": "Qualifications",
                        "detail": "What your CV shows that employers for this job look for:", "items": shows})
    return reasons


def _eligible_job(job: Dict[str, Any]) -> bool:
    if job.get("status") != "open" or job.get("apply_url"):
        return False
    return not (job.get("closes_on") and job["closes_on"] < date.today().isoformat())


def _match(job, s, parsed) -> Optional[Tuple[int, List[Dict[str, Any]]]]:
    location = _location_reason(job, s)
    if location is None or job.get("family") not in s["families"]:
        return None
    model, result = _score(parsed, job["career_slug"])
    if result.overall_score < job["auto_apply_bar"]:
        return None
    return result.overall_score, _reasons(job, location, model, result, parsed[0])


def _send(store, analyses, job, user_id, s, reasons) -> bool:
    try:
        res = apply_with_saved_cv(
            store, analyses, user_id=user_id, job_id=job["id"], cv_id=s["cv_id"],
            email=s["email"], phone=s.get("phone") or None, source="auto", match_reasons=reasons,
        )
    except JobError:
        return False
    return bool(res.get("applied"))


def auto_apply_for_job(store: JobsStore, analyses: Repository, job_id: str) -> int:
    """A new job: send it the best-matching auto-apply CVs, best first."""
    job = store.get_job(job_id)
    if not job or not _eligible_job(job):
        return 0
    apps = store.list_applications(job_id)
    room = AUTO_APPLY_CAP - sum(1 for a in apps if a["source"] == "auto")
    if room <= 0:
        return 0
    taken = {a.get("applicant_user_id") for a in apps}
    candidates = []
    for profile in store.list_auto_apply_profiles():
        user_id = profile["user_id"]
        s = DEFAULT_SETTINGS | (profile.get("auto_apply") or {})
        if not _ready(s) or user_id in taken or user_id == job["employer_user_id"]:
            continue
        cv = next((c for c in store.list_cvs(user_id) if c["id"] == s["cv_id"]), None)
        if not cv:
            continue
        try:
            m = _match(job, s, _parse(cv["cv_text"]))
        except (CVExtractionError, KeyError):
            continue
        if m:
            candidates.append((m[0], user_id, s, m[1]))
    candidates.sort(key=lambda c: -c[0])
    return sum(_send(store, analyses, job, uid, s, reasons) for _, uid, s, reasons in candidates[:room])


def auto_apply_for_user(store: JobsStore, analyses: Repository, user_id: str) -> int:
    """Someone switched auto-apply on or changed it: check the open jobs."""
    s = _settings(store, user_id)
    if not _ready(s):
        return 0
    cv = next((c for c in store.list_cvs(user_id) if c["id"] == s["cv_id"]), None)
    if not cv:
        return 0
    try:
        parsed = _parse(cv["cv_text"])
    except CVExtractionError:
        return 0
    sent = 0
    for job in store.list_open_jobs():
        if not _eligible_job(job) or job.get("employer_user_id") == user_id or job.get("family") not in s["families"]:
            continue
        apps = store.list_applications(job["id"])
        if any(a.get("applicant_user_id") == user_id for a in apps):
            continue
        if sum(1 for a in apps if a["source"] == "auto") >= AUTO_APPLY_CAP:
            continue
        try:
            m = _match(job, s, parsed)
        except KeyError:
            continue
        if m and _send(store, analyses, job, user_id, s, m[1]):
            sent += 1
    return sent
