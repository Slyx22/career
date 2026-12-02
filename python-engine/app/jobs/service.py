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
from urllib.parse import urlparse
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


def _website(value: Optional[str]) -> Optional[str]:
    """A tidy https address, None if left empty, or an error if it isn't one."""
    v = _clean(value, 200)
    if not v:
        return None
    if not re.match(r"^https?://", v, re.I):
        v = "https://" + v
    u = urlparse(v)
    if u.scheme not in ("http", "https") or "." not in u.netloc or " " in v or "@" in u.netloc:
        raise JobError("That website doesn't look right. Try something like kopano.co.za.")
    return v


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


# --- profiles -------------------------------------------------------------
# What a signed-in user told us once ("who are you?") and their latest CV
# check, so they're never asked again and jobs open once they've checked.

ROLES = {"employer", "seeker", "cv_only"}


def get_profile(store: JobsStore, user_id: str) -> Dict[str, Any]:
    if not user_id:
        raise JobError("Sign in first.", 401)
    p = store.get_profile(user_id) or {}
    return {
        "user_id": user_id,
        "role": p.get("role"),
        "cv_checked": bool(p.get("last_analysis_id")),
        "last_analysis_id": p.get("last_analysis_id"),
        "last_score": p.get("last_score"),
        "last_career": p.get("last_career"),
    }


def set_role(store: JobsStore, user_id: str, role: str) -> Dict[str, Any]:
    if not user_id:
        raise JobError("Sign in first.", 401)
    if role not in ROLES:
        raise JobError("Pick employer, job seeker or CV check.")
    store.upsert_profile({"user_id": user_id, "role": role, "updated_at": _now()})
    return get_profile(store, user_id)


def get_organisation(store: JobsStore, user_id: str) -> Dict[str, Any]:
    """The employer's saved organisation: filled in on every new job."""
    if not user_id:
        raise JobError("Sign in first.", 401)
    p = store.get_profile(user_id) or {}
    return {
        "company": p.get("org_company") or "",
        "website": p.get("org_website") or "",
        "location": p.get("org_location") or "",
        "saved": bool(p.get("org_company")),
    }


def set_organisation(store: JobsStore, user_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    if not user_id:
        raise JobError("Sign in first.", 401)
    company = _clean(data.get("company"), 120)
    if not company:
        raise JobError("Add your organisation's name.")
    store.upsert_profile({
        "user_id": user_id,
        "org_company": company,
        "org_website": _website(data.get("website")) or "",
        "org_location": _clean(data.get("location"), 120),
        "updated_at": _now(),
    })
    return get_organisation(store, user_id)


def record_cv_check(store: JobsStore, analyses: Repository, user_id: str, analysis_id: str) -> Dict[str, Any]:
    """Called after a signed-in user's CV check. The analysis must exist;
    its score and career are copied so the profile can be shown quickly."""
    if not user_id:
        raise JobError("Sign in first.", 401)
    a = analyses.get_analysis(analysis_id)
    if not a:
        raise JobError("That CV check wasn't found.", 404)
    store.upsert_profile({
        "user_id": user_id,
        "last_analysis_id": analysis_id,
        "last_score": a.get("score"),
        "last_career": a.get("career"),
        "updated_at": _now(),
    })
    return get_profile(store, user_id)


# --- messages -------------------------------------------------------------

MAX_MESSAGE = 2000


def _conversation(store: JobsStore, application_id: str, user_id: str):
    """The application, its job, and this user's side of the conversation.
    Only the job's employer and the applicant are part of it."""
    if not user_id:
        raise JobError("Sign in to see messages.", 401)
    app = store.get_application(application_id)
    if not app:
        raise JobError("Conversation not found.", 404)
    job = store.get_job(app["job_id"])
    if not job:
        raise JobError("Conversation not found.", 404)
    if job["employer_user_id"] == user_id:
        role = "employer"
    elif app.get("applicant_user_id") and app["applicant_user_id"] == user_id:
        role = "applicant"
    else:
        raise JobError("Conversation not found.", 404)
    return app, job, role


def thread(store: JobsStore, application_id: str, user_id: str) -> Dict[str, Any]:
    app, job, role = _conversation(store, application_id, user_id)
    other = "applicant" if role == "employer" else "employer"
    store.mark_messages_read(application_id, other, _now())
    messages = store.list_messages(application_id)
    can_send = role == "employer" and bool(app.get("applicant_user_id")) or (role == "applicant" and bool(messages))
    return {
        "application_id": application_id,
        "role": role,
        "company": job["company"],
        "job_title": job["title"],
        "applicant_name": f"{app['first_name']} {app['surname']}",
        "can_send": can_send,
        # Applicants who weren't signed in when they applied have no inbox.
        "reason": None if can_send else ("applicant_signed_out" if role == "employer" else "employer_first"),
        "messages": [
            {"id": m["id"], "mine": m["sender_role"] == role, "body": m["body"], "created_at": m["created_at"], "read_at": m.get("read_at")}
            for m in messages
        ],
    }


def send_message(store: JobsStore, application_id: str, user_id: str, body: str) -> Dict[str, Any]:
    app, job, role = _conversation(store, application_id, user_id)
    body = (body or "").strip()
    if not body:
        raise JobError("Write a message first.")
    if len(body) > MAX_MESSAGE:
        raise JobError(f"Messages can be up to {MAX_MESSAGE} characters.")
    if not app.get("applicant_user_id"):
        raise JobError("This applicant wasn't signed in when they applied, so they can't get messages on Sirius. Use their email or phone.", 409)
    if role == "applicant" and not store.list_messages(application_id):
        raise JobError("You can reply once the employer has messaged you.", 403)
    msg = {
        "id": str(uuid.uuid4()),
        "application_id": application_id,
        "employer_user_id": job["employer_user_id"],
        "applicant_user_id": app["applicant_user_id"],
        "sender_role": role,
        "body": body,
        "company": job["company"],
        "job_title": job["title"],
        "applicant_name": f"{app['first_name']} {app['surname']}",
        "read_at": None,
        "created_at": _now(),
    }
    store.save_message(msg)
    return {"id": msg["id"], "created_at": msg["created_at"]}


def inbox(store: JobsStore, user_id: str) -> Dict[str, Any]:
    if not user_id:
        raise JobError("Sign in to see messages.", 401)
    convos: Dict[str, Dict[str, Any]] = {}
    for m in store.messages_for_user(user_id):  # newest first
        role = "employer" if m["employer_user_id"] == user_id else "applicant"
        c = convos.get(m["application_id"])
        if c is None:
            c = convos[m["application_id"]] = {
                "application_id": m["application_id"],
                "role": role,
                "title": m["applicant_name"] if role == "employer" else m["company"],
                "job_title": m["job_title"],
                "last_message": m["body"][:140],
                "last_from_me": m["sender_role"] == role,
                "last_at": m["created_at"],
                "unread": 0,
            }
        if m["sender_role"] != c["role"] and not m.get("read_at"):
            c["unread"] += 1
    items = list(convos.values())
    return {"conversations": items, "unread": sum(c["unread"] for c in items)}


# --- jobs ---------------------------------------------------------------

EMPLOYMENT_TYPES = {
    "permanent": "Permanent", "contract": "Contract", "fixed_term": "Fixed term",
    "temporary": "Temporary", "full_time": "Full-time", "part_time": "Part-time",
}
WORK_SETTINGS = {"onsite": "On-site", "hybrid": "Hybrid", "remote": "Remote"}
PAY_PERIODS = {"hour": "an hour", "day": "a day", "week": "a week", "month": "a month", "year": "a year"}
# The description, Indeed-style, in guided sections.
SECTIONS = {
    "about": "About us",
    "duties": "What you'll do",
    "requirements": "What you'll need",
    "nice_to_have": "Nice to have",
    "process": "How we hire",
}


def _rand(n: int) -> str:
    return "R" + f"{n:,}".replace(",", " ")


def pay_text(pay_min: Optional[int], pay_max: Optional[int], period: Optional[str]) -> Optional[str]:
    """'R350 000 a year', 'R18 000 – R22 000 a month' or 'Up to R22 000 a month'."""
    if not period or (pay_min is None and pay_max is None):
        return None
    per = PAY_PERIODS[period]
    if pay_min is not None and pay_max is not None and pay_min != pay_max:
        return f"{_rand(pay_min)} – {_rand(pay_max)} {per}"
    if pay_min is None:
        return f"Up to {_rand(pay_max)} {per}"
    return f"{_rand(pay_min)} {per}"


def _pay_amount(v: Any) -> Optional[int]:
    if v in (None, ""):
        return None
    try:
        n = int(float(str(v).replace(" ", "").replace(",", "").lstrip("Rr")))
    except ValueError as exc:
        raise JobError("Pay must be a number, like 18000.") from exc
    if not 0 < n <= 100_000_000:
        raise JobError("Pay must be a positive amount.")
    return n


def _sections(raw: Any) -> Dict[str, str]:
    if not isinstance(raw, dict):
        return {}
    return {k: _clean(raw.get(k), 4000) for k in SECTIONS if _clean(raw.get(k), 4000)}


def _compose(sections: Dict[str, str]) -> str:
    return "\n\n".join(f"{SECTIONS[k]}\n{v}" for k, v in sections.items())

def create_job(store: JobsStore, data: Dict[str, Any]) -> Dict[str, Any]:
    employer = _clean(data.get("employer_user_id"), 120)
    if not employer:
        raise JobError("Sign in to post a job.", 401)
    title = _clean(data.get("title"), 120)
    company = _clean(data.get("company"), 120)
    sections = _sections(data.get("sections"))
    description = _compose(sections)[:12000] if sections else _clean(data.get("description"), 8000)
    # Optional: "Town, Province", just one of them, or "" if skipped.
    location = _clean(data.get("location"), 120) or ""
    website = _website(data.get("website"))
    if not (title and company and description):
        raise JobError("Title, company and description are required.")
    if sections and "duties" not in sections:
        raise JobError("Say what the person will do in \u201cWhat you'll do\u201d.")

    pay_min, pay_max = _pay_amount(data.get("pay_min")), _pay_amount(data.get("pay_max"))
    if pay_min is not None and pay_max is not None and pay_max < pay_min:
        pay_min, pay_max = pay_max, pay_min
    pay_period = data.get("pay_period") or None
    if (pay_min is not None or pay_max is not None) and pay_period not in PAY_PERIODS:
        raise JobError("Say whether the pay is per hour, day, week, month or year.")
    if pay_min is None and pay_max is None:
        pay_period = None

    employment_types = [t for t in dict.fromkeys(data.get("employment_types") or []) if t in EMPLOYMENT_TYPES]
    work_setting = data.get("work_setting") or None
    if work_setting is not None and work_setting not in WORK_SETTINGS:
        raise JobError("Unknown work setting.")
    benefits = list(dict.fromkeys(_clean(b, 60) for b in (data.get("benefits") or []) if _clean(b, 60)))[:15]
    try:
        apply_url = _website(data.get("apply_url"))
    except JobError as exc:
        raise JobError("That application link doesn't look right. Paste the full link to your careers page.") from exc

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
        "salary": pay_text(pay_min, pay_max, pay_period) or _clean(data.get("salary"), 80) or None,
        "closes_on": closes_on,
        "status": "open",
        "created_at": _now(),
        "website": website,
        "pay_min": pay_min,
        "pay_max": pay_max,
        "pay_period": pay_period,
        "employment_types": employment_types,
        "work_setting": work_setting,
        "benefits": benefits,
        "sections": sections or None,
        "apply_url": apply_url,
    }
    store.save_job(job)
    # The first job sets up the employer's organisation, so the next job
    # starts with it filled in. Later jobs don't change it.
    if not (store.get_profile(employer) or {}).get("org_company"):
        store.upsert_profile({
            "user_id": employer, "org_company": company, "org_website": website or "",
            "org_location": location, "updated_at": _now(),
        })
    return public_job(job)


def public_job(job: Dict[str, Any]) -> Dict[str, Any]:
    """What job seekers see. The auto-apply bar is left out: it only
    concerns auto-apply, and showing it would put people off applying."""
    return {
        k: job.get(k)
        for k in ("id", "company", "title", "description", "location", "job_type",
                  "family", "skills", "salary", "closes_on", "status", "created_at", "website",
                  "pay_min", "pay_max", "pay_period", "work_setting", "apply_url")
    } | {
        "job_type_label": JOB_TYPES.get(job["job_type"], {}).get("label", ""),
        "employment_types": [EMPLOYMENT_TYPES[t] for t in (job.get("employment_types") or []) if t in EMPLOYMENT_TYPES],
        "work_setting_label": WORK_SETTINGS.get(job.get("work_setting") or "", None),
        "benefits": job.get("benefits") or [],
        "sections": [
            {"key": k, "title": SECTIONS[k], "text": (job.get("sections") or {})[k]}
            for k in SECTIONS if (job.get("sections") or {}).get(k)
        ],
    }


def search_jobs(store: JobsStore, *, q: str = "", family: str = "", job_type: str = "", location: str = "",
                work_setting: str = "") -> List[Dict[str, Any]]:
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
        remote = j.get("work_setting") == "remote"
        # Remote jobs can be done from anywhere, so every province finds them.
        if location and not remote and location.lower() not in (j["location"] or "").lower():
            continue
        if work_setting and j.get("work_setting") != work_setting:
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
    saved_cv_id: Optional[str] = None,
    match_reasons: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    job = store.get_job(job_id)
    if not job or job["status"] != "open":
        raise JobError("This job is no longer taking applications.", 404)
    if job.get("apply_url"):
        # Applications for this job go to the employer's own site, so
        # neither people nor auto-apply can send a CV here.
        raise JobError("This employer takes applications on their own site.", 409)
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
        "saved_cv_id": saved_cv_id,
        "match_reasons": match_reasons,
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


# --- fault reports --------------------------------------------------------

def save_fault_report(store: JobsStore, data: Dict[str, Any]) -> Dict[str, Any]:
    """Keeps every "Report a fault" message. The website emails it to us;
    this copy means none are lost if the email fails."""
    message = _clean(data.get("message"), 4000)
    if len(message) < 5:
        raise JobError("Tell us a little about what went wrong.")
    report = {
        "id": str(uuid.uuid4()),
        "user_id": _clean(data.get("user_id"), 120) or None,
        "email": _clean(data.get("email"), 200) or None,
        "page": _clean(data.get("page"), 300) or None,
        "message": message,
        "user_agent": _clean(data.get("user_agent"), 300) or None,
        "emailed": bool(data.get("emailed")),
        "created_at": _now(),
    }
    store.save_fault_report(report)
    return {"id": report["id"]}
