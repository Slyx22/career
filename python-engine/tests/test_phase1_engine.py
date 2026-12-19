"""
Phase 1 checks: do the engine's scores mean what we tell employers?

Runs on the practice CVs in tests/phase1_bench.py. Each test is one of the
Phase 1 checks in the project plan ("readiness-phases").
"""
import io

import fitz
import pytest
from docx import Document

from app.extractors.cv_extractor import extract_cv, extract_from_text
from app.nlp.skill_extractor import extract_skill_evidence
from app.scoring.career_model import get_career_model
from app.scoring.scorer import REGISTRATION_CAP, score_career_readiness
from tests.phase1_bench import (BENCH, MEDIUM, NAME_SWAPS, STRONG, STUFFING, WEAK, WITHOUT_PROFESSIONAL_BODY,
                                WITHOUT_REGISTRATION, apply_edits)

CAREERS = list(BENCH)


def score_cv(career, cv):
    return score_career_readiness(extract_skill_evidence(cv), get_career_model(career), cv.raw_text)


def score(career, text):
    return score_cv(career, extract_from_text(text))


SCORES = {c: {lvl: score(c, BENCH[c][lvl]).overall_score for lvl in (STRONG, MEDIUM, WEAK)} for c in CAREERS}


# 1. Ranks people correctly
@pytest.mark.parametrize("career", CAREERS)
def test_strong_beats_medium_beats_weak(career):
    s = SCORES[career]
    assert s[STRONG] > s[MEDIUM] > s[WEAK], s


# 2. Strong means strong, weak means weak
def test_strong_cvs_score_high():
    strong = {c: SCORES[c][STRONG] for c in CAREERS}
    assert all(v >= 60 for v in strong.values()), strong
    # 7 of 10: since the 19 Dec big-test fixes, the call centre (66), truck
    # driver (68) and teacher (61) practice CVs fall just short. Each is
    # missing something real (time management; road traffic law; computers
    # and learner wellbeing), which their next steps point out.
    assert sum(v >= 70 for v in strong.values()) >= 7, strong


@pytest.mark.parametrize("career", CAREERS)
def test_weak_cvs_score_low(career):
    assert SCORES[career][WEAK] < 30


# 3. Same CV, same score (Word, PDF and a different layout)
def _as_docx(text):
    doc = Document()
    for line in text.splitlines():
        doc.add_paragraph(line)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _as_pdf(text):
    pdf = fitz.open()
    page = pdf.new_page()
    page.insert_textbox(fitz.Rect(50, 50, 560, 800), text, fontsize=9)
    return pdf.tobytes()


def _relayout(text):
    # Same content, different look: bullets become "*", headings in title case.
    out = []
    for line in text.splitlines():
        if line.isupper():
            line = line.title()
        out.append(line.replace("- ", "* ", 1) if line.startswith("- ") else line)
    return "\n".join(out)


@pytest.mark.parametrize("career", CAREERS)
def test_same_cv_same_score_in_any_format(career):
    text = BENCH[career][STRONG]
    base = SCORES[career][STRONG]
    variants = {
        "docx": score_cv(career, extract_cv("cv.docx", _as_docx(text))).overall_score,
        "pdf": score_cv(career, extract_cv("cv.pdf", _as_pdf(text))).overall_score,
        "layout": score(career, _relayout(text)).overall_score,
    }
    assert all(abs(v - base) <= 3 for v in variants.values()), (base, variants)


# 4. Can't be gamed by pasting keywords
@pytest.mark.parametrize("career", list(STUFFING))
def test_keyword_stuffing_stays_low(career):
    stuffed = BENCH[career][WEAK].rstrip() + ", " + STUFFING[career] + "\n"
    assert score(career, stuffed).overall_score < 50


# 5. Fair to everyone: name, gender, home town don't change the score
@pytest.mark.parametrize("career", CAREERS)
def test_name_and_background_do_not_change_score(career):
    text = BENCH[career][STRONG]
    first_line = text.splitlines()[0]
    for name in NAME_SWAPS:
        assert score(career, text.replace(first_line, name, 1)).overall_score == SCORES[career][STRONG], name


# 6. Right career first: a strong CV's own career is in its top 3
def test_right_career_ranks_top_three():
    hits = 0
    for career in CAREERS:
        text = BENCH[career][STRONG]
        ranked = sorted(CAREERS, key=lambda c: score(c, text).overall_score, reverse=True)
        hits += career in ranked[:3]
    assert hits >= 9, hits


# 7. SA legal registrations: without one, the score can't reach "ready"
@pytest.mark.parametrize("career", list(WITHOUT_REGISTRATION))
def test_missing_legal_registration_caps_score(career):
    result = score(career, apply_edits(BENCH[career][STRONG], WITHOUT_REGISTRATION[career]))
    assert result.overall_score <= REGISTRATION_CAP
    assert result.missing_registrations


@pytest.mark.parametrize("career", list(WITHOUT_REGISTRATION))
def test_registered_strong_cv_is_not_capped(career):
    assert not score(career, BENCH[career][STRONG]).missing_registrations


@pytest.mark.parametrize("career", list(WITHOUT_PROFESSIONAL_BODY))
def test_professional_body_does_not_cap_score(career):
    result = score(career, apply_edits(BENCH[career][STRONG], WITHOUT_PROFESSIONAL_BODY[career]))
    assert result.overall_score > REGISTRATION_CAP
    assert not result.missing_registrations


# 8. Long CVs aren't favoured: padding a CV doesn't raise its score
FILLER = "\nHOBBIES AND INTERESTS\nI enjoy reading, soccer, music and time with my family.\nREFERENCES\nAvailable on request.\n"


@pytest.mark.parametrize("career", CAREERS)
def test_padding_does_not_raise_score(career):
    text = BENCH[career][STRONG]
    assert score(career, text + "\n" + text).overall_score <= SCORES[career][STRONG] + 2
    assert score(career, text + FILLER).overall_score <= SCORES[career][STRONG] + 2


def test_short_cv_gets_advice_on_what_to_add():
    from app.services.analysis_service import short_cv_step
    text = ("Jabu .N\nPSIRA Grade B security officer.\nEXPERIENCE\nSecurity Officer, G4S, 2019 - 2025\n"
            "- Access control, patrols, CCTV monitoring\nEDUCATION\nPSIRA Grade B, 2019. Matric, 2018\n")
    result = score("security-guards", text)
    step = short_cv_step(extract_from_text(text), result)
    assert step and "short" in step


# 9. CVs we can't read get a clear message, never a silent 0
def _scan_pdf(text):
    src = fitz.open("pdf", _as_pdf(text))
    pdf = fitz.open()
    page = pdf.new_page()
    page.insert_image(fitz.Rect(0, 0, 595, 842), pixmap=src[0].get_pixmap(dpi=80))
    page.insert_text((50, 830), "Curriculum Vitae - page 1", fontsize=8)
    return pdf.tobytes()


def _short_pdf_with_photo(text):
    pdf = fitz.open()
    page = pdf.new_page()
    photo = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 120, 150), 0)
    photo.clear_with(180)
    page.insert_image(fitz.Rect(450, 40, 550, 165), pixmap=photo)
    page.insert_textbox(fitz.Rect(50, 50, 440, 800), text, fontsize=9)
    return pdf.tobytes()


@pytest.mark.parametrize("name,filename,data", [
    ("scanned PDF with a typed footer", "cv.pdf", _scan_pdf(BENCH["registered-nurses"][STRONG])),
    ("garbled text", "cv.txt", ("Ɛ̷ʟ̷ɐ̷ʀ̷ ̷ɑ̷ " * 60).encode()),
    ("only the references page", "cv.txt", b"REFERENCES\nMrs T Mokoena, 011 000 0000\nMr J Smith, 082 000 0000\nHOBBIES\nReading"),
    ("empty template", "cv.txt", b"CURRICULUM VITAE\nPERSONAL DETAILS\nName:\nEDUCATION\nEXPERIENCE\nSKILLS\nREFERENCES"),
])
def test_unreadable_cv_gets_a_clear_message(name, filename, data):
    from app.extractors.cv_extractor import CVExtractionError
    with pytest.raises(CVExtractionError):
        extract_cv(filename, data)


def test_short_cv_with_profile_photo_is_still_scored():
    cv = extract_cv("cv.pdf", _short_pdf_with_photo(BENCH["registered-nurses"][MEDIUM]))
    assert score_cv("registered-nurses", cv).overall_score > 0


@pytest.mark.parametrize("career", CAREERS)
def test_every_practice_cv_is_readable(career):
    from app.extractors.cv_extractor import check_readable
    for level in (STRONG, MEDIUM, WEAK):
        check_readable(extract_from_text(BENCH[career][level]))


# 10. New results say which scoring method made them (older ones show a notice)
def test_new_results_record_the_scoring_method(tmp_path):
    from app.db.local_store import LocalStore
    from app.services.analysis_service import get_analysis_response, run_analysis
    from app.services.certificate_service import METHOD_VERSION
    store = LocalStore(db_path=str(tmp_path / "a.db"))
    result = run_analysis(store=store, filename="cv.docx", file_bytes=_as_docx(BENCH["electricians"][STRONG]),
                          first_name="Naledi", surname="S", career_slug="electricians")
    assert result.method_version == METHOD_VERSION
    assert get_analysis_response(store=store, analysis_id=result.analysis_id).method_version == METHOD_VERSION
