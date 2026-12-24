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

# ---- Batch 3 (24 Dec 2026) ----
ADD.update({
    ("massage-therapists", "therapy_counseling"): "Massage is a hands-on therapy",
    ("web-and-digital-interface-designers", "design"): "Designing screens is the job",
    ("animal-breeders", "medicine"): "Animal health and breeding care",
    ("engine-and-other-machine-assemblers", "installation"): "Fitting parts into engines",
    ("roustabouts-oil-and-gas", "public_safety"): "Rig work is dangerous; safety is core",
    ("electromechanical-equipment-assemblers", "installation"): "Fitting and wiring parts",
})
FIX.update({
    "economists": (["economics_accounting", "computers_electronics"], "Economics plus modelling software; 'law' was wrong"),
    "financial-risk-specialists": (["economics_accounting", "financial_management"], "Measuring financial risk"),
    "mathematicians": (["computers_electronics", "programming"], "Maths is a general skill in Sirius; their specific tools are software and code"),
    "statisticians": (["computers_electronics", "programming"], "Statistics software and code (R, Python); 'English' was wrong"),
    "biostatisticians": (["programming", "computers_electronics", "biology"], "Statistics code on health and biology data"),
    "credit-analysts": (["economics_accounting", "financial_management"], "Judging whether people can repay; 'English' was wrong"),
    "manicurists-and-pedicurists": (["customer_service", "public_safety"], "Clients and hygiene"),
    "locker-room-coatroom-and-dressing-room-attendants": (["customer_service", "material_management"], "Looking after people's belongings"),
    "shampooers": (["customer_service", "public_safety"], "Clients and safe use of products; 'sales' was wrong"),
    "calibration-technologists-and-technicians": (["engineering_technology", "quality_control", "computers_electronics"], "Testing instruments against standards"),
    "helpers--production-workers": (["operation_and_control", "material_management", "public_safety"], "Feeding machines and moving stock safely; 'chemistry' was wrong"),
    "recycling-and-reclamation-workers": (["production_processing", "material_management", "public_safety"], "Sorting and handling waste safely; 'law' was wrong"),
    "teaching-assistants-postsecondary": (["education_training", "administration"], "Tutoring and marking"),
    "gambling-cage-workers": (["customer_service", "economics_accounting", "administration"], "Cashiers for a casino"),
    "residential-advisors": (["public_safety", "customer_service", "psychology"], "Looking after residents' safety and wellbeing"),
    "educational-guidance-and-career-counselors-and-advisors": (["education_training", "therapy_counseling", "psychology"], "Counselling learners"),
    "models": (["fine_arts", "sales_marketing"], "Showing clothes and products for brands"),
    # No ESCO match at all: Claude's list from what the job is
    "dining-room-and-cafeteria-attendants-and-bartender-helpers": (["food_production", "customer_service"], "Serving and clearing food and drinks"),
    "endoscopy-technicians": (["medicine", "public_safety", "equipment_maintenance"], "Preparing patients and cleaning scopes safely"),
    "first-line-supervisors-of-personal-service-workers": (["people_management", "customer_service", "business_management", "time_management"], "Running a team that serves clients; 8 was too many"),
    "layout-workers-metal-and-plastic": (["design", "mechanical", "quality_control"], "Marking out parts from drawings"),
    "tapers": (["building_construction", "quality_control"], "Taping and finishing drywall"),
})
SKIP.update({
    "dancers": "Only one specific area (performing arts) fits; the rest are general skills",
    "musicians-and-singers": "Only one specific area (performing arts) fits; the rest are general skills",
    "mathematical-science-teachers-postsecondary": "Only one specific area (teaching) fits; maths is a general skill",
})
ACCEPT_BROAD |= {
    "baggage-porters-and-bellhops", "furnace-kiln-oven-drier-and-kettle-operators-and-tenders",
    "lifeguards-ski-patrol-and-other-recreational-protective-service-workers",
    "shoe-machine-operators-and-tenders", "ushers-lobby-attendants-and-ticket-takers",
    "locker-room-coatroom-and-dressing-room-attendants", "models",
    "educational-guidance-and-career-counselors-and-advisors",
}
