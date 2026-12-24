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

# ---- Batch 2 (24 Dec 2026) ----
ADD.update({
    ("agricultural-inspectors", "food_production"): "They inspect farm produce and food",
    ("farmworkers-farm-ranch-and-aquacultural-animals", "medicine"): "Treating sick animals is daily work",
    ("couriers-and-messengers", "geography"): "Finding addresses and routes is the job",
    ("health-information-technologists-and-medical-registrars", "medicine"): "Medical terms and coding are the job",
    ("chemical-technicians", "quality_control"): "Lab testing is quality control",
    ("environmental-science-and-protection-technicians-including-health", "quality_control"): "Sampling and testing is the job",
    ("graders-and-sorters-agricultural-products", "food_production"): "They grade fruit, veg and grain",
    ("electrical-power-line-installers-and-repairers", "installation"): "Installing lines is the job",
    ("wind-turbine-service-technicians", "installation"): "They install turbine parts",
    ("teaching-assistants-preschool-elementary-middle-and-secondary-school-except-special-education", "people_management"): "Managing a class of children",
    ("nannies", "food_production"): "Preparing children's meals",
    ("aviation-inspectors", "law_government"): "Checking against aviation regulations is the job",
})

# Careers where the automatic proposal didn't fit the real job: Claude chose the list.
FIX = {
    "laundry-and-dry-cleaning-workers": (["operation_and_control", "quality_control"],
        "Running washing machines and checking items; 'sales' and 'stock' were wrong"),
    "postal-service-mail-carriers": (["transportation", "geography", "customer_service"],
        "Delivering on a route; 'law' was wrong"),
    "fallers": (["operation_and_control", "mechanical", "public_safety"],
        "Chainsaws and machines, dangerous work; 'food' was wrong"),
    "gambling-and-sports-book-writers-and-runners": (["economics_accounting", "customer_service"],
        "Taking bets and paying out"),
    "gambling-dealers": (["economics_accounting", "customer_service", "mathematics"],
        "Handling chips and payouts quickly"),
    "exercise-trainers-and-group-fitness-instructors": (["education_training", "medicine", "customer_service"],
        "Teaching exercise safely; 'psychology' and 'sales' were wrong"),
    "pressers-textile-garment-and-related-materials": (["operation_and_control", "production_processing"],
        "Running pressing machines"),
    "geological-technicians-except-hydrologic-technicians": (["geography", "chemistry", "computers_electronics"],
        "Rock and soil samples, lab tests, mapping software"),
    "forest-and-conservation-workers": (["biology", "food_production", "public_safety"],
        "Planting and caring for trees, fire safety; 'law' was wrong"),
    "meter-readers-utilities": (["administration", "customer_service"],
        "Recording readings accurately and dealing with residents"),
    "hazardous-materials-removal-workers": (["public_safety", "chemistry", "building_construction"],
        "Asbestos and chemical removal; 'customer service' was wrong"),
    "lighting-technicians": (["operation_and_control", "design", "public_safety"],
        "Rigging and running lights for shows"),
    "animal-trainers": (["biology", "psychology"],
        "Animal behaviour; 'medicine' was wrong"),
    "cleaners-of-vehicles-and-equipment": (["equipment_maintenance", "public_safety"],
        "Cleaning equipment and using chemicals safely"),
    "bill-and-account-collectors": (["customer_service", "economics_accounting", "administration"],
        "Phoning people about debts and keeping records"),
}
# Left as they were (logged as "check later"): no fitting non-general area.
SKIP = {
    "umpires-referees-and-other-sports-officials": "Their core skills (judgement, watching play) are general skills; no specific area fits",
}
# Only a broad ESCO match, but Claude checked the list by hand and it fits the job, and the
# career had 0 or 1 essentials (or too many) before, so leaving it would keep it broken.
ACCEPT_BROAD = {
    "door-to-door-sales-workers-news-and-street-vendors-and-related-workers",
    "farmworkers-farm-ranch-and-aquacultural-animals",
    "forging-machine-setters-operators-and-tenders-metal-and-plastic",
    "chemical-plant-and-system-operators",
    "couriers-and-messengers",
    "machinists",
    "music-directors-and-composers",
    "plasterers-and-stucco-masons",
    "interpreters-and-translators",
}
