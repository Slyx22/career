"""Phase 2: essential skills checked against ESCO (reports/phase2)."""
import json
import os

import pytest

from app.extractors.cv_extractor import extract_from_text
from app.nlp.skill_extractor import extract_skill_evidence
from app.scoring.career_model import get_career_model
from app.scoring.scorer import score_career_readiness

REVIEWED = json.load(open(os.path.join(os.path.dirname(__file__), "..", "app", "data", "reviewed_essentials.json")))["careers"]
EMPTY = extract_skill_evidence(extract_from_text("x"))


def essentials(career):
    r = score_career_readiness(EMPTY, get_career_model(career), "x")
    return [d.slug for d in r.skill_details if d.importance_level == "essential" and not d.is_tool]


@pytest.mark.parametrize("career", sorted(REVIEWED))
def test_reviewed_career_has_2_to_7_essentials(career):
    ess = essentials(career)
    assert 2 <= len(ess) <= 7, ess
    assert set(ess) >= set(REVIEWED[career]["essential"])  # every reviewed essential is in use


@pytest.mark.parametrize("career,must_have,must_not_have", [
    ("cashiers", {"economics_accounting"}, set()),
    ("bakers", {"food_production"}, set()),
    ("waiters-and-waitresses", {"customer_service", "food_production"}, set()),
    ("security-guards", {"public_safety"}, {"computers_electronics", "telecommunications"}),
    ("registered-nurses", {"medicine"}, {"psychology"}),
    ("electricians", {"troubleshooting", "installation"}, set()),
    ("chefs-and-head-cooks", {"food_production", "people_management"}, set()),
    # batch 2
    ("farmworkers-farm-ranch-and-aquacultural-animals", {"food_production", "biology"}, set()),
    ("couriers-and-messengers", {"transportation", "geography"}, set()),
    ("laundry-and-dry-cleaning-workers", {"operation_and_control"}, {"sales_marketing"}),
    ("postal-service-mail-carriers", {"transportation"}, {"law_government"}),
    ("fallers", {"public_safety"}, {"food_production"}),
    ("nannies", {"education_training", "public_safety"}, set()),
    ("bill-and-account-collectors", {"customer_service"}, set()),
    # batch 3
    ("economists", {"economics_accounting"}, {"law_government"}),
    ("recycling-and-reclamation-workers", {"production_processing"}, {"law_government"}),
    ("dining-room-and-cafeteria-attendants-and-bartender-helpers", {"food_production", "customer_service"}, set()),
    ("massage-therapists", {"therapy_counseling"}, set()),
    ("phlebotomists", {"medicine"}, set()),
])
def test_essentials_make_sense(career, must_have, must_not_have):
    ess = set(essentials(career))
    assert must_have <= ess, ess
    assert not (must_not_have & ess), ess
