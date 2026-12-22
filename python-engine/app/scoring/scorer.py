"""
Explainable career-readiness scoring engine.

This is the SOLE authority for the numeric readiness score. No LLM is
involved in deciding the number - an LLM (if configured later) may only
be used to phrase recommendations more naturally, never to change scores.

Conceptual model per skill (see build spec section 16):

    skill_contribution = coverage x (0.8 + 0.2 x quality)
    skill_weight       = importance x specificity scaling

Where:
    coverage    = 1 if the skill is present at all in the CV, else 0
    quality     = evidence/depth/recency mix from the NLP layer (0-1)
    importance  = market_importance from the career model (0-1)
    specificity = how specific the skill is to this career compared with
                  all other careers (app/scoring/specificity.py)

The per-skill contributions are combined into an overall 0-100 score,
weighted by each skill's market_frequency (how often it matters for this
career) so rare/niche skills don't dominate the score as much as core
skills.

EDUCATION BOOST (added): Relevant degrees/diplomas provide a modest boost
to the overall score (5-15 points) to reward formal education attainment.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List, Optional

from app.nlp.skill_extractor import SkillEvidence
from app.nlp.taxonomy import SKILL_BY_SLUG
from app.scoring.career_model import CareerModel
from app.nlp.education_detector import detect_education_level, calculate_education_boost, EducationInfo
from app.scoring.career_model import CareerSkillWeight
from app.scoring.specificity import override_for, reviewed_essentials_for, specificity
from app.scoring.sa_requirements import missing_legal_registrations

# O*NET rates broad abilities such as active listening or speaking as
# important for almost every occupation, but CVs rarely name them and
# recruiters screen mainly on job-specific knowledge and tools. These
# categories are never labelled "essential", and their weight is scaled by
# how specific they are to the career (see app/scoring/specificity.py).
GENERAL_SKILL_CATEGORIES = {"Core skills", "People skills"}

# Labels. "Essential" needs both: the job rates it highly AND it is
# fairly specific to this job (not something every job lists).
ESSENTIAL_MIN_IMPORTANCE = 0.55
ESSENTIAL_MIN_SPECIFICITY = 0.6
IMPORTANT_MIN_IMPORTANCE = 0.5
IMPORTANT_MIN_SPECIFICITY = 0.45

# A skill's weight in the score: generic skills still count, but less.
SPECIFICITY_FLOOR = 0.3  # weight multiplier for a completely generic skill

# Having a skill is what counts. Found on the CV = at least this much of the
# skill's credit (and a full bar in the UI); clear evidence (results,
# depth, recent use) earns the rest.
PRESENT_CREDIT = 0.8
# A skill that appears ONLY in the Skills list, with nothing in the work
# history, studies or projects to back it up, earns less. Stops a CV from
# scoring high by pasting in a block of the career's keywords. Still shows
# as found (full bar); tools are exempt, since tools are normally just listed.
LISTED_ONLY_CREDIT = 0.25
# A skill whose only proof is words that most CVs contain anyway
# ("management", "design", "planning"...) earns at most this much.
COMMON_ONLY_CREDIT = 0.4

# South African legal registrations (SANC, PSIRA, trade test, PrDP, SACE...).
# Without one on the CV the score stops just below the "ready" line, because
# an employer legally can't hire the person for that job without it.
# Professional bodies such as SAICA don't cap the score (junior and trainee
# roles don't need them); they show as a badge instead.
REGISTRATION_CAP = 69

# How much each label counts. A recruiter screens on the essentials first;
# "useful" skills are a bonus, not something to be marked down for.
LEVEL_WEIGHT = {"essential": 1.0, "important": 0.6, "useful": 0.25}

# General skills (communication, teamwork, problem solving, listening...)
# count as one group, like tools: showing any GENERAL_EXPECTED of them is
# full credit. O*NET lists up to 17 for a career and no real CV names them
# all, so scoring each separately punished strong CVs for missing words
# like "active learning".
GENERAL_EXPECTED = 5
GENERAL_GATE = 0.5

# O*NET lists Microsoft Office, Excel and SAP as tools for almost every
# job, electricians and truck drivers included. Those generic office tools
# count for little; job-specific tools (AutoCAD, Pastel, Python...) count fully.
GENERIC_OFFICE_TOOLS = {"microsoft_office", "microsoft_excel", "sap"}
GENERIC_OFFICE_TOOL_WEIGHT = 0.25

# Main-skills rule: the score can't go much above how much of the career's
# essential skills the CV shows with real evidence (in work history, studies
# or projects; a bare Skills-list entry counts for little). Showing about 60%
# of the essentials reaches 70; showing none caps the score at ESSENTIAL_GATE_BASE.
# Stops people being "ready" for jobs they've never done (18 Dec big test).
REVIEWED_ADDED_IMPORTANCE = 0.6   # areas added by the ESCO review (Phase 2)
REVIEWED_ADDED_FREQUENCY = 0.5
ESSENTIAL_GATE_BASE = 35
ESSENTIAL_GATE_SLOPE = 60

# O*NET lists many software tools per occupation; nobody uses all of them.
# The tools count as one group: having any TOOLS_EXPECTED of the listed
# tools earns full credit for the group.
TOOL_SOURCE = "onet_technology_skills"
TOOLS_EXPECTED = 3


@dataclass
class SkillScoreDetail:
    slug: str
    name: str
    category: str
    present: bool
    evidence_score: float
    depth_score: float
    recency_score: float
    market_frequency: float
    market_importance: float
    final_score: float  # 0-1, this skill's normalized contribution
    weight_source: str = "benchmark_estimate"
    onet_confirmed: bool = False
    effective_weight: float = 0.0  # weight in the overall score (after general/tool adjustments)
    importance_level: str = ""  # "essential" | "important" | "useful"
    is_tool: bool = False
    specificity: float = 0.0  # 0 = every job lists it, 1 = specific to this job


@dataclass
class ScoringResult:
    overall_score: int  # 0-100
    skill_details: List[SkillScoreDetail]
    strengths: List[str]
    gaps: List[str]
    education_info: Optional[EducationInfo] = None  # Detected education level
    education_boost: float = 0.0  # Points added for education (0-15)
    gap_details: List["SkillScoreDetail"] = None  # gaps, most valuable to close first
    tools_found: int = 0
    tools_listed: int = 0
    essential_coverage: float = 1.0  # 0-1: how much of the essential skills the CV shows
    missing_registrations: List[str] = field(default_factory=list)  # legal ones only
    capped_by_registration: bool = False  # score would have been 70+ without the cap


def score_career_readiness(
    evidence_by_slug: Dict[str, SkillEvidence], career_model: CareerModel, cv_text: Optional[str] = None
) -> ScoringResult:
    details: List[SkillScoreDetail] = []
    weighted_sum = 0.0
    weight_total = 0.0
    override = override_for(career_model.slug)
    forced_essential = set(override.get("essential", []))
    forced_useful = set(override.get("useful", []))
    dropped = set(override.get("drop", []))
    # Phase 2: essentials checked against ESCO. A reviewed career's essentials
    # are exactly this list; former essentials not on it become "important".
    # Areas ESCO added that the O*NET model lacks join at medium importance.
    reviewed = reviewed_essentials_for(career_model.slug)
    reviewed_set = set(reviewed or [])
    skills = list(career_model.skills)
    if reviewed:
        have = {w.skill_slug for w in skills}
        skills += [CareerSkillWeight(skill_slug=a, market_frequency=REVIEWED_ADDED_FREQUENCY,
                                     market_importance=REVIEWED_ADDED_IMPORTANCE, source="esco_review")
                   for a in reviewed if a not in have]

    for weight in skills:
        skill = SKILL_BY_SLUG.get(weight.skill_slug)
        if skill is None or weight.skill_slug in dropped:
            continue
        ev = evidence_by_slug.get(weight.skill_slug)

        coverage = 1.0 if (ev and ev.present) else 0.0
        evidence_score = ev.evidence_score if ev else 0.0
        depth_score = ev.depth_score if ev else 0.0
        recency_score = ev.recency_score if ev else 0.0

        # Per-skill normalized contribution (0-1). Having the skill earns most
        # of the credit; how well the CV shows it earns the rest.
        quality = 0.45 * evidence_score + 0.35 * depth_score + 0.20 * recency_score
        is_tool = weight.source == TOOL_SOURCE
        listed_only = bool(ev and ev.present and getattr(ev, "listed_only", False) and not is_tool)
        if listed_only:
            skill_final = coverage * LISTED_ONLY_CREDIT  # no evidence bonus for a bare list entry
        else:
            skill_final = coverage * (PRESENT_CREDIT + (1 - PRESENT_CREDIT) * quality)
        if ev and ev.present and not is_tool and getattr(ev, "common_only", False):
            skill_final = min(skill_final, COMMON_ONLY_CREDIT)

        # Skills the person doesn't have at all contribute 0, which is
        # correct - the market_importance still determines how much that
        # absence costs them via the weighting below.
        importance_weight = weight.market_importance
        frequency_weight = weight.market_frequency
        combined_weight = (0.6 * importance_weight) + (0.4 * frequency_weight)
        spec = specificity(weight.skill_slug, importance_weight)
        if not is_tool:
            combined_weight *= SPECIFICITY_FLOOR + (1 - SPECIFICITY_FLOOR) * spec
        elif weight.skill_slug in GENERIC_OFFICE_TOOLS:
            combined_weight *= GENERIC_OFFICE_TOOL_WEIGHT

        # Irrelevant skills (low market importance) contribute 0 — prevents
        # unrelated skills (e.g., Python in non-ML career) from inflating score.
        if importance_weight < 0.05:
            skill_final = 0.0

        general = skill.category in GENERAL_SKILL_CATEGORIES
        if weight.skill_slug in forced_useful:
            level = "useful"
        elif weight.skill_slug in forced_essential or (
            not general and importance_weight >= ESSENTIAL_MIN_IMPORTANCE and spec >= ESSENTIAL_MIN_SPECIFICITY
        ):
            level = "essential"
        elif (importance_weight >= IMPORTANT_MIN_IMPORTANCE and spec >= IMPORTANT_MIN_SPECIFICITY) or (
            general and importance_weight >= ESSENTIAL_MIN_IMPORTANCE and spec >= ESSENTIAL_MIN_SPECIFICITY
        ):
            level = "important"
        else:
            level = "useful"
        if reviewed is not None and not is_tool and weight.skill_slug not in forced_useful | forced_essential:
            if weight.skill_slug in reviewed_set:
                level = "essential"
            elif level == "essential":
                level = "important"

        details.append(
            SkillScoreDetail(
                slug=skill.slug,
                name=skill.canonical,
                category=skill.category,
                present=bool(coverage),
                evidence_score=round(evidence_score, 3),
                depth_score=round(depth_score, 3),
                recency_score=round(recency_score, 3),
                market_frequency=weight.market_frequency,
                market_importance=weight.market_importance,
                final_score=round(skill_final, 3),
                weight_source=weight.source,
                onet_confirmed=weight.onet_confirmed,
                effective_weight=combined_weight,
                importance_level="useful" if is_tool else level,
                is_tool=is_tool,
                specificity=spec,
            )
        )

    # Job-specific skills and knowledge: each counts with its own weight,
    # scaled by its label (essential counts most).
    for d in details:
        if not d.is_tool:
            d.effective_weight *= LEVEL_WEIGHT[d.importance_level]

    specific_sum = specific_total = 0.0
    for d in details:
        if not d.is_tool and d.category not in GENERAL_SKILL_CATEGORIES:
            specific_sum += d.final_score * d.effective_weight
            specific_total += d.effective_weight
    weighted_sum += specific_sum
    weight_total += specific_total
    specific_fraction = specific_sum / specific_total if specific_total else 1.0

    # General skills: one group; the best GENERAL_EXPECTED count. They only
    # count in proportion to the job-specific skills shown (full credit from
    # GENERAL_GATE onwards): good customer service at a petrol station
    # doesn't make someone a chef.
    general_skills = [d for d in details if not d.is_tool and d.category in GENERAL_SKILL_CATEGORIES]
    if general_skills:
        slots = min(GENERAL_EXPECTED, len(general_skills))
        top_w = sorted((d.effective_weight for d in general_skills), reverse=True)[:slots]
        slot_w = sum(top_w) / slots
        best = sorted((d.final_score for d in general_skills), reverse=True)[:slots]
        gate = min(1.0, specific_fraction / GENERAL_GATE)
        weighted_sum += sum(best) * slot_w * gate
        weight_total += slots * slot_w
        for d in general_skills:
            d.effective_weight = slot_w * slots / len(general_skills)

    # Tools: one group. The best TOOLS_EXPECTED tool scores count, at the
    # average tool weight, so knowing any 3 of the listed tools is full credit.
    tools = [d for d in details if d.is_tool]
    tools_found = sum(1 for d in tools if d.present)
    if tools:
        slots = min(TOOLS_EXPECTED, len(tools))
        avg_w = sum(d.effective_weight for d in tools) / len(tools)
        best = sorted((d.final_score for d in tools), reverse=True)[:slots]
        # Same rule as general skills: tools count once the job itself shows.
        weighted_sum += sum(best) * avg_w * min(1.0, specific_fraction / GENERAL_GATE)
        weight_total += slots * avg_w
        for d in tools:
            d.effective_weight = avg_w * slots / len(tools)

    overall_fraction = (weighted_sum / weight_total) if weight_total else 0.0
    base_score = max(0.0, min(1.0, overall_fraction)) * 100

    # Detect education level and calculate boost
    education_info = None
    education_boost = 0.0
    if cv_text:
        education_info = detect_education_level(cv_text)
        education_boost = calculate_education_boost(education_info)

    # Apply education boost (capped at 100)
    overall_score = round(min(100, base_score + education_boost))

    # Main-skills rule (see ESSENTIAL_GATE_BASE).
    core = [d for d in details if not d.is_tool and d.category not in GENERAL_SKILL_CATEGORIES
            and d.importance_level in ("essential", "important")]
    core_w = sum(d.effective_weight for d in core)
    essential_coverage = (sum(d.final_score * d.effective_weight for d in core) / core_w) if core_w else 1.0
    overall_score = min(overall_score, round(ESSENTIAL_GATE_BASE + ESSENTIAL_GATE_SLOPE * essential_coverage))

    soc_code = career_model.onet.soc_code if getattr(career_model, "onet", None) else None
    missing_registrations = missing_legal_registrations(soc_code, cv_text or "")
    capped_by_registration = bool(missing_registrations) and overall_score > REGISTRATION_CAP
    if missing_registrations:
        overall_score = min(overall_score, REGISTRATION_CAP)

    # Strengths: present skills, essential and job-specific ones first.
    rank = {"essential": 2, "important": 1}
    present_sorted = sorted(
        [d for d in details if d.present],
        key=lambda d: (rank.get(d.importance_level, 0), d.specificity, d.market_importance),
        reverse=True,
    )
    strengths = [d.name for d in present_sorted[:6]]

    # Gaps: missing or weak skills, ranked by how many points closing them
    # would add (their weight in the score x how much is missing). Missing
    # tools only count as gaps while fewer than TOOLS_EXPECTED tools were
    # found, and then only the most in-demand ones.
    def points(d):
        return d.effective_weight * (1.0 - d.final_score)

    gap_candidates = [d for d in details if not d.is_tool and not d.present]
    if tools and tools_found < min(TOOLS_EXPECTED, len(tools)):
        missing_tools = sorted((d for d in tools if not d.present), key=lambda d: d.market_importance, reverse=True)
        needed = min(TOOLS_EXPECTED, len(tools)) - tools_found
        for d in missing_tools[:needed]:
            d.effective_weight = avg_w  # each missing tool would fill one full slot
            gap_candidates.append(d)
    gap_candidates.sort(key=points, reverse=True)
    gaps = [d.name for d in gap_candidates[:6]]

    return ScoringResult(
        overall_score=overall_score,
        essential_coverage=round(essential_coverage, 3),
        missing_registrations=missing_registrations,
        capped_by_registration=capped_by_registration,
        skill_details=details,
        strengths=strengths,
        gaps=gaps,
        education_info=education_info,
        education_boost=round(education_boost, 1),
        gap_details=gap_candidates,
        tools_found=tools_found,
        tools_listed=len(tools),
    )
