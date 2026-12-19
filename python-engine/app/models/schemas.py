from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, Field


class SkillBreakdownItem(BaseModel):
    slug: str
    name: str
    category: str
    present: bool
    score_percent: int  # 0-100, for the UI progress bar
    weight_source: str = "benchmark_estimate"  # "onet_bulk_database" | "onet_technology_skills" | "benchmark_estimate"
    onet_confirmed: bool = False
    importance_level: str = ""  # "essential" | "important" | "useful"
    is_tool: bool = False
    tip: Optional[str] = None  # how to show or build this skill, when it's missing or weak


class OnetSourceInfo(BaseModel):
    soc_code: Optional[str] = None
    occupation_title: Optional[str] = None
    source_url: Optional[str] = None
    last_synced: Optional[str] = None
    note: Optional[str] = None
    onet_confirmed_skill_count: int = 0
    total_skill_count: int = 0


class SaRequirement(BaseModel):
    key: str
    label: str
    detail: str
    found_in_cv: bool
    kind: str = "required"  # "required" by law/registration, or "usual" employer ask
    legal: bool = True  # required by law: without it the score stops at 69


class PrivacyWarning(BaseModel):
    key: str
    label: str


class CvBasic(BaseModel):
    key: str
    label: str
    ok: bool
    fix: str


class AnalysisResponse(BaseModel):
    analysis_id: str
    score: int
    career: str  # what the user chose: an SA (OFO) title, or the O*NET career name
    career_slug: str
    onet_career: Optional[str] = None  # the O*NET occupation whose skills were scored
    first_name: str
    surname: str
    strengths: List[str]
    gaps: List[str]
    skill_breakdown: List[SkillBreakdownItem]
    recommendations: List[str]
    benchmark_disclaimer: str
    onet_source: Optional[OnetSourceInfo] = None
    sa_requirements: List[SaRequirement] = []
    # Legal registrations missing from the CV. While any are missing the
    # score stops at 69, just below "ready".
    missing_registrations: List[str] = []
    # Scoring method that produced this result ("3.0" from 20 Dec 2026).
    # Older results have none; the results page then explains that scoring
    # has changed since.
    method_version: Optional[str] = None
    privacy_warnings: List[PrivacyWarning] = []
    privacy_advice: Optional[str] = None
    cv_basics: List[CvBasic] = []
    created_at: str
    # Set when a signed-in user chose to save this CV to their account.
    saved_cv_id: Optional[str] = None


class CertificateRequest(BaseModel):
    analysis_id: str = Field(..., min_length=1)
    first_name: str = Field(..., min_length=1)
    surname: str = Field(..., min_length=1)
    clerk_user_id: Optional[str] = Field(
        default=None,
        description=(
            "The signed-in user's Clerk user id, set by the Next.js server "
            "after verifying the session - never sent by the browser "
            "directly. Certificates are free but require an account; see "
            "REQUIRE_ACCOUNT_FOR_CERTIFICATE."
        ),
    )


class CertificateResponse(BaseModel):
    certificate_id: str
    first_name: str
    surname: str
    career: str
    score: int
    issued_at: str
    verify_path: str


class CertificateVerifyResponse(BaseModel):
    verified: bool
    certificate_id: Optional[str] = None
    first_name: Optional[str] = None
    surname: Optional[str] = None
    career: Optional[str] = None
    score: Optional[int] = None
    issued_at: Optional[str] = None
    valid_until: Optional[str] = None
    expired: Optional[bool] = None
    issuer: Optional[str] = None
    method_version: Optional[str] = None


class CertificateListResponse(BaseModel):
    certificates: List[CertificateResponse]


class ErrorResponse(BaseModel):
    error: str
    detail: Optional[str] = None
