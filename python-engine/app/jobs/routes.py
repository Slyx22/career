"""
/api/jobs/* endpoints. The website's server calls these; it passes the
signed-in Clerk user id only after verifying the session itself, the
same pattern as /api/certificates.
"""
from __future__ import annotations

from typing import Dict, List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field

from app.db.interface import Repository
from app.db.local_store import get_store
from app.jobs import auto_apply, service
from app.jobs.catalog import JOB_TYPES, family_names, recommended_bar, suggest_careers
from app.jobs.store import JobsStore, get_jobs_store

router = APIRouter(prefix="/jobs")
MAX_UPLOAD_BYTES = 10 * 1024 * 1024


def _jobs() -> JobsStore:
    return get_jobs_store()


def _analyses() -> Repository:
    return get_store()


def _run(fn, *args, **kwargs):
    try:
        return fn(*args, **kwargs)
    except service.JobError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


class JobIn(BaseModel):
    employer_user_id: str
    company: str
    title: str
    description: str = ""
    location: str = ""
    job_type: str = "entry"
    career_slug: str
    family: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    auto_apply_bar: Optional[int] = None
    salary: Optional[str] = None
    closes_on: Optional[str] = None
    website: Optional[str] = None
    pay_min: Optional[float] = None
    pay_max: Optional[float] = None
    pay_period: Optional[str] = None
    employment_types: List[str] = Field(default_factory=list)
    work_setting: Optional[str] = None
    benefits: List[str] = Field(default_factory=list)
    sections: Optional[Dict[str, str]] = None
    apply_url: Optional[str] = None


class OrganisationIn(BaseModel):
    company: str
    website: Optional[str] = None
    location: Optional[str] = None


class FaultIn(BaseModel):
    message: str
    email: Optional[str] = None
    page: Optional[str] = None
    user_id: Optional[str] = None
    user_agent: Optional[str] = None
    emailed: bool = False


class StatusIn(BaseModel):
    employer_user_id: str
    status: str


class EmployerIn(BaseModel):
    employer_user_id: str


class RoleIn(BaseModel):
    role: str


class CvCheckIn(BaseModel):
    analysis_id: str


class MessageIn(BaseModel):
    user_id: str
    body: str


@router.get("/meta")
def meta():
    return {
        "families": family_names(),
        "job_types": [{"key": k, "label": v["label"], "bar": v["bar"]} for k, v in JOB_TYPES.items()],
        "auto_apply_cap": service.AUTO_APPLY_CAP,
        "employment_types": [{"key": k, "label": v} for k, v in service.EMPLOYMENT_TYPES.items()],
        "work_settings": [{"key": k, "label": v} for k, v in service.WORK_SETTINGS.items()],
        "pay_periods": [{"key": k, "label": v} for k, v in service.PAY_PERIODS.items()],
        "sections": [{"key": k, "title": v} for k, v in service.SECTIONS.items()],
    }


@router.get("/suggest")
def suggest(title: str):
    return {"suggestions": suggest_careers(title)}


@router.get("/recommended-bar")
def bar(job_type: str):
    return {"bar": recommended_bar(job_type), "basis": "job_type"}


@router.get("/certifications")
def certifications(family: str = "", store: JobsStore = Depends(_jobs)):
    return service.certification_options(store, family)


@router.get("")
def list_jobs(q: str = "", family: str = "", job_type: str = "", location: str = "", work_setting: str = "",
              store: JobsStore = Depends(_jobs)):
    return {"jobs": service.search_jobs(store, q=q, family=family, job_type=job_type, location=location,
                                        work_setting=work_setting)}


@router.post("")
def create(job: JobIn, background: BackgroundTasks, store: JobsStore = Depends(_jobs), analyses: Repository = Depends(_analyses)):
    created = _run(service.create_job, store, job.model_dump())
    # Smart auto-apply: send the new job the best-matching CVs, after the
    # employer already has their answer.
    background.add_task(_safe, auto_apply.auto_apply_for_job, store, analyses, created["id"])
    return created


def _safe(fn, *args):
    try:
        fn(*args)
    except Exception as exc:  # never let a background run take the engine down
        print(f"[auto-apply] {fn.__name__} failed: {exc}")


@router.get("/employer/{employer_user_id}")
def my_jobs(employer_user_id: str, store: JobsStore = Depends(_jobs)):
    return {"jobs": service.employer_jobs(store, employer_user_id)}


@router.get("/employer/{employer_user_id}/{job_id}")
def my_job(employer_user_id: str, job_id: str, store: JobsStore = Depends(_jobs)):
    return _run(service.employer_job_detail, store, job_id, employer_user_id)


@router.post("/applications/{application_id}/status")
def status(application_id: str, body: StatusIn, store: JobsStore = Depends(_jobs)):
    return _run(service.set_status, store, application_id, body.employer_user_id, body.status)


@router.post("/applications/{application_id}/viewed")
def viewed(application_id: str, body: EmployerIn, store: JobsStore = Depends(_jobs)):
    return _run(service.mark_viewed, store, application_id, body.employer_user_id)


@router.get("/seeker/{user_id}/notifications")
def notifications(user_id: str, store: JobsStore = Depends(_jobs)):
    return _run(service.notifications_for, store, user_id)


@router.post("/seeker/{user_id}/notifications/read")
def notifications_read(user_id: str, store: JobsStore = Depends(_jobs)):
    return _run(service.read_all, store, user_id)


@router.get("/seeker/{user_id}/applications")
def seeker_applications(user_id: str, store: JobsStore = Depends(_jobs)):
    return _run(service.my_applications, store, user_id)


@router.get("/profile/{user_id}")
def profile_route(user_id: str, store: JobsStore = Depends(_jobs)):
    return _run(service.get_profile, store, user_id)


@router.post("/profile/{user_id}/role")
def role_route(user_id: str, body: RoleIn, store: JobsStore = Depends(_jobs)):
    return _run(service.set_role, store, user_id, body.role)


@router.get("/profile/{user_id}/organisation")
def organisation_route(user_id: str, store: JobsStore = Depends(_jobs)):
    return _run(service.get_organisation, store, user_id)


@router.post("/profile/{user_id}/organisation")
def organisation_save_route(user_id: str, body: OrganisationIn, store: JobsStore = Depends(_jobs)):
    return _run(service.set_organisation, store, user_id, body.model_dump())


@router.post("/faults")
def fault_route(body: FaultIn, store: JobsStore = Depends(_jobs)):
    return _run(service.save_fault_report, store, body.model_dump())


@router.post("/profile/{user_id}/cv-check")
def cv_check_route(user_id: str, body: CvCheckIn, store: JobsStore = Depends(_jobs), analyses: Repository = Depends(_analyses)):
    profile = _run(service.record_cv_check, store, analyses, user_id, body.analysis_id)
    # Each career checked adds its industry to the auto-apply picks (up to 3).
    a = analyses.get_analysis(body.analysis_id) or {}
    slug = (a.get("payload") or {}).get("career_slug", "")
    if slug:
        profile["auto_apply"] = _run(auto_apply.add_pick_from_check, store, user_id, slug)
    return profile


# --- saved CVs and auto-apply ----------------------------------------------

class AutoApplyIn(BaseModel):
    enabled: Optional[bool] = None
    families: Optional[List[str]] = None
    provinces: Optional[List[str]] = None
    remote: Optional[bool] = None
    cv_id: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None


class CvPick(BaseModel):
    user_id: str
    cv_id: str


class SavedApplyIn(CvPick):
    email: str
    phone: Optional[str] = None
    first_name: Optional[str] = None
    surname: Optional[str] = None


@router.get("/auto-apply/{user_id}")
def auto_apply_status(user_id: str, career_slug: str = "", store: JobsStore = Depends(_jobs)):
    return _run(auto_apply.status, store, user_id, career_slug)


@router.post("/auto-apply/{user_id}")
def auto_apply_save(user_id: str, body: AutoApplyIn, background: BackgroundTasks,
                    store: JobsStore = Depends(_jobs), analyses: Repository = Depends(_analyses)):
    out = _run(auto_apply.update_settings, store, user_id, body.model_dump(exclude_unset=True))
    if out.get("ready"):
        background.add_task(_safe, auto_apply.auto_apply_for_user, store, analyses, user_id)
    return out


@router.delete("/cvs/{user_id}/{cv_id}")
def delete_cv(user_id: str, cv_id: str, store: JobsStore = Depends(_jobs)):
    return _run(auto_apply.delete_saved_cv, store, user_id, cv_id)


@router.get("/{job_id}/cvs/{user_id}")
def ranked_cvs(job_id: str, user_id: str, store: JobsStore = Depends(_jobs)):
    return _run(auto_apply.rank_cvs_for_job, store, user_id, job_id)


@router.post("/{job_id}/cv-preview")
def cv_preview(job_id: str, body: CvPick, store: JobsStore = Depends(_jobs), analyses: Repository = Depends(_analyses)):
    return _run(auto_apply.preview_for_job, store, analyses, body.user_id, job_id, body.cv_id)


@router.post("/{job_id}/apply-saved")
def apply_saved(job_id: str, body: SavedApplyIn, store: JobsStore = Depends(_jobs), analyses: Repository = Depends(_analyses)):
    return _run(
        auto_apply.apply_with_saved_cv, store, analyses, user_id=body.user_id, job_id=job_id, cv_id=body.cv_id,
        email=body.email, phone=body.phone, first_name=body.first_name or "", surname=body.surname or "",
    )


@router.get("/inbox/{user_id}")
def inbox_route(user_id: str, store: JobsStore = Depends(_jobs)):
    return _run(service.inbox, store, user_id)


@router.get("/messages/{application_id}")
def thread_route(application_id: str, user_id: str, store: JobsStore = Depends(_jobs)):
    return _run(service.thread, store, application_id, user_id)


@router.post("/messages/{application_id}")
def send_route(application_id: str, body: MessageIn, store: JobsStore = Depends(_jobs)):
    return _run(service.send_message, store, application_id, body.user_id, body.body)


@router.get("/{job_id}")
def get_job(job_id: str, store: JobsStore = Depends(_jobs)):
    job = store.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    return service.public_job(job)


@router.post("/{job_id}/apply")
async def apply(
    job_id: str,
    first_name: str = Form(...),
    surname: str = Form(...),
    email: str = Form(...),
    phone: Optional[str] = Form(None),
    source: str = Form("manual"),
    applicant_user_id: Optional[str] = Form(None),
    save_cv: Optional[str] = Form(None),
    file: UploadFile = File(...),
    store: JobsStore = Depends(_jobs),
    analyses: Repository = Depends(_analyses),
):
    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="File is too large (10MB limit).")
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    out = _run(
        service.apply_to_job,
        store=store, analyses=analyses, job_id=job_id,
        first_name=first_name, surname=surname, email=email, phone=phone,
        filename=file.filename or "", file_bytes=data, source=source,
        applicant_user_id=applicant_user_id or None,
    )
    # A new CV used to apply can be kept in the account too, if they ticked it.
    if applicant_user_id and save_cv == "yes" and out.get("applied"):
        from app.extractors.cv_extractor import CVExtractionError, extract_cv

        try:
            job = store.get_job(job_id) or {}
            out["saved_cv_id"] = auto_apply.save_cv(
                store, applicant_user_id, text=extract_cv(file.filename or "", data).raw_text,
                first_name=first_name, surname=surname, filename=file.filename or "", career=job.get("title", ""),
            )
        except (CVExtractionError, service.JobError):
            pass
    return out
