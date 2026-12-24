"""Phase 2 check #5: South African jobs that legally need a registration."""
from app.scoring.sa_requirements import sa_requirements_for, missing_legal_registrations


def keys(soc):
    return {r["key"] for r in sa_requirements_for(soc, "")}


def test_new_legal_bodies_are_listed():
    assert "sacpvp" in keys("13-2023.00")      # property valuers
    assert "sacplan" in keys("19-3051.00")     # town planners
    assert "saclap" in keys("17-1012.00")      # landscape architects
    assert "ncr_debt" in keys("13-2071.00")    # debt counsellors
    assert "sadtc" in keys("51-9081.00")       # dental technicians
    assert "ahpcsa" in keys("29-1011.00")      # chiropractors
    assert "samsa" in keys("53-5021.00")       # ship captains and mates
    assert "blasting" in keys("47-5032.00")    # blasters
    assert "sanc" in keys("29-9099.01")        # midwives
    assert "hpcsa" in keys("31-9091.00")       # dental assistants
    assert "hpcsa" in keys("29-2011.00")       # medical lab technologists


def test_allied_health_not_hpcsa():
    for soc in ("29-1291.00", "29-1299.01"):   # acupuncturists, naturopaths
        assert keys(soc) == {"ahpcsa"}
    assert "hpcsa" in keys("29-1299.02")       # orthoptists stay HPCSA


def test_lecturers_do_not_need_sace():
    assert "sace" not in keys("25-1011.00")
    assert "sace" in keys("25-2021.00")


def test_professional_bodies_do_not_cap():
    for soc in ("37-2021.00", "11-9021.00", "13-1051.00", "31-1131.00", "21-1093.00", "49-3011.00"):
        assert keys(soc), soc
        assert missing_legal_registrations(soc, "") == [], soc


def test_mentioning_the_registration_lifts_the_cap():
    assert missing_legal_registrations("13-2071.00", "")
    assert missing_legal_registrations("13-2071.00", "Registered debt counsellor (NCRDC1234)") == []
    assert missing_legal_registrations("13-2023.00", "Candidate Valuer, SACPVP") == []
