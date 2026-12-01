"""
Jobs and applications: the rules from the Sirius plan.

- A job is filed under an O*NET career, which gives it its family (the
  search filter) and the skills applicants are scored on.
- Every job has an auto-apply bar. It only filters auto-applications;
  manual applications always reach the employer, ranked by score.
- At most AUTO_APPLY_CAP auto-applicants per job, so employers are never
  flooded.
- Applying runs the full CV evaluation against the job's career, so every
  applicant arrives with a score and a skill breakdown.
"""
from __future__ import annotations

import re
import uuid
from datetime import date, datetime, timezone
from typing import Any, Dict, List, Optional

from app.db.interface import Repository
from app.extractors.cv_extractor import CVExtractionError, extract_cv
from app.jobs.catalog import (
    CERT_KEYS,
    CERTIFICATION_PROVIDERS,
    JOB_TYPES,
    career_family,
    family_names,
    recommended_bar,
)
from app.jobs.store import JobsStore
from app.scoring.career_model import get_career_model
from app.services.analysis_service import AnalysisError, run_analysis

AUTO_APPLY_CAP = 20
APPLICATION_STATUSES = {"new", "shortlisted", "not_a_fit", "hired"}
# A certificate's "recognised by X% of employers" only shows once this many
# employers in the family have answered, so small numbers don't mislead.
MIN_EMPLOYERS_FOR_SHARE = 20
_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class JobError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _clean(value: Optional[str], limit: int) -> str:
    return (value or "").strip()[:limit]


# --- notifications ------------------------------------------------------

# What each update says, Indeed-style. The company name is added in front.
NOTE_KINDS = {
    "applied": "You applied",
    "auto_applied": "Auto-applied for you",
    "viewed": "reviewed your application",
    "shortlisted": "shortlisted you",
    "not_a_fit": "went with other applicants",
    "hired": "hired you",
}


def _notify(store: JobsStore, app: Dict[str, Any], job: Dict[str, Any], kind: str) -> None:
    """Adds an update to the applicant's notification box. Only signed-in
    applicants have a box; others are skipped."""
    user = app.get("applicant_user_id")
    if not user:
        return
    store.save_notification({
        "id": str(uuid.uuid4()),
        "user_id": user,
        "application_id": app["id"],
        "kind": kind,
        "source": app["source"],
        "company": job["company"],
        "job_title": job["title"],
        "read_at": None,
        "created_at": _now(),
    })


def notifications_for(store: JobsStore, user_id: str) -> Dict[str, Any]:
    if not user_id:
        raise JobError("Sign in to see your notifications.", 401)
    notes = store.list_notifications(user_id)
    return {
        "notifications": notes,
        "unread": {
            "auto": sum(1 for n in notes if not n.get("read_at") and n["source"] == "auto"),
            "manual": sum(1 for n in notes if not n.get("read_at") and n["source"] == "manual"),
        },
    }


def read_all(store: JobsStore, user_id: str) -> Dict[str, Any]:
    if not user_id:
        raise JobError("Sign in first.", 401)
    store.mark_notifications_read(user_id, _now())
    return {"ok": True}


def my_applications(store: JobsStore, user_id: str) -> Dict[str, Any]:
    if not user_id:
        raise JobError("Sign in to see your applications.", 401)
    return {"applications": store.list_applications_for_user(user_id)}


def mark_viewed(store: JobsStore, application_id: str, employer_user_id: str) -> Dict[str, Any]:
    """The first time an employer opens an application, the applicant is
    told it was reviewed."""
    app = store.get_application(application_id)
    if not app:
        raise JobError("Application not found.", 404)
    job = _owned_job(store, app["job_id"], employer_user_id)
    if not app.get("viewed_at"):
        store.mark_viewed(application_id, _now())
        _notify(store, app, job, "viewed")
    return {"id": application_id, "viewed": True}


# --- jobs ---------------------------------------------------------------

def create_job(store: JobsStore, data: Dict[str, Any]) -> Dict[str, Any]:
    employer = _clean(data.get("employer_user_id"), 120)
    if not employer:
        raise JobError("Sign in to post a job.", 401)
    title = _clean(data.get("title"), 120)
    company = _clean(data.get("company"), 120)
    description = _clean(data.get("description"), 8000)
    location = _clean(data.get("location"), 120)
    if not (title and company and description and location):
        raise JobError("Title, company, description and location are required.")

    job_type = data.get("job_type") or "entry"
    if job_type not in JOB_TYPES:
        raise JobError("Unknown job type.")

    career_slug = data.get("career_slug") or ""
    try:
        get_career_model(career_slug)
    except KeyError as exc:
        raise JobError("Pick the career this job is closest to.") from exc

    family = data.get("family") or career_family(career_slug)
    if family not in family_names():
        raise JobError("Unknown job family.")

    bar = data.get("auto_apply_bar")
    bar = recommended_bar(job_type) if bar is None else int(bar)
    if not 0 <= bar <= 100:
        raise JobError("The auto-apply bar must be between 0 and 100.")

    certs = [c for c in (data.get("certifications") or []) if c in CERT_KEYS]
    skills = [_clean(s, 80) for s in (data.get("skills") or []) if _clean(s, 80)][:20]

    closes_on = data.get("closes_on") or None
    if closes_on:
        try:
            date.fromisoformat(closes_on)
        except ValueError as exc:
            raise JobError("Closing date must be YYYY-MM-DD.") from exc

    job = {
        "id": str(uuid.uuid4()),
        "employer_user_id": employer,
        "company": company,
        "title": title,
        "description": description,
        "location": location,
        "job_type": job_type,
        "career_slug": career_slug,
        "family": family,
        "skills": skills,
        "certifications": certs,
        "auto_apply_bar": bar,
        "salary": _clean(data.get("salary"), 80) or None,
        "closes_on": closes_on,
        "status": "open",
        "created_at": _now(),
    }
    store.save_job(job)
    return public_job(job)


def public_job(job: Dict[str, Any]) -> Dict[str, Any]:
    """What job seekers see. The auto-apply bar is left out: it only
    concerns auto-apply, and showing it would put people off applying."""
    return {
        k: job.get(k)
        for k in ("id", "company", "title", "description", "location", "job_type",
                  "family", "skills", "salary", "closes_on", "status", "created_at")
    } | {"job_type_label": JOB_TYPES.get(job["job_type"], {}).get("label", "")}


def search_jobs(store: JobsStore, *, q: str = "", family: str = "", job_type: str = "", location: str = "") -> List[Dict[str, Any]]:
    jobs = store.list_open_jobs()
    today = date.today().isoformat()
    words = [w for w in q.lower().split() if w]
    out = []
    for j in jobs:
        if j.get("closes_on") and j["closes_on"] < today:
            continue
        if family and j["family"] != family:
            continue
        if job_type and j["job_type"] != job_type:
            continue
        if location and location.lower() not in j["location"].lower():
            continue
        if words:
            hay = f"{j['title']} {j['company']} {j['description']} {' '.join(j.get('skills') or [])}".lower()
            if not all(w in hay for w in words):
                continue
        out.append(public_job(j))
    return out


def _owned_job(store: JobsStore, job_id: str, employer_user_id: str) -> Dict[str, Any]:
    job = store.get_job(job_id)
    if not job:
        raise JobError("Job not found.", 404)
    if not employer_user_id or job["employer_user_id"] != employer_user_id:
        # Same answer as not found, so job ids can't be probed.
        raise JobError("Job not found.", 404)
    return job


def employer_jobs(store: JobsStore, employer_user_id: str) -> List[Dict[str, Any]]:
    out = []
    for j in store.list_jobs_for_employer(employer_user_id):
        apps = store.list_applications(j["id"])
        out.append(j | {
            "applicant_count": len(apps),
            "auto_count": sum(1 for a in apps if a["source"] == "auto"),
            "job_type_label": JOB_TYPES.get(j["job_type"], {}).get("label", ""),
        })
    return out


def employer_job_detail(store: JobsStore, job_id: str, employer_user_id: str) -> Dict[str, Any]:
    job = _owned_job(store, job_id, employer_user_id)
    apps = store.list_applications(job_id)
    return {
        "job": job | {"job_type_label": JOB_TYPES.get(job["job_type"], {}).get("label", "")},
        # Ranked: best match first. Name and full CV are visible straight
        # away (plan decision), with the breakdown explaining the rank.
        "applications": apps,
    }


def set_status(store: JobsStore, application_id: str, employer_user_id: str, status: str) -> Dict[str, Any]:
    if status not in APPLICATION_STATUSES:
        raise JobError("Unknown status.")
    app = store.get_application(application_id)
    if not app:
        raise JobError("Application not found.", 404)
    job = _owned_job(store, app["job_id"], employer_user_id)
    if status == app["status"]:
        return {"id": application_id, "status": status}
    store.set_application_status(application_id, status)
    if not app.get("viewed_at"):
        store.mark_viewed(application_id, _now())
    if status != "new":
        _notify(store, app, job, status)
    if status == "hired":
        store.set_job_status(job["id"], "filled")
    return {"id": application_id, "status": status}


# --- applying -----------------------------------------------------------

def apply_to_job(
    *,
    store: JobsStore,
    analyses: Repository,
    job_id: str,
    first_name: str,
    surname: str,
    email: str,
    phone: Optional[str],
    filename: str,
    file_bytes: bytes,
    source: str,
    applicant_user_id: Optional[str],
) -> Dict[str, Any]:
    job = store.get_job(job_id)
    if not job or job["status"] != "open":
        raise JobError("This job is no longer taking applications.", 404)
    if source not in ("manual", "auto"):
        raise JobError("Unknown application source.")
    email = _clean(email, 200)
    if not _EMAIL.match(email):
        raise JobError("Enter a valid email address so the employer can reach you.")

    existing = store.list_applications(job_id)
    if applicant_user_id and any(a.get("applicant_user_id") == applicant_user_id for a in existing):
        raise JobError("You've already applied for this job.", 409)
    if source == "auto" and sum(1 for a in existing if a["source"] == "auto") >= AUTO_APPLY_CAP:
        raise JobError("This job has reached its auto-apply limit.", 409)

    # The full CV evaluation, against this job's career.
    try:
        result = run_analysis(
            store=analyses,
            filename=filename,
            file_bytes=file_bytes,
            first_name=first_name,
            surname=surname,
            career_slug=job["career_slug"],
            career_title=None,
        )
    except AnalysisError as exc:
        raise JobError(exc.message, exc.status_code) from exc

    if source == "auto" and result.score < job["auto_apply_bar"]:
        # Never silence: the applicant gets steps instead of a dead end.
        return {
            "applied": False,
            "reason": "below_bar",
            "analysis_id": result.analysis_id,
            "message": "This employer is looking for a closer match right now. Your steps below show how to get there.",
            "next_steps": result.recommendations[:3],
        }

    try:
        cv_text = extract_cv(filename, file_bytes).raw_text[:20000]
    except CVExtractionError:
        cv_text = ""

    application = {
        "id": str(uuid.uuid4()),
        "job_id": job_id,
        "analysis_id": result.analysis_id,
        "applicant_user_id": applicant_user_id,
        "first_name": result.first_name,
        "surname": result.surname,
        "email": email,
        "phone": _clean(phone, 40) or None,
        "score": result.score,
        "breakdown": [b.model_dump() for b in result.skill_breakdown if not b.is_tool][:12],
        "cv_text": cv_text,
        "source": source,
        "status": "new",
        "created_at": _now(),
        "viewed_at": None,
    }
    store.save_application(application)
    _notify(store, application, job, "auto_applied" if source == "auto" else "applied")
    return {"applied": True, "application_id": application["id"], "analysis_id": result.analysis_id}


# --- certificates ---------------------------------------------------------

def certification_options(store: JobsStore, family: str = "") -> Dict[str, Any]:
    share: Dict[str, int] = {}
    if family:
        stats = store.certification_counts(family)
        if stats["employers"] >= MIN_EMPLOYERS_FOR_SHARE:
            share = {k: round(100 * v / stats["employers"]) for k, v in stats["counts"].items()}
    return {
        "top": CERTIFICATION_PROVIDERS[:3],
        "all": CERTIFICATION_PROVIDERS,
        "share_by_key": share,  # empty until enough employers have answered
    }
