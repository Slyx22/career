"""
Claude's calls on "ESCO only" areas (ESCO says essential, O*NET rates it
lower), batch 1, 20 Dec 2026. ADD = becomes essential. Anything not listed
stays "important" (still counts, just not essential). Reason in plain words.
"""
ADD = {
    ("accountants-and-auditors", "financial_management"): "Accountants manage budgets and cash flow",
    ("loan-officers", "financial_management"): "Assessing loans is financial management",
    ("insurance-claims-and-policy-processing-clerks", "financial_management"): "Claims are money decisions",
    ("payroll-and-timekeeping-clerks", "financial_management"): "Paying salaries correctly is the job",
    ("electricians", "engineering_technology"): "Knowing how electricity works is core for electricians",
    ("electricians", "public_safety"): "Electrical safety (SANS 10142) is part of every job",
    ("heating-air-conditioning-and-refrigeration-mechanics-and-installers", "engineering_technology"): "HVAC systems knowledge is core",
    ("boilermakers", "engineering_technology"): "Pressure vessels need engineering knowledge",
    ("plumbers-pipefitters-and-steamfitters", "installation"): "Installing pipes is the job",
    ("industrial-machinery-mechanics", "installation"): "Fitters install machinery",
    ("bartenders", "food_production"): "Preparing drinks is the job",
    ("industrial-truck-and-tractor-operators", "material_management"): "Forklift drivers move and store stock",
    ("packaging-and-filling-machine-operators-and-tenders", "material_management"): "Handling stock and packaging",
    ("chefs-and-head-cooks", "material_management"): "Head chefs order and control kitchen stock",
    ("pharmacy-technicians", "public_safety"): "Safe handling of medicines",
    ("welders-cutters-solderers-and-brazers", "operation_and_control"): "Operating welding equipment",
}
# Areas NOT added, with the reason, so the log explains every call.
WHY_NOT = {
    "law_government": "ESCO lists EU laws for this job; SA entry jobs don't screen on legal knowledge",
    "other_languages": "ESCO is European (many jobs need a second EU language); not an SA requirement",
    "public_safety": "Mostly 'follow health and safety rules', which every job has; kept as important",
    "material_management": "Handling stock is part of the job but not what defines it; kept as important",
    "administration": "Paperwork is part of the job but not what defines it; kept as important",
    "people_management": "Not a manager role; kept as important",
    "quality_control": "Kept as important",
    "production_processing": "Kept as important",
    "engineering_technology": "Kept as important",
    "operation_and_control": "Kept as important",
    "transportation": "Mechanics test-drive vehicles, but driving isn't the job; kept as important",
    "communications_media": "Kept as important",
    "time_management": "Kept as important",
    "economics_accounting": "Kept as important",
    "equipment_maintenance": "Kept as important",
    "installation": "Kept as important",
    "food_production": "Kept as important",
    "financial_management": "Kept as important",
}
