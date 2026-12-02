import io
import os
import tempfile

os.environ.setdefault("LOCAL_DB_PATH", os.path.join(tempfile.gettempdir(), "test_local_dev.db"))

from docx import Document
from fastapi.testclient import TestClient

from app.jobs import store as jobs_store_module
from app.jobs.store import LocalJobsStore
from app.main import app

client = TestClient(app)


def _fresh_store(tmp_path):
    jobs_store_module._instance = LocalJobsStore(str(tmp_path / "jobs.db"))


def _docx(text: str) -> bytes:
    doc = Document()
    for line in text.splitlines():
        doc.add_paragraph(line)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


STRONG = """
EXPERIENCE
Data analyst. Wrote SQL queries and Python scripts, built Excel models and
Tableau dashboards, ran statistics and machine learning on sales data.
SKILLS
Python, SQL, Excel, Tableau, statistics, machine learning, mathematics
"""
WEAK = "Waiter at a restaurant. Served customers and handled cash."


def _post_job(employer="emp_1", **extra):
    slug = client.get("/api/jobs/suggest", params={"title": "Data analyst"}).json()["suggestions"][0]["slug"]
    body = {
        "employer_user_id": employer,
        "company": "Kopano Logistics",
        "title": "Junior data analyst",
        "description": "Analyse delivery data.",
        "location": "Johannesburg",
        "job_type": "graduate",
        "career_slug": slug,
        "certifications": ["google", "not-a-provider"],
    } | extra
    r = client.post("/api/jobs", json=body)
    assert r.status_code == 200, r.text
    return r.json()


def _apply(job_id, text, source="manual", user=None, name="Pearl"):
    return client.post(
        f"/api/jobs/{job_id}/apply",
        data={"first_name": name, "surname": "M", "email": "t@example.com", "source": source, **({"applicant_user_id": user} if user else {})},
        files={"file": ("cv.docx", _docx(text), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
    )


def test_suggest_files_data_jobs_under_data_and_analytics():
    s = client.get("/api/jobs/suggest", params={"title": "Junior data analyst"}).json()["suggestions"]
    assert s and s[0]["family"] == "Data and analytics"


def test_create_job_uses_recommended_bar_and_hides_it_from_job_seekers(tmp_path):
    _fresh_store(tmp_path)
    job = _post_job()
    assert job["family"] == "Data and analytics"
    assert "auto_apply_bar" not in job
    full = jobs_store_module._instance.get_job(job["id"])
    assert full["auto_apply_bar"] == 50  # graduate starting point
    assert full["certifications"] == ["google"]  # unknown providers dropped
    listed = client.get("/api/jobs", params={"family": "Data and analytics"}).json()["jobs"]
    assert [j["id"] for j in listed] == [job["id"]]


def test_manual_applications_always_reach_employer_ranked(tmp_path):
    _fresh_store(tmp_path)
    job = _post_job()
    assert _apply(job["id"], WEAK, name="Sipho").json()["applied"] is True
    assert _apply(job["id"], STRONG, name="Lerato").json()["applied"] is True
    detail = client.get(f"/api/jobs/employer/emp_1/{job['id']}").json()
    apps = detail["applications"]
    assert [a["first_name"] for a in apps] == ["Lerato", "Sipho"]
    assert apps[0]["score"] >= apps[1]["score"]
    assert apps[0]["breakdown"] and apps[0]["cv_text"]


def test_auto_apply_below_bar_is_not_sent_but_gets_steps(tmp_path):
    _fresh_store(tmp_path)
    job = _post_job(auto_apply_bar=90)
    r = _apply(job["id"], WEAK, source="auto").json()
    assert r["applied"] is False and r["reason"] == "below_bar" and r["next_steps"]
    assert client.get(f"/api/jobs/employer/emp_1/{job['id']}").json()["applications"] == []


def test_other_employers_cannot_see_applicants(tmp_path):
    _fresh_store(tmp_path)
    job = _post_job()
    assert client.get(f"/api/jobs/employer/someone_else/{job['id']}").status_code == 404


def test_hired_closes_the_job(tmp_path):
    _fresh_store(tmp_path)
    job = _post_job()
    app_id = _apply(job["id"], STRONG).json()["application_id"]
    r = client.post(f"/api/jobs/applications/{app_id}/status", json={"employer_user_id": "emp_1", "status": "hired"})
    assert r.status_code == 200
    assert client.get("/api/jobs").json()["jobs"] == []


def test_same_user_cannot_apply_twice(tmp_path):
    _fresh_store(tmp_path)
    job = _post_job()
    assert _apply(job["id"], STRONG, user="u1").status_code == 200
    assert _apply(job["id"], STRONG, user="u1").status_code == 409


def test_certificate_share_hidden_until_enough_employers(tmp_path):
    _fresh_store(tmp_path)
    _post_job()
    r = client.get("/api/jobs/certifications", params={"family": "Data and analytics"}).json()
    assert [c["key"] for c in r["top"]] == ["google", "microsoft", "aws"]
    assert r["share_by_key"] == {}


def test_notifications_follow_the_application_and_split_by_source(tmp_path):
    _fresh_store(tmp_path)
    job = _post_job()
    manual = _apply(job["id"], STRONG, user="seeker").json()["application_id"]
    job2 = _post_job(title="Data analyst intern", job_type="internship", auto_apply_bar=0)
    assert _apply(job2["id"], STRONG, source="auto", user="seeker").json()["applied"] is True

    def notes():
        return client.get("/api/jobs/seeker/seeker/notifications").json()

    n = notes()
    assert [x["kind"] for x in n["notifications"]] == ["auto_applied", "applied"]
    assert n["unread"] == {"auto": 1, "manual": 1}

    # Opening the application once tells the applicant it was reviewed.
    for _ in range(2):
        assert client.post(f"/api/jobs/applications/{manual}/viewed", json={"employer_user_id": "emp_1"}).status_code == 200
    client.post(f"/api/jobs/applications/{manual}/status", json={"employer_user_id": "emp_1", "status": "shortlisted"})
    kinds = [x["kind"] for x in notes()["notifications"] if x["source"] == "manual"]
    assert kinds.count("viewed") == 1 and kinds[0] == "shortlisted"

    # Another employer can't trigger updates.
    assert client.post(f"/api/jobs/applications/{manual}/viewed", json={"employer_user_id": "x"}).status_code == 404

    client.post("/api/jobs/seeker/seeker/notifications/read")
    assert notes()["unread"] == {"auto": 0, "manual": 0}

    apps = client.get("/api/jobs/seeker/seeker/applications").json()["applications"]
    assert {a["source"] for a in apps} == {"manual", "auto"}
    assert all("cv_text" not in a for a in apps)


def test_messages_employer_starts_applicant_replies(tmp_path):
    _fresh_store(tmp_path)
    job = _post_job()
    app_id = _apply(job["id"], STRONG, user="seeker").json()["application_id"]
    anon_id = _apply(job["id"], WEAK, name="Sipho").json()["application_id"]
    send = lambda user, body, a=app_id: client.post(f"/api/jobs/messages/{a}", json={"user_id": user, "body": body})

    # The applicant can't message first; strangers can't at all.
    assert send("seeker", "Hi").status_code == 403
    assert send("stranger", "Hi").status_code == 404
    # Applicants who weren't signed in can't be messaged on Sirius.
    assert send("emp_1", "Hi", anon_id).status_code == 409

    assert send("emp_1", "Hi Pearl, can you interview on Friday?").status_code == 200
    inbox = client.get("/api/jobs/inbox/seeker").json()
    assert inbox["unread"] == 1 and inbox["conversations"][0]["title"] == "Kopano Logistics"

    t = client.get(f"/api/jobs/messages/{app_id}", params={"user_id": "seeker"}).json()
    assert t["can_send"] and t["messages"][0]["mine"] is False
    assert client.get("/api/jobs/inbox/seeker").json()["unread"] == 0  # opening the thread reads it

    assert send("seeker", "Yes, Friday works.").status_code == 200
    emp = client.get("/api/jobs/inbox/emp_1").json()
    assert emp["unread"] == 1 and emp["conversations"][0]["title"].startswith("Pearl")
    assert send("emp_1", "x" * 2001).status_code == 400


def test_profile_remembers_role_and_cv_check(tmp_path):
    _fresh_store(tmp_path)
    p = client.get("/api/jobs/profile/u9").json()
    assert p["role"] is None and p["cv_checked"] is False
    assert client.post("/api/jobs/profile/u9/role", json={"role": "boss"}).status_code == 400
    assert client.post("/api/jobs/profile/u9/role", json={"role": "seeker"}).json()["role"] == "seeker"

    assert client.post("/api/jobs/profile/u9/cv-check", json={"analysis_id": "nope"}).status_code == 404
    job = _post_job()
    analysis_id = _apply(job["id"], STRONG).json()["analysis_id"]
    p = client.post("/api/jobs/profile/u9/cv-check", json={"analysis_id": analysis_id}).json()
    assert p["cv_checked"] and p["role"] == "seeker" and p["last_score"] is not None
    # Changing role keeps the CV check.
    assert client.post("/api/jobs/profile/u9/role", json={"role": "employer"}).json()["cv_checked"] is True


def test_location_is_optional_and_province_search_finds_it(tmp_path):
    _fresh_store(tmp_path)
    skipped = _post_job(location="")
    assert skipped["location"] == ""
    _post_job(location="Sandton, Gauteng")
    _post_job(location="Western Cape")
    found = client.get("/api/jobs", params={"location": "Gauteng"}).json()["jobs"]
    assert [j["location"] for j in found] == ["Sandton, Gauteng"]


def test_first_job_saves_the_organisation_and_later_jobs_dont_change_it(tmp_path):
    _fresh_store(tmp_path)
    org = client.get("/api/jobs/profile/emp_9/organisation").json()
    assert org["saved"] is False
    _post_job(employer="emp_9", company="Kopano Logistics", website="kopano.co.za", location="Sandton, Gauteng")
    org = client.get("/api/jobs/profile/emp_9/organisation").json()
    assert org == {"company": "Kopano Logistics", "website": "https://kopano.co.za", "location": "Sandton, Gauteng", "saved": True}
    job = _post_job(employer="emp_9", company="Other Co", location="Durban, KwaZulu-Natal")
    assert job["company"] == "Other Co"
    assert client.get("/api/jobs/profile/emp_9/organisation").json()["company"] == "Kopano Logistics"
    # Employers can edit it themselves.
    r = client.post("/api/jobs/profile/emp_9/organisation", json={"company": "Kopano Group", "website": "", "location": "Gauteng"})
    assert r.json()["company"] == "Kopano Group" and r.json()["website"] == ""


def test_bad_website_is_refused_and_good_one_is_shown_to_job_seekers(tmp_path):
    _fresh_store(tmp_path)
    slug = client.get("/api/jobs/suggest", params={"title": "Data analyst"}).json()["suggestions"][0]["slug"]
    bad = client.post("/api/jobs", json={"employer_user_id": "e", "company": "C", "title": "T", "description": "D",
                                         "career_slug": slug, "website": "not a site"})
    assert bad.status_code == 400
    job = _post_job(website="https://kopano.co.za/careers")
    listed = client.get("/api/jobs").json()["jobs"]
    assert listed[0]["website"] == "https://kopano.co.za/careers" and job["website"]


def test_fault_reports_are_kept(tmp_path):
    _fresh_store(tmp_path)
    assert client.post("/api/jobs/faults", json={"message": "hi"}).status_code == 400
    r = client.post("/api/jobs/faults", json={"message": "The jobs page is blank on my phone.", "page": "/jobs"})
    assert r.status_code == 200 and r.json()["id"]


def test_indeed_style_details_are_kept_and_shown(tmp_path):
    _fresh_store(tmp_path)
    job = _post_job(
        description="",
        sections={"about": "We run social for US TV brands.", "duties": "- Build reports\n- Automate them",
                  "process": "Video, then a 60 minute interview."},
        pay_min="350000", pay_period="year", employment_types=["permanent", "full_time", "nope"],
        work_setting="remote", benefits=["33 days paid leave", "Medical aid", "Medical aid"], location="",
    )
    assert job["salary"] == "R350 000 a year"
    assert job["employment_types"] == ["Permanent", "Full-time"]
    assert job["work_setting_label"] == "Remote"
    assert job["benefits"] == ["33 days paid leave", "Medical aid"]
    assert [s["title"] for s in job["sections"]] == ["About us", "What you'll do", "How we hire"]
    assert "What you'll do\n- Build reports" in job["description"]
    # Remote jobs show up whichever province someone searches.
    assert client.get("/api/jobs", params={"location": "Limpopo"}).json()["jobs"][0]["id"] == job["id"]
    assert client.get("/api/jobs", params={"work_setting": "onsite"}).json()["jobs"] == []


def test_pay_range_and_bad_pay(tmp_path):
    _fresh_store(tmp_path)
    assert _post_job(pay_min=22000, pay_max=18000, pay_period="month")["salary"] == "R18 000 – R22 000 a month"
    slug = client.get("/api/jobs/suggest", params={"title": "Data analyst"}).json()["suggestions"][0]["slug"]
    r = client.post("/api/jobs", json={"employer_user_id": "e", "company": "C", "title": "T", "description": "D",
                                       "career_slug": slug, "pay_min": 5000})
    assert r.status_code == 400  # no period


def test_company_site_jobs_refuse_sirius_applications(tmp_path):
    _fresh_store(tmp_path)
    job = _post_job(apply_url="careers.kopano.co.za/jobs/42")
    assert job["apply_url"] == "https://careers.kopano.co.za/jobs/42"
    r = _apply(job["id"], STRONG)
    assert r.status_code == 409
