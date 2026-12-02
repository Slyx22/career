"""
Storage for jobs and applications.

Kept apart from the analyses/certificates Repository so the existing
storage code doesn't change. Same backend choice as get_store():
Supabase when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set,
SQLite otherwise. Tables mirror supabase/migrations/0009_jobs.sql.
"""
from __future__ import annotations

import json
import os
import sqlite3
import threading
from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional
from urllib.parse import quote

import requests

JOB_JSON_FIELDS = ("skills", "certifications", "employment_types", "benefits", "sections")
APP_JSON_FIELDS = ("breakdown", "match_reasons")
PROFILE_JSON_FIELDS = ("auto_apply",)
CV_JSON_FIELDS = ("careers", "previews")

JOB_COLUMNS = [
    "id", "employer_user_id", "company", "title", "description", "location",
    "job_type", "career_slug", "family", "skills", "certifications",
    "auto_apply_bar", "salary", "closes_on", "status", "created_at", "website",
    # Indeed-style details: pay, contract, where the work happens, perks,
    # the description in sections, and an optional company-site apply link.
    "pay_min", "pay_max", "pay_period", "employment_types", "work_setting", "benefits",
    "sections", "apply_url",
]
APP_COLUMNS = [
    "id", "job_id", "analysis_id", "applicant_user_id", "first_name", "surname",
    "email", "phone", "score", "breakdown", "cv_text", "source", "status", "created_at",
    "viewed_at",
    # Which saved CV was sent, and (auto-apply) why this job was picked.
    "saved_cv_id", "match_reasons",
]
MSG_COLUMNS = [
    "id", "application_id", "employer_user_id", "applicant_user_id", "sender_role",
    "body", "company", "job_title", "applicant_name", "read_at", "created_at",
]
PROFILE_COLUMNS = [
    "user_id", "role", "last_analysis_id", "last_score", "last_career", "updated_at",
    # The employer's organisation, saved from their first job and reused on the next.
    "org_company", "org_website", "org_location",
    # Auto-apply: on/off, up to 3 industries, provinces, remote, contact, CV.
    "auto_apply",
]
# CVs people chose to save to their account when checking them: the text
# only (never the file), so they can apply with it and use auto-apply.
CV_COLUMNS = [
    "id", "user_id", "text_hash", "cv_text", "first_name", "surname", "filename",
    "careers", "previews", "created_at", "updated_at",
]
FAULT_COLUMNS = ["id", "user_id", "email", "page", "message", "user_agent", "emailed", "created_at"]
NOTE_COLUMNS = [
    "id", "user_id", "application_id", "kind", "source", "company", "job_title",
    "read_at", "created_at",
]


class JobsStore(ABC):
    @abstractmethod
    def save_job(self, job: Dict[str, Any]) -> None: ...

    @abstractmethod
    def get_job(self, job_id: str) -> Optional[Dict[str, Any]]: ...

    @abstractmethod
    def list_open_jobs(self) -> List[Dict[str, Any]]: ...

    @abstractmethod
    def list_jobs_for_employer(self, employer_user_id: str) -> List[Dict[str, Any]]: ...

    @abstractmethod
    def save_application(self, app: Dict[str, Any]) -> None: ...

    @abstractmethod
    def list_applications(self, job_id: str) -> List[Dict[str, Any]]: ...

    @abstractmethod
    def get_application(self, application_id: str) -> Optional[Dict[str, Any]]: ...

    @abstractmethod
    def set_application_status(self, application_id: str, status: str) -> None: ...

    @abstractmethod
    def set_job_status(self, job_id: str, status: str) -> None: ...

    @abstractmethod
    def certification_counts(self, family: str) -> Dict[str, Any]: ...

    @abstractmethod
    def mark_viewed(self, application_id: str, when: str) -> None: ...

    @abstractmethod
    def list_applications_for_user(self, user_id: str) -> List[Dict[str, Any]]: ...

    @abstractmethod
    def save_notification(self, note: Dict[str, Any]) -> None: ...

    @abstractmethod
    def list_notifications(self, user_id: str, limit: int = 50) -> List[Dict[str, Any]]: ...

    @abstractmethod
    def mark_notifications_read(self, user_id: str, when: str) -> None: ...

    @abstractmethod
    def get_profile(self, user_id: str) -> Optional[Dict[str, Any]]: ...

    @abstractmethod
    def upsert_profile(self, profile: Dict[str, Any]) -> None:
        """Insert or update; only the keys given are changed."""

    @abstractmethod
    def save_message(self, msg: Dict[str, Any]) -> None: ...

    @abstractmethod
    def list_messages(self, application_id: str) -> List[Dict[str, Any]]: ...

    @abstractmethod
    def mark_messages_read(self, application_id: str, sender_role: str, when: str) -> None:
        """Marks messages sent by `sender_role` as read (by the other side)."""

    @abstractmethod
    def messages_for_user(self, user_id: str) -> List[Dict[str, Any]]:
        """Every message in conversations this user is part of, newest first."""

    @abstractmethod
    def save_fault_report(self, report: Dict[str, Any]) -> None: ...

    @abstractmethod
    def save_cv(self, cv: Dict[str, Any]) -> None: ...

    @abstractmethod
    def update_cv(self, cv_id: str, values: Dict[str, Any]) -> None: ...

    @abstractmethod
    def list_cvs(self, user_id: str) -> List[Dict[str, Any]]:
        """The user's saved CVs, newest first."""

    @abstractmethod
    def delete_cv(self, cv_id: str) -> None: ...

    @abstractmethod
    def list_auto_apply_profiles(self) -> List[Dict[str, Any]]:
        """Profiles with auto-apply settings (filtered further by the caller)."""


# --- SQLite (local development) ---------------------------------------

_SCHEMA = """
CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY, employer_user_id TEXT NOT NULL, company TEXT NOT NULL,
    title TEXT NOT NULL, description TEXT NOT NULL, location TEXT NOT NULL,
    job_type TEXT NOT NULL, career_slug TEXT NOT NULL, family TEXT NOT NULL,
    skills TEXT NOT NULL, certifications TEXT NOT NULL, auto_apply_bar INTEGER NOT NULL,
    salary TEXT, closes_on TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL,
    website TEXT, pay_min INTEGER, pay_max INTEGER, pay_period TEXT, employment_types TEXT,
    work_setting TEXT, benefits TEXT, sections TEXT, apply_url TEXT
);
CREATE TABLE IF NOT EXISTS applications (
    id TEXT PRIMARY KEY, job_id TEXT NOT NULL, analysis_id TEXT NOT NULL,
    applicant_user_id TEXT, first_name TEXT NOT NULL, surname TEXT NOT NULL,
    email TEXT NOT NULL, phone TEXT, score INTEGER NOT NULL, breakdown TEXT NOT NULL,
    cv_text TEXT NOT NULL, source TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL,
    viewed_at TEXT, saved_cv_id TEXT, match_reasons TEXT,
    FOREIGN KEY (job_id) REFERENCES jobs(id)
);
CREATE TABLE IF NOT EXISTS saved_cvs (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, text_hash TEXT NOT NULL, cv_text TEXT NOT NULL,
    first_name TEXT, surname TEXT, filename TEXT, careers TEXT, previews TEXT,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS profiles (
    user_id TEXT PRIMARY KEY, role TEXT, last_analysis_id TEXT, last_score INTEGER,
    last_career TEXT, updated_at TEXT NOT NULL,
    org_company TEXT, org_website TEXT, org_location TEXT, auto_apply TEXT
);
CREATE TABLE IF NOT EXISTS fault_reports (
    id TEXT PRIMARY KEY, user_id TEXT, email TEXT, page TEXT, message TEXT NOT NULL,
    user_agent TEXT, emailed INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY, application_id TEXT NOT NULL, employer_user_id TEXT NOT NULL,
    applicant_user_id TEXT NOT NULL, sender_role TEXT NOT NULL, body TEXT NOT NULL,
    company TEXT NOT NULL, job_title TEXT NOT NULL, applicant_name TEXT NOT NULL,
    read_at TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, application_id TEXT NOT NULL,
    kind TEXT NOT NULL, source TEXT NOT NULL, company TEXT NOT NULL, job_title TEXT NOT NULL,
    read_at TEXT, created_at TEXT NOT NULL
);
"""


def _decode(row: Dict[str, Any], fields) -> Dict[str, Any]:
    for f in fields:
        if isinstance(row.get(f), str):
            row[f] = json.loads(row[f])
    return row


class LocalJobsStore(JobsStore):
    def __init__(self, db_path: str):
        self.db_path = db_path
        self._lock = threading.Lock()
        with self._connect() as conn:
            conn.executescript(_SCHEMA)
            # Older local databases: add columns that came later.
            for table, col, kind in (
                ("applications", "viewed_at", "TEXT"), ("jobs", "website", "TEXT"),
                ("profiles", "org_company", "TEXT"), ("profiles", "org_website", "TEXT"),
                ("profiles", "org_location", "TEXT"), ("jobs", "pay_min", "INTEGER"),
                ("jobs", "pay_max", "INTEGER"), ("jobs", "pay_period", "TEXT"),
                ("jobs", "employment_types", "TEXT"), ("jobs", "work_setting", "TEXT"),
                ("jobs", "benefits", "TEXT"), ("jobs", "sections", "TEXT"), ("jobs", "apply_url", "TEXT"),
                ("applications", "saved_cv_id", "TEXT"), ("applications", "match_reasons", "TEXT"),
                ("profiles", "auto_apply", "TEXT"),
            ):
                cols = [r[1] for r in conn.execute(f"PRAGMA table_info({table})").fetchall()]
                if col not in cols:
                    conn.execute(f"ALTER TABLE {table} ADD COLUMN {col} {kind}")

    def _connect(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _insert(self, table: str, cols: List[str], row: Dict[str, Any], json_fields) -> None:
        values = [json.dumps(row.get(c)) if c in json_fields else row.get(c) for c in cols]
        with self._lock, self._connect() as conn:
            conn.execute(f"INSERT INTO {table} ({','.join(cols)}) VALUES ({','.join('?' * len(cols))})", values)

    def _rows(self, sql: str, args=(), json_fields=()) -> List[Dict[str, Any]]:
        with self._connect() as conn:
            return [_decode(dict(r), json_fields) for r in conn.execute(sql, args).fetchall()]

    def save_job(self, job):
        self._insert("jobs", JOB_COLUMNS, job, JOB_JSON_FIELDS)

    def get_job(self, job_id):
        rows = self._rows("SELECT * FROM jobs WHERE id = ?", (job_id,), JOB_JSON_FIELDS)
        return rows[0] if rows else None

    def list_open_jobs(self):
        return self._rows("SELECT * FROM jobs WHERE status = 'open' ORDER BY created_at DESC", (), JOB_JSON_FIELDS)

    def list_jobs_for_employer(self, employer_user_id):
        return self._rows("SELECT * FROM jobs WHERE employer_user_id = ? ORDER BY created_at DESC", (employer_user_id,), JOB_JSON_FIELDS)

    def save_application(self, app):
        self._insert("applications", APP_COLUMNS, app, APP_JSON_FIELDS)

    def list_applications(self, job_id):
        return self._rows("SELECT * FROM applications WHERE job_id = ? ORDER BY score DESC, created_at", (job_id,), APP_JSON_FIELDS)

    def get_application(self, application_id):
        rows = self._rows("SELECT * FROM applications WHERE id = ?", (application_id,), APP_JSON_FIELDS)
        return rows[0] if rows else None

    def set_application_status(self, application_id, status):
        with self._lock, self._connect() as conn:
            conn.execute("UPDATE applications SET status = ? WHERE id = ?", (status, application_id))

    def set_job_status(self, job_id, status):
        with self._lock, self._connect() as conn:
            conn.execute("UPDATE jobs SET status = ? WHERE id = ?", (status, job_id))

    def certification_counts(self, family):
        rows = self._rows("SELECT employer_user_id, certifications FROM jobs WHERE family = ?", (family,), JOB_JSON_FIELDS)
        return _count_certs(rows)

    def mark_viewed(self, application_id, when):
        with self._lock, self._connect() as conn:
            conn.execute("UPDATE applications SET viewed_at = ? WHERE id = ? AND viewed_at IS NULL", (when, application_id))

    def list_applications_for_user(self, user_id):
        return self._rows(
            "SELECT a.id, a.job_id, a.analysis_id, a.score, a.source, a.status, a.created_at, a.viewed_at, "
            "a.match_reasons, j.title AS job_title, j.company, j.location, j.status AS job_status "
            "FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.applicant_user_id = ? ORDER BY a.created_at DESC",
            (user_id,), APP_JSON_FIELDS,
        )

    def save_notification(self, note):
        self._insert("notifications", NOTE_COLUMNS, note, ())

    def list_notifications(self, user_id, limit=50):
        return self._rows("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?", (user_id, limit))

    def mark_notifications_read(self, user_id, when):
        with self._lock, self._connect() as conn:
            conn.execute("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL", (when, user_id))

    def get_profile(self, user_id):
        rows = self._rows("SELECT * FROM profiles WHERE user_id = ?", (user_id,), PROFILE_JSON_FIELDS)
        return rows[0] if rows else None

    def upsert_profile(self, profile):
        cols = [c for c in PROFILE_COLUMNS if c in profile]
        sets = ",".join(f"{c}=excluded.{c}" for c in cols if c != "user_id")
        with self._lock, self._connect() as conn:
            conn.execute(
                f"INSERT INTO profiles ({','.join(cols)}) VALUES ({','.join('?' * len(cols))}) "
                f"ON CONFLICT(user_id) DO UPDATE SET {sets}",
                [json.dumps(profile[c]) if c in PROFILE_JSON_FIELDS else profile[c] for c in cols],
            )

    def save_message(self, msg):
        self._insert("messages", MSG_COLUMNS, msg, ())

    def list_messages(self, application_id):
        return self._rows("SELECT * FROM messages WHERE application_id = ? ORDER BY created_at", (application_id,))

    def mark_messages_read(self, application_id, sender_role, when):
        with self._lock, self._connect() as conn:
            conn.execute("UPDATE messages SET read_at = ? WHERE application_id = ? AND sender_role = ? AND read_at IS NULL",
                         (when, application_id, sender_role))

    def messages_for_user(self, user_id):
        return self._rows("SELECT * FROM messages WHERE employer_user_id = ? OR applicant_user_id = ? ORDER BY created_at DESC",
                          (user_id, user_id))

    def save_fault_report(self, report):
        self._insert("fault_reports", FAULT_COLUMNS, report, ())

    def save_cv(self, cv):
        self._insert("saved_cvs", CV_COLUMNS, cv, CV_JSON_FIELDS)

    def update_cv(self, cv_id, values):
        cols = [c for c in values if c in CV_COLUMNS and c != "id"]
        with self._lock, self._connect() as conn:
            conn.execute(
                f"UPDATE saved_cvs SET {','.join(f'{c} = ?' for c in cols)} WHERE id = ?",
                [json.dumps(values[c]) if c in CV_JSON_FIELDS else values[c] for c in cols] + [cv_id],
            )

    def list_cvs(self, user_id):
        return self._rows("SELECT * FROM saved_cvs WHERE user_id = ? ORDER BY updated_at DESC", (user_id,), CV_JSON_FIELDS)

    def delete_cv(self, cv_id):
        with self._lock, self._connect() as conn:
            conn.execute("UPDATE applications SET saved_cv_id = NULL WHERE saved_cv_id = ?", (cv_id,))
            conn.execute("DELETE FROM saved_cvs WHERE id = ?", (cv_id,))

    def list_auto_apply_profiles(self):
        return self._rows("SELECT * FROM profiles WHERE auto_apply IS NOT NULL", (), PROFILE_JSON_FIELDS)


def _count_certs(rows: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Share of employers (not jobs) in a family who trust each provider."""
    by_employer: Dict[str, set] = {}
    for r in rows:
        by_employer.setdefault(r["employer_user_id"], set()).update(r.get("certifications") or [])
    counts: Dict[str, int] = {}
    for certs in by_employer.values():
        for c in certs:
            counts[c] = counts.get(c, 0) + 1
    return {"employers": len(by_employer), "counts": counts}


# --- Supabase (production) --------------------------------------------

JOBS_TABLE = "engine_jobs"
APPS_TABLE = "engine_applications"
NOTES_TABLE = "engine_notifications"
MSGS_TABLE = "engine_messages"
PROFILES_TABLE = "engine_profiles"
FAULTS_TABLE = "engine_fault_reports"
CVS_TABLE = "engine_saved_cvs"


class StorageError(Exception):
    pass


class SupabaseJobsStore(JobsStore):
    def __init__(self, url: str, service_key: str, timeout: float = 15.0):
        self.base = url.rstrip("/") + "/rest/v1"
        self.timeout = timeout
        self.session = requests.Session()
        self.headers = {"apikey": service_key, "Content-Type": "application/json", "Accept": "application/json"}
        if service_key.startswith("eyJ"):
            self.headers["Authorization"] = f"Bearer {service_key}"

    @staticmethod
    def _eq(v: str) -> str:
        return "eq." + quote(str(v), safe="")

    def _insert(self, table, row):
        r = self.session.post(f"{self.base}/{table}", json=row, headers={**self.headers, "Prefer": "return=minimal"}, timeout=self.timeout)
        if r.status_code not in (200, 201, 204):
            raise StorageError(f"Saving to {table} failed ({r.status_code}): {r.text[:200]}")

    def _select(self, table, filters, order=""):
        url = f"{self.base}/{table}?select=*&{filters}" + (f"&order={order}" if order else "")
        r = self.session.get(url, headers=self.headers, timeout=self.timeout)
        if r.status_code != 200:
            raise StorageError(f"Reading {table} failed ({r.status_code}): {r.text[:200]}")
        return r.json()

    def _patch(self, table, filters, values):
        r = self.session.patch(f"{self.base}/{table}?{filters}", json=values, headers={**self.headers, "Prefer": "return=minimal"}, timeout=self.timeout)
        if r.status_code not in (200, 204):
            raise StorageError(f"Updating {table} failed ({r.status_code}): {r.text[:200]}")

    def save_job(self, job):
        self._insert(JOBS_TABLE, {c: job.get(c) for c in JOB_COLUMNS})

    def get_job(self, job_id):
        rows = self._select(JOBS_TABLE, f"id={self._eq(job_id)}")
        return rows[0] if rows else None

    def list_open_jobs(self):
        return self._select(JOBS_TABLE, "status=eq.open", "created_at.desc")

    def list_jobs_for_employer(self, employer_user_id):
        return self._select(JOBS_TABLE, f"employer_user_id={self._eq(employer_user_id)}", "created_at.desc")

    def save_application(self, app):
        self._insert(APPS_TABLE, {c: app.get(c) for c in APP_COLUMNS})

    def list_applications(self, job_id):
        return self._select(APPS_TABLE, f"job_id={self._eq(job_id)}", "score.desc,created_at.asc")

    def get_application(self, application_id):
        rows = self._select(APPS_TABLE, f"id={self._eq(application_id)}")
        return rows[0] if rows else None

    def set_application_status(self, application_id, status):
        self._patch(APPS_TABLE, f"id={self._eq(application_id)}", {"status": status})

    def set_job_status(self, job_id, status):
        self._patch(JOBS_TABLE, f"id={self._eq(job_id)}", {"status": status})

    def certification_counts(self, family):
        r = self.session.get(
            f"{self.base}/{JOBS_TABLE}?select=employer_user_id,certifications&family={self._eq(family)}",
            headers=self.headers, timeout=self.timeout,
        )
        if r.status_code != 200:
            raise StorageError(f"Reading {JOBS_TABLE} failed ({r.status_code})")
        return _count_certs(r.json())

    def mark_viewed(self, application_id, when):
        self._patch(APPS_TABLE, f"id={self._eq(application_id)}&viewed_at=is.null", {"viewed_at": when})

    def list_applications_for_user(self, user_id):
        url = (f"{self.base}/{APPS_TABLE}?select=id,job_id,analysis_id,score,source,status,created_at,viewed_at,match_reasons,"
               f"job:{JOBS_TABLE}(title,company,location,status)&applicant_user_id={self._eq(user_id)}&order=created_at.desc")
        r = self.session.get(url, headers=self.headers, timeout=self.timeout)
        if r.status_code != 200:
            raise StorageError(f"Reading {APPS_TABLE} failed ({r.status_code}): {r.text[:200]}")
        out = []
        for row in r.json():
            job = row.pop("job", None) or {}
            out.append(row | {"job_title": job.get("title", ""), "company": job.get("company", ""),
                              "location": job.get("location", ""), "job_status": job.get("status", "")})
        return out

    def save_notification(self, note):
        self._insert(NOTES_TABLE, {c: note.get(c) for c in NOTE_COLUMNS})

    def list_notifications(self, user_id, limit=50):
        return self._select(NOTES_TABLE, f"user_id={self._eq(user_id)}&limit={int(limit)}", "created_at.desc")

    def mark_notifications_read(self, user_id, when):
        self._patch(NOTES_TABLE, f"user_id={self._eq(user_id)}&read_at=is.null", {"read_at": when})

    def get_profile(self, user_id):
        rows = self._select(PROFILES_TABLE, f"user_id={self._eq(user_id)}")
        return rows[0] if rows else None

    def upsert_profile(self, profile):
        r = self.session.post(
            f"{self.base}/{PROFILES_TABLE}?on_conflict=user_id",
            json={c: profile[c] for c in PROFILE_COLUMNS if c in profile},
            headers={**self.headers, "Prefer": "resolution=merge-duplicates,return=minimal"},
            timeout=self.timeout,
        )
        if r.status_code not in (200, 201, 204):
            raise StorageError(f"Saving to {PROFILES_TABLE} failed ({r.status_code}): {r.text[:200]}")

    def save_message(self, msg):
        self._insert(MSGS_TABLE, {c: msg.get(c) for c in MSG_COLUMNS})

    def list_messages(self, application_id):
        return self._select(MSGS_TABLE, f"application_id={self._eq(application_id)}", "created_at.asc")

    def mark_messages_read(self, application_id, sender_role, when):
        self._patch(MSGS_TABLE, f"application_id={self._eq(application_id)}&sender_role={self._eq(sender_role)}&read_at=is.null",
                    {"read_at": when})

    def messages_for_user(self, user_id):
        u = quote(str(user_id), safe="")
        return self._select(MSGS_TABLE, f"or=(employer_user_id.eq.{u},applicant_user_id.eq.{u})&limit=1000", "created_at.desc")

    def save_fault_report(self, report):
        self._insert(FAULTS_TABLE, {c: report.get(c) for c in FAULT_COLUMNS})

    def save_cv(self, cv):
        self._insert(CVS_TABLE, {c: cv.get(c) for c in CV_COLUMNS})

    def update_cv(self, cv_id, values):
        self._patch(CVS_TABLE, f"id={self._eq(cv_id)}", {c: v for c, v in values.items() if c in CV_COLUMNS and c != "id"})

    def list_cvs(self, user_id):
        return self._select(CVS_TABLE, f"user_id={self._eq(user_id)}", "updated_at.desc")

    def delete_cv(self, cv_id):
        r = self.session.delete(f"{self.base}/{CVS_TABLE}?id={self._eq(cv_id)}", headers=self.headers, timeout=self.timeout)
        if r.status_code not in (200, 204):
            raise StorageError(f"Deleting from {CVS_TABLE} failed ({r.status_code}): {r.text[:200]}")

    def list_auto_apply_profiles(self):
        return self._select(PROFILES_TABLE, "auto_apply=not.is.null")


# --- Postgres (production, direct connection) ---------------------------
# Used when DATABASE_URL is set, the same way get_store() picks
# PostgresStore. Connects as the low-privilege engine_store role; see
# supabase/migrations/0013_engine_store_jobs_access.sql for its access.

def _pg_row(row: Dict[str, Any]) -> Dict[str, Any]:
    from datetime import date as _date, datetime as _dt

    out = {}
    for k, v in row.items():
        if isinstance(v, _dt):
            v = v.isoformat()
        elif isinstance(v, _date):
            v = v.isoformat()
        out[k] = v
    return out


class PostgresJobsStore(JobsStore):
    def __init__(self, dsn: str, connect_timeout: int = 15):
        self.dsn = dsn
        self.connect_timeout = connect_timeout

    def _connect(self):
        import psycopg
        from psycopg.rows import dict_row

        return psycopg.connect(self.dsn, connect_timeout=self.connect_timeout, row_factory=dict_row, prepare_threshold=None)

    def _rows(self, sql: str, args=()) -> List[Dict[str, Any]]:
        with self._connect() as conn:
            return [_pg_row(r) for r in conn.execute(sql, args).fetchall()]

    def _exec(self, sql: str, args=()) -> None:
        with self._connect() as conn:
            conn.execute(sql, args)

    def _insert(self, table: str, cols: List[str], row: Dict[str, Any], json_fields=()) -> None:
        values = [json.dumps(row.get(c)) if c in json_fields else row.get(c) for c in cols]
        marks = ",".join("%s::jsonb" if c in json_fields else "%s" for c in cols)
        self._exec(f"insert into {table} ({','.join(cols)}) values ({marks})", values)

    def save_job(self, job):
        self._insert(JOBS_TABLE, JOB_COLUMNS, job, JOB_JSON_FIELDS)

    def get_job(self, job_id):
        rows = self._rows(f"select * from {JOBS_TABLE} where id = %s", (job_id,))
        return rows[0] if rows else None

    def list_open_jobs(self):
        return self._rows(f"select * from {JOBS_TABLE} where status = 'open' order by created_at desc")

    def list_jobs_for_employer(self, employer_user_id):
        return self._rows(f"select * from {JOBS_TABLE} where employer_user_id = %s order by created_at desc", (employer_user_id,))

    def save_application(self, app):
        self._insert(APPS_TABLE, APP_COLUMNS, app, APP_JSON_FIELDS)

    def list_applications(self, job_id):
        return self._rows(f"select * from {APPS_TABLE} where job_id = %s order by score desc, created_at", (job_id,))

    def get_application(self, application_id):
        rows = self._rows(f"select * from {APPS_TABLE} where id = %s", (application_id,))
        return rows[0] if rows else None

    def set_application_status(self, application_id, status):
        self._exec(f"update {APPS_TABLE} set status = %s where id = %s", (status, application_id))

    def set_job_status(self, job_id, status):
        self._exec(f"update {JOBS_TABLE} set status = %s where id = %s", (status, job_id))

    def certification_counts(self, family):
        return _count_certs(self._rows(f"select employer_user_id, certifications from {JOBS_TABLE} where family = %s", (family,)))

    def mark_viewed(self, application_id, when):
        self._exec(f"update {APPS_TABLE} set viewed_at = %s where id = %s and viewed_at is null", (when, application_id))

    def list_applications_for_user(self, user_id):
        return self._rows(
            f"select a.id, a.job_id, a.analysis_id, a.score, a.source, a.status, a.created_at, a.viewed_at, "
            f"a.match_reasons, j.title as job_title, j.company, j.location, j.status as job_status "
            f"from {APPS_TABLE} a join {JOBS_TABLE} j on j.id = a.job_id "
            f"where a.applicant_user_id = %s order by a.created_at desc",
            (user_id,),
        )

    def save_notification(self, note):
        self._insert(NOTES_TABLE, NOTE_COLUMNS, note)

    def list_notifications(self, user_id, limit=50):
        return self._rows(f"select * from {NOTES_TABLE} where user_id = %s order by created_at desc limit %s", (user_id, int(limit)))

    def mark_notifications_read(self, user_id, when):
        self._exec(f"update {NOTES_TABLE} set read_at = %s where user_id = %s and read_at is null", (when, user_id))

    def get_profile(self, user_id):
        rows = self._rows(f"select * from {PROFILES_TABLE} where user_id = %s", (user_id,))
        return rows[0] if rows else None

    def upsert_profile(self, profile):
        cols = [c for c in PROFILE_COLUMNS if c in profile]
        sets = ",".join(f"{c}=excluded.{c}" for c in cols if c != "user_id")
        marks = ",".join("%s::jsonb" if c in PROFILE_JSON_FIELDS else "%s" for c in cols)
        self._exec(
            f"insert into {PROFILES_TABLE} ({','.join(cols)}) values ({marks}) "
            f"on conflict (user_id) do update set {sets}",
            [json.dumps(profile[c]) if c in PROFILE_JSON_FIELDS and profile[c] is not None else profile[c] for c in cols],
        )

    def save_message(self, msg):
        self._insert(MSGS_TABLE, MSG_COLUMNS, msg)

    def list_messages(self, application_id):
        return self._rows(f"select * from {MSGS_TABLE} where application_id = %s order by created_at", (application_id,))

    def mark_messages_read(self, application_id, sender_role, when):
        self._exec(
            f"update {MSGS_TABLE} set read_at = %s where application_id = %s and sender_role = %s and read_at is null",
            (when, application_id, sender_role),
        )

    def messages_for_user(self, user_id):
        return self._rows(
            f"select * from {MSGS_TABLE} where employer_user_id = %s or applicant_user_id = %s order by created_at desc limit 1000",
            (user_id, user_id),
        )

    def save_fault_report(self, report):
        self._insert(FAULTS_TABLE, FAULT_COLUMNS, report)

    def save_cv(self, cv):
        self._insert(CVS_TABLE, CV_COLUMNS, cv, CV_JSON_FIELDS)

    def update_cv(self, cv_id, values):
        cols = [c for c in values if c in CV_COLUMNS and c != "id"]
        sets = ",".join(f"{c} = %s::jsonb" if c in CV_JSON_FIELDS else f"{c} = %s" for c in cols)
        self._exec(f"update {CVS_TABLE} set {sets} where id = %s",
                   [json.dumps(values[c]) if c in CV_JSON_FIELDS else values[c] for c in cols] + [cv_id])

    def list_cvs(self, user_id):
        return self._rows(f"select * from {CVS_TABLE} where user_id = %s order by updated_at desc", (user_id,))

    def delete_cv(self, cv_id):
        self._exec(f"delete from {CVS_TABLE} where id = %s", (cv_id,))

    def list_auto_apply_profiles(self):
        return self._rows(f"select * from {PROFILES_TABLE} where auto_apply is not null")


_instance: Optional[JobsStore] = None


def get_jobs_store() -> JobsStore:
    global _instance
    if _instance is None:
        from app.db.local_store import storage_backend_name

        url = os.environ.get("SUPABASE_URL", "")
        key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE", "")
        backend = storage_backend_name()
        # Same choice as get_store(), so jobs live wherever analyses do.
        if backend == "postgres" and os.environ.get("DATABASE_URL"):
            _instance = PostgresJobsStore(os.environ["DATABASE_URL"])
        elif backend == "supabase" and url and key:
            _instance = SupabaseJobsStore(url, key)
        else:
            from app.db.local_store import DB_PATH

            _instance = LocalJobsStore(os.environ.get("LOCAL_DB_PATH", DB_PATH))
    return _instance
