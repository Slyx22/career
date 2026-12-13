"""'Essential' must mean specific to the job, not just rated highly by O*NET."""
import json

from app.extractors.cv_extractor import extract_from_text
from app.nlp.skill_extractor import extract_skill_evidence
from app.scoring import specificity as spec_mod
from app.scoring.career_model import get_career_model
from app.scoring.scorer import GENERAL_SKILL_CATEGORIES, score_career_readiness
from app.services.analysis_service import _build_breakdown

CLERK = "bookkeeping-accounting-and-auditing-clerks"
CLERK_CV = """Thandi .K
Accounts Clerk, Mabena Traders, Johannesburg 2021-2025
- Processed 300+ supplier invoices monthly and reconciled creditors accounts in Pastel and SAP
- Prepared month-end bank reconciliations with zero errors, posted journals in Excel
Skills: bookkeeping, accounting, Microsoft Excel, attention to detail
National Diploma in Financial Accounting, 2020"""


def _result(career, text):
    return score_career_readiness(extract_skill_evidence(extract_from_text(text)), get_career_model(career), text)


def _levels(career, text="nothing relevant"):
    return {d.slug: d.importance_level for d in _result(career, text).skill_details}


def test_generic_skills_are_less_specific_than_job_skills():
    assert spec_mod.specificity("active_listening", 0.56) < 0.3
    assert spec_mod.specificity("economics_accounting", 0.59) > spec_mod.specificity("active_listening", 0.56)


def test_general_skills_are_never_essential():
    for career in (CLERK, "registered-nurses", "customer-service-representatives", "software-developers"):
        for d in _result(career, "x").skill_details:
            if d.category in GENERAL_SKILL_CATEGORIES:
                assert d.importance_level != "essential", (career, d.slug)


def test_job_specific_skills_are_essential():
    assert _levels(CLERK)["economics_accounting"] == "essential"
    assert _levels("software-developers")["programming"] == "essential"
    assert _levels("electricians")["troubleshooting"] == "essential"
    assert _levels(CLERK)["customer_service"] != "essential"


def test_found_skill_gets_full_bar_and_most_credit():
    r = _result(CLERK, CLERK_CV)
    acc = next(d for d in r.skill_details if d.slug == "economics_accounting")
    assert acc.present and acc.final_score >= 0.8
    assert "Economics and accounting" not in r.gaps
    bars = {b.skill_slug if hasattr(b, "skill_slug") else b.slug: b.score_percent for b in _build_breakdown(r)}
    assert all(v in (0, 100) for v in bars.values())


def test_overrides_force_and_drop(tmp_path, monkeypatch):
    f = tmp_path / "sa_overrides.json"
    f.write_text(json.dumps({"careers": {CLERK: {"essential": ["mathematics"], "drop": ["active_listening"]}}}))
    monkeypatch.setattr(spec_mod, "OVERRIDES_PATH", f)
    spec_mod.clear_cache()
    try:
        lv = _levels(CLERK)
        assert lv["mathematics"] == "essential"
        assert "active_listening" not in lv
    finally:
        monkeypatch.undo()
        spec_mod.clear_cache()
