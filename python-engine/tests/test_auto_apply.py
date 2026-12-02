"""Saved CVs, auto-apply picks, choosing a CV when applying, and smart
auto-apply (location first, then industry, then the employer's bar)."""
import io
import os
import tempfile

os.environ.setdefault("LOCAL_DB_PATH", os.path.join(tempfile.gettempdir(), "test_local_dev.db"))

from docx import Document
from fastapi.testclient import TestClient

from app.jobs import auto_apply
from app.jobs import store as jobs_store_module
from app.jobs.store import LocalJobsStore
from app.main import app

client = TestClient(app)

STRONG = """Pearl Mokoena
Pretoria
EXPERIENCE
Data analyst at Kopano Logistics. Wrote SQL queries and Python scripts, built Excel
models and Tableau dashboards, ran statistics and machine learning on sales data,
presented findings to managers.
EDUCATION
BCom Information Systems, University of Pretoria
Matric, 2016
SKILLS
Python, SQL, Excel, Tableau, statistics, machine learning, mathematics, communication
"""
WEAK = "Pearl Mokoena\nWaiter at a restaurant. Served customers and handled cash.\nMatric 2019"


def _docx(text: str) -> bytes:
    doc = Document()
    for line in text.splitlines():
        doc.add_paragraph(line)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _fresh(tmp_path):
    jobs_store_module._instance = LocalJobsStore(str(tmp_path / "jobs.db"))
    return jobs_store_module._instance


def _slug(title="Data analyst"):
    return client.get("/api/jobs/suggest", params={"title": title}).json()["suggestions"][0]["slug"]


def _check(user, text, career=None, save=True):
    r = client.post(
        "/api/analyze",
        data={"first_name": "Pearl", "surname": "Mokoena", "career": career or _slug(),
              **({"user_id": user, "save_cv": "yes"} if save else {})},
        files={"file": ("cv.docx", _docx(text), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
    )
    assert r.status_code == 200, r.text
    data = r.json()
    if user:
        client.post(f"/api/jobs/profile/{user}/cv-check", json={"analysis_id": data["analysis_id"]})
    return data


def _job(employer="emp_1", **extra):
    body = {
        "employer_user_id": employer, "company": "Kopano Logistics", "title": "Junior data analyst",
        "description": "Analyse delivery data.", "location": "Sandton, Gauteng", "job_type": "graduate",
        "career_slug": _slug(), "auto_apply_bar": 30,
    } | extra
    r = client.post("/api/jobs", json=body)
    assert r.status_code == 200, r.text
    return r.json()


def _turn_on(user, **extra):
    r = client.post(f"/api/jobs/auto-apply/{user}", json={
        "enabled": True, "provinces": ["Gauteng"], "remote": False, "email": "pearl@example.com", **extra})
    assert r.status_code == 200, r.text
    return r.json()


def test_checked_cv_is_saved_once_and_only_when_asked(tmp_path):
    _fresh(tmp_path)
    first = _check("u1", STRONG)
    assert first["saved_cv_id"]
    again = _check("u1", STRONG, career=_slug("Accountant"))
    assert again["saved_cv_id"] == first["saved_cv_id"]  # same CV, kept once
    assert _check("u1", WEAK, save=False)["saved_cv_id"] is None
    cvs = client.get("/api/jobs/auto-apply/u1").json()["cvs"]
    assert len(cvs) == 1 and len(cvs[0]["careers"]) == 2


def test_each_check_adds_an_industry_up_to_three(tmp_path):
    _fresh(tmp_path)
    for title in ("Data analyst", "Accountant", "Registered nurse", "Electrician"):
        _check("u2", STRONG, career=_slug(title))
    st = client.get("/api/jobs/auto-apply/u2", params={"career_slug": _slug("Electrician")}).json()
    assert len(st["families"]) == 3
    assert st["is_pick"] is False  # the 4th check didn't push one out
    # They can swap it in themselves.
    swapped = st["families"][:2] + [st["career_family"]]
    assert client.post("/api/jobs/auto-apply/u2", json={"families": swapped}).json()["families"] == swapped
    assert client.post("/api/jobs/auto-apply/u2", json={"families": st["all_families"][:4]}).status_code == 400


def test_saved_cvs_are_ranked_for_a_job_and_any_can_be_used(tmp_path):
    _fresh(tmp_path)
    _check("u3", WEAK)
    _check("u3", STRONG)
    job = _job()
    ranked = client.get(f"/api/jobs/{job['id']}/cvs/u3").json()
    scores = [c["score"] for c in ranked["cvs"]]
    assert len(scores) == 2 and scores == sorted(scores, reverse=True)
    lowest = ranked["cvs"][-1]
    # "Why 40%?": the full evaluation for this job, made once and reused.
    p1 = client.post(f"/api/jobs/{job['id']}/cv-preview", json={"user_id": "u3", "cv_id": lowest["id"]}).json()
    p2 = client.post(f"/api/jobs/{job['id']}/cv-preview", json={"user_id": "u3", "cv_id": lowest["id"]}).json()
    assert p1["analysis_id"] == p2["analysis_id"]
    assert client.get(f"/api/analysis/{p1['analysis_id']}").json()["score"] == lowest["score"]
    # They may apply with the lowest one.
    r = client.post(f"/api/jobs/{job['id']}/apply-saved",
                    json={"user_id": "u3", "cv_id": lowest["id"], "email": "pearl@example.com"})
    assert r.json()["applied"] is True
    apps = client.get(f"/api/jobs/employer/emp_1/{job['id']}").json()["applications"]
    assert apps[0]["source"] == "manual" and apps[0]["saved_cv_id"] == lowest["id"]
    # Someone else can't use this person's CV.
    other = client.post(f"/api/jobs/{job['id']}/apply-saved",
                        json={"user_id": "intruder", "cv_id": lowest["id"], "email": "x@example.com"})
    assert other.status_code == 404


def test_auto_apply_sends_new_jobs_in_the_right_place_with_reasons(tmp_path):
    _fresh(tmp_path)
    _check("u4", STRONG)
    st = _turn_on("u4")
    assert st["ready"] is True
    in_gauteng = _job()
    in_cape = _job(location="Cape Town, Western Cape")
    no_place = _job(location="")
    remote = _job(location="", work_setting="remote")
    company_site = _job(apply_url="kopano.co.za/careers")
    mine = client.get("/api/jobs/seeker/u4/applications").json()
    applied = {a["job_id"]: a for a in mine["applications"]} if isinstance(mine, dict) and "applications" in mine else {a["job_id"]: a for a in mine}
    assert in_gauteng["id"] in applied
    assert in_cape["id"] not in applied           # province not chosen
    assert no_place["id"] not in applied          # location first: unknown place skipped
    assert remote["id"] not in applied            # they said remote doesn't suit them
    assert company_site["id"] not in applied      # applications happen on the company's site
    a = applied[in_gauteng["id"]]
    assert a["source"] == "auto"
    kinds = [r["kind"] for r in a["match_reasons"]]
    assert kinds[:3] == ["location", "industry", "skills"]
    assert "education" in kinds
    assert "Gauteng" in a["match_reasons"][0]["detail"]


def test_auto_apply_respects_the_bar_and_turning_on_checks_open_jobs(tmp_path):
    _fresh(tmp_path)
    picky = _job(auto_apply_bar=95)
    fine = _job(employer="emp_2")
    _check("u5", STRONG)
    _turn_on("u5", remote=True)  # turning on looks at jobs already open
    applied = {a["job_id"] for a in _my_apps("u5")}
    assert fine["id"] in applied and picky["id"] not in applied
    # The employer sees them ranked with everyone, labelled auto.
    apps = client.get(f"/api/jobs/employer/emp_2/{fine['id']}").json()["applications"]
    assert apps[0]["source"] == "auto"


def test_cap_sends_the_best_scores_first(tmp_path, monkeypatch):
    _fresh(tmp_path)
    monkeypatch.setattr(auto_apply, "AUTO_APPLY_CAP", 1)
    _check("weak", WEAK)
    _turn_on("weak")
    _check("strong", STRONG)
    _turn_on("strong")
    job = _job(auto_apply_bar=0)
    apps = client.get(f"/api/jobs/employer/emp_1/{job['id']}").json()["applications"]
    assert [a["applicant_user_id"] for a in apps] == ["strong"]


def test_deleting_the_only_cv_turns_auto_apply_off(tmp_path):
    _fresh(tmp_path)
    cv_id = _check("u6", STRONG)["saved_cv_id"]
    _turn_on("u6")
    st = client.delete(f"/api/jobs/cvs/u6/{cv_id}").json()
    assert st["cvs"] == [] and st["enabled"] is False and st["cv_id"] is None


def test_turning_on_needs_the_basics(tmp_path):
    _fresh(tmp_path)
    r = client.post("/api/jobs/auto-apply/u7", json={"enabled": True, "email": "p@example.com", "provinces": ["Gauteng"]})
    assert r.status_code == 400 and "Save a checked CV" in r.json()["detail"]
    _check("u7", STRONG)
    r = client.post("/api/jobs/auto-apply/u7", json={"enabled": True, "provinces": ["Gauteng"]})
    assert r.status_code == 400 and "email" in r.json()["detail"]


def _my_apps(user):
    data = client.get(f"/api/jobs/seeker/{user}/applications").json()
    return data["applications"] if isinstance(data, dict) else data
