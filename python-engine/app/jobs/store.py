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

JOB_JSON_FIELDS = ("skills", "certifications")
APP_JSON_FIELDS = ("breakdown",)

JOB_COLUMNS = [
    "id", "employer_user_id", "company", "title", "description", "location",
    "job_type", "career_slug", "family", "skills", "certifications",
    "auto_apply_bar", "salary", "closes_on", "status", "created_at",
]
APP_COLUMNS = [
    "id", "job_id", "analysis_id", "applicant_user_id", "first_name", "surname",
    "email", "phone", "score", "breakdown", "cv_text", "source", "status", "created_at",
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


# --- SQLite (local development) ---------------------------------------

_SCHEMA = """
CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY, employer_user_id TEXT NOT NULL, company TEXT NOT NULL,
    title TEXT NOT NULL, description TEXT NOT NULL, location TEXT NOT NULL,
    job_type TEXT NOT NULL, career_slug TEXT NOT NULL, family TEXT NOT NULL,
    skills TEXT NOT NULL, certifications TEXT NOT NULL, auto_apply_bar INTEGER NOT NULL,
    salary TEXT, closes_on TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS applications (
    id TEXT PRIMARY KEY, job_id TEXT NOT NULL, analysis_id TEXT NOT NULL,
    applicant_user_id TEXT, first_name TEXT NOT NULL, surname TEXT NOT NULL,
    email TEXT NOT NULL, phone TEXT, score INTEGER NOT NULL, breakdown TEXT NOT NULL,
    cv_text TEXT NOT NULL, source TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL,
    FOREIGN KEY (job_id) REFERENCES jobs(id)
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


_instance: Optional[JobsStore] = None


def get_jobs_store() -> JobsStore:
    global _instance
    if _instance is None:
        from app.db.local_store import storage_backend_name

        url = os.environ.get("SUPABASE_URL", "")
        key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE", "")
        if storage_backend_name() != "local" and url and key:
            _instance = SupabaseJobsStore(url, key)
        else:
            from app.db.local_store import DB_PATH

            _instance = LocalJobsStore(os.environ.get("LOCAL_DB_PATH", DB_PATH))
    return _instance
