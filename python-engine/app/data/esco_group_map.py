"""
ESCO skill groups -> Sirius skill areas (the 67 O*NET areas Sirius scores).

ESCO (v1.2.1, European Commission) labels each skill of an occupation as
"essential" or "optional". Its 13,939 skills sit in ~400 groups (ISCED-F
study fields such as "0721 food processing", and skill families such as
"S6.9 handling animals"). Each group is mapped here, by hand, to the Sirius
area(s) it belongs to. A group mapped to () is too general to say anything
about a career ("generic programmes", "working with others").

Reviewed 20 Dec 2026 against every group's label (all groups used in
ESCO's essential skill relations). Change a line here, then rerun
scripts/compare_esco.py.

This service uses the ESCO classification of the European Commission.
The mapping below is Sirius's own adaptation, not part of ESCO.
"""

GROUP_TO_AREAS = {
    # ---- ISCED-F knowledge fields -------------------------------------
    "003": (), "0031": (), "009": (),
    "0111": ("education_training",), "0112": ("education_training",), "0113": ("education_training",),
    "0114": ("education_training",), "0188": ("education_training",),
    "0211": ("communications_media",), "0212": ("design",), "0213": ("fine_arts",), "0214": ("fine_arts",),
    "0215": ("fine_arts",), "0219": ("fine_arts",),
    "0221": ("philosophy_theology",), "0222": ("history",), "0223": ("philosophy_theology",),
    "023": ("other_languages",), "0231": ("other_languages",), "0232": ("english_language",), "L2": ("other_languages",),
    "0311": ("economics_accounting",), "0312": ("law_government",), "0313": ("psychology",),
    "0314": ("sociology",), "0319": ("sociology",),
    "0321": ("communications_media",), "0322": ("administration",), "038": (), "0388": (),
    "041": ("business_management",), "0410": ("business_management",),
    "0411": ("economics_accounting",), "0412": ("economics_accounting",),
    "0413": ("business_management",), "0414": ("sales_marketing",), "0415": ("administration",),
    "0416": ("sales_marketing",), "0417": (), "0419": ("business_management",),
    "042": ("law_government",), "0421": ("law_government",),
    "051": ("biology",), "0511": ("biology",), "0512": ("biology", "chemistry"),
    "0521": ("biology",), "0522": ("biology",),
    "0531": ("chemistry",), "0532": ("geography",), "0533": ("physics",),
    "054": ("mathematics",), "0541": ("mathematics",), "0542": ("mathematics",), "058": (), "0588": (),
    "0611": ("computers_electronics",), "0612": ("computers_electronics",), "0613": ("programming", "computers_electronics"),
    "0619": ("computers_electronics",), "068": ("computers_electronics",), "0688": ("computers_electronics",),
    "071": ("engineering_technology",), "0710": ("engineering_technology",),
    "0711": ("engineering_technology", "chemistry"), "0712": ("engineering_technology",),
    "0713": ("engineering_technology",), "0714": ("computers_electronics", "engineering_technology"),
    "0715": ("mechanical",), "0716": ("mechanical", "transportation"), "0719": ("engineering_technology",),
    "072": ("production_processing",), "0721": ("food_production", "production_processing"),
    "0722": ("production_processing",), "0723": ("production_processing",), "0724": ("production_processing",),
    "0729": ("production_processing",),
    "0731": ("building_construction", "design"), "0732": ("building_construction", "engineering_technology"),
    "0788": ("engineering_technology",), "079": ("engineering_technology",), "0799": ("engineering_technology",),
    "0811": ("food_production",), "0812": ("food_production",), "082": ("food_production",),
    "0821": ("food_production",), "0831": ("food_production",), "0841": ("medicine", "biology"),
    "0911": ("medicine",), "0912": ("medicine",), "0913": ("medicine",), "0914": ("medicine",),
    "0915": ("therapy_counseling", "medicine"), "0916": ("medicine", "chemistry"), "0917": ("therapy_counseling",),
    "0921": ("therapy_counseling",), "0922": ("education_training",), "0923": ("therapy_counseling", "psychology"),
    "0988": ("medicine",),
    "1011": (), "1012": ("customer_service",), "1013": ("customer_service", "food_production"),
    "1014": (), "1015": ("customer_service",),
    "1021": ("public_safety",), "1022": ("public_safety",), "1031": ("public_safety",), "1032": ("public_safety",),
    "104": ("transportation",), "1041": ("transportation",),

    # ---- S1 communication, collaboration and creativity --------------
    "S1.0.0": (), "S1.1.0": ("negotiation",), "S1.1.1": ("negotiation",), "S1.1.2": ("negotiation",),
    "S1.1.3": ("customer_service",),
    "S1.11.0": ("design",), "S1.11.1": ("systems_analysis", "technology_design"),
    "S1.11.2": ("technology_design", "engineering_technology"), "S1.11.3": ("food_production",),
    "S1.11.4": ("design", "building_construction"), "S1.11.5": ("design", "technology_design"),
    "S1.12.0": ("design",), "S1.12.1": ("design",), "S1.12.2": ("communications_media",),
    "S1.12.3": ("fine_arts",),
    "S1.13.0": ("writing",), "S1.13.1": ("fine_arts",), "S1.13.2": ("writing",), "S1.13.3": ("writing",),
    "S1.14.0": (), "S1.14.1": (), "S1.14.2": ("fine_arts",), "S1.14.3": (),
    "S1.15.0": ("other_languages",), "S1.15.1": ("other_languages",), "S1.15.2": ("other_languages",),
    "S1.2.0": ("coordination",), "S1.2.1": ("speaking",), "S1.2.3": ("coordination",),
    "S1.2.4": ("social_perceptiveness", "service_orientation"), "S1.2.5": ("coordination",),
    "S1.3.0": ("instructing",), "S1.3.1": ("instructing", "education_training"), "S1.3.2": ("instructing",),
    "S1.3.3": ("instructing",), "S1.3.4": ("instructing", "medicine"), "S1.3.5": ("instructing",),
    "S1.4.0": ("speaking",), "S1.4.1": ("speaking",), "S1.4.2": ("speaking",), "S1.4.3": ("law_government",),
    "S1.5.0": ("service_orientation",), "S1.5.1": ("law_government",), "S1.5.2": ("financial_management",),
    "S1.5.3": ("customer_service",), "S1.5.4": ("medicine",), "S1.5.5": ("biology",),
    "S1.5.6": ("technology_design",), "S1.5.7": ("business_management",), "S1.5.8": ("education_training",),
    "S1.5.9": ("public_safety",),
    "S1.6.0": ("sales_marketing",), "S1.6.1": ("sales_marketing",), "S1.6.2": ("sales_marketing",),
    "S1.6.3": ("material_management",),
    "S1.7.1": ("active_listening",), "S1.7.2": ("service_orientation",), "S1.7.3": ("active_listening",),
    "S1.8.0": (), "S1.8.1": ("coordination",), "S1.8.2": ("instructing",), "S1.8.3": ("people_management",),
    "S1.8.4": (), "S1.8.5": (), "S1.8.6": ("coordination",),
    "S1.9.0": ("complex_problem_solving",), "S1.9.1": ("complex_problem_solving",), "S1.9.2": ("operations_analysis",),

    # ---- S2 information skills ----------------------------------------
    "S2.0.0": (), "S2.1.0": ("critical_thinking",), "S2.1.1": ("critical_thinking",),
    "S2.1.2": ("medicine",), "S2.1.3": ("reading_comprehension",), "S2.1.4": ("public_safety", "law_government"),
    "S2.2.0": ("administration",), "S2.2.1": ("economics_accounting",), "S2.2.2": ("law_government", "administration"),
    "S2.2.3": ("administration",), "S2.2.4": ("medicine", "administration"), "S2.2.5": ("administration",),
    "S2.2.6": ("writing",), "S2.2.7": ("writing",),
    "S2.3.0": ("administration",), "S2.4.0": ("administration",), "S2.4.1": ("critical_thinking",),
    "S2.4.2": ("administration",),
    "S2.5.0": ("mathematics",), "S2.5.1": ("mathematics",), "S2.5.2": ("mathematics",),
    "S2.6.0": ("mathematics",), "S2.6.1": ("mathematics",), "S2.6.2": ("economics_accounting",),
    "S2.6.3": ("operations_analysis",),
    "S2.7": ("critical_thinking",), "S2.7.0": ("critical_thinking",), "S2.7.1": ("economics_accounting",),
    "S2.7.2": ("science",), "S2.7.3": ("economics_accounting",), "S2.7.4": ("operations_analysis", "business_management"),
    "S2.7.5": ("judgment_decision_making",), "S2.7.6": ("systems_evaluation",),
    "S2.8.0": ("quality_control",), "S2.8.1": ("quality_control", "troubleshooting"), "S2.8.10": ("quality_control",),
    "S2.8.11": ("quality_control", "mechanical"), "S2.8.2": ("operations_monitoring",),
    "S2.8.3": ("financial_management",), "S2.8.4": ("public_safety",), "S2.8.5": ("monitoring",),
    "S2.8.6": ("medicine",), "S2.8.8": ("chemistry", "quality_control"), "S2.8.9": ("quality_control", "food_production"),
    "S2.9.0": ("active_learning",),

    # ---- S3 assisting and caring ---------------------------------------
    "S3.0.0": ("service_orientation",), "S3.1.0": ("therapy_counseling",), "S3.1.1": ("therapy_counseling",),
    "S3.1.2": ("service_orientation",), "S3.1.3": ("service_orientation",),
    "S3.2.0": ("medicine",), "S3.2.1": ("medicine",), "S3.2.2": ("medicine",), "S3.2.3": ("therapy_counseling",),
    "S3.2.4": ("therapy_counseling", "psychology"), "S3.2.5": ("medicine",), "S3.2.6": ("medicine",),
    "S3.3.0": ("public_safety",), "S3.3.1": ("public_safety",), "S3.3.2": ("law_government",),
    "S3.3.3": (), "S3.3.4": ("public_safety",), "S3.3.5": ("public_safety",), "S3.3.6": ("law_government",),
    "S3.3.7": ("law_government",),
    "S3.4.0": ("customer_service",), "S3.4.1": ("customer_service",), "S3.4.2": ("customer_service",),
    "S3.4.4": ("service_orientation",),
    "S3.5.0": ("food_production",), "S3.5.1": ("food_production",), "S3.5.2": ("customer_service",),
    "S3.6.0": ("service_orientation",), "S3.6.1": ("service_orientation",), "S3.6.2": ("service_orientation",),
    "S3.6.3": ("education_training",), "S3.6.4": ("customer_service",),

    # ---- S4 management skills ------------------------------------------
    "S4.0.0": ("business_management",), "S4.1.0": ("business_management",), "S4.1.1": ("business_management",),
    "S4.1.2": ("business_management",), "S4.1.3": ("business_management",), "S4.1.4": ("law_government",),
    "S4.1.5": ("medicine",), "S4.1.6": ("education_training",), "S4.1.7": ("public_safety",),
    "S4.2.0": ("time_management",), "S4.2.1": ("business_management",), "S4.2.2": ("time_management",),
    "S4.2.3": ("business_management",), "S4.2.4": ("transportation",), "S4.2.5": ("production_processing",),
    "S4.3.0": ("material_management",), "S4.3.1": ("financial_management",), "S4.3.2": ("human_resources",),
    "S4.3.3": ("material_management",),
    "S4.4.0": ("administration",), "S4.4.2": ("economics_accounting",), "S4.4.3": ("administration",),
    "S4.5.0": ("people_management",), "S4.6.0": ("people_management",), "S4.7.0": ("human_resources",),
    "S4.8.1": ("people_management",), "S4.8.2": ("people_management",), "S4.8.3": ("monitoring",),  # assessing students, patients, staff: not managing people
    "S4.9.0": ("judgment_decision_making",),

    # ---- S5 working with computers -------------------------------------
    "S5.0.0": ("computers_electronics",), "S5.1.0": ("programming",), "S5.2.1": ("computers_electronics",),
    "S5.2.2": ("computers_electronics",), "S5.2.3": ("troubleshooting", "computers_electronics"),
    "S5.5.0": ("computers_electronics",), "S5.5.1": ("computers_electronics",), "S5.5.2": ("computers_electronics",),
    "S5.6.0": ("computers_electronics",), "S5.6.1": ("computers_electronics",), "S5.6.2": ("computers_electronics",),
    "S5.6.3": ("design", "computers_electronics"), "S5.6.4": ("computers_electronics", "communications_media"),
    "S5.7.0": ("operation_and_control",),

    # ---- S6 handling and moving ----------------------------------------
    "S6.0.0": ("material_management",), "S6.1.0": ("material_management",), "S6.1.1": ("material_management",),
    "S6.1.2": ("material_management",), "S6.1.3": ("material_management",),
    "S6.11.0": (), "S6.11.1": ("equipment_maintenance",), "S6.11.2": (), "S6.11.3": (), "S6.12.0": (),
    "S6.13.0": ("public_safety",), "S6.13.1": ("public_safety",), "S6.13.2": (),
    "S6.2.0": ("material_management",), "S6.2.1": ("material_management",), "S6.2.2": ("material_management",),
    "S6.2.3": ("material_management",), "S6.2.4": ("material_management",),
    "S6.3.0": ("production_processing",), "S6.3.1": ("chemistry", "production_processing"),
    "S6.3.3": ("production_processing",), "S6.3.6": ("science",),
    "S6.4.0": ("food_production",), "S6.4.1": ("food_production",), "S6.4.2": ("food_production",),
    "S6.5.0": ("production_processing",), "S6.5.1": ("production_processing",), "S6.5.2": ("medicine", "production_processing"),
    "S6.5.3": ("installation", "computers_electronics"), "S6.5.4": ("mechanical",), "S6.5.5": ("production_processing",),
    "S6.5.6": ("production_processing",), "S6.5.7": ("food_production",), "S6.5.8": ("production_processing",),
    "S6.6.1": ("production_processing",), "S6.6.2": ("production_processing",), "S6.6.3": ("design",),
    "S6.7.0": ("mechanical",), "S6.7.1": ("mechanical",), "S6.7.2": ("production_processing",),
    "S6.7.3": ("production_processing",), "S6.7.4": ("mechanical",), "S6.7.5": ("building_construction",),
    "S6.9.0": ("biology",), "S6.9.1": ("food_production", "biology"), "S6.9.2": ("food_production", "biology"),
    "S6.9.3": ("food_production",), "S6.9.4": ("food_production",), "S6.9.5": ("biology",), "S6.9.6": ("biology",),
    "S6.9.7": ("medicine", "biology"),

    # ---- S7 constructing -----------------------------------------------
    "S7.0.0": ("building_construction",), "S7.1.0": ("building_construction",), "S7.1.1": ("building_construction",),
    "S7.1.2": ("building_construction", "installation"), "S7.1.4": ("building_construction",),
    "S7.1.5": ("building_construction",), "S7.1.6": ("mechanical",), "S7.1.7": ("building_construction", "installation"),
    "S7.1.8": ("installation",), "S7.2.0": ("installation",), "S7.2.1": ("installation", "building_construction"),
    "S7.2.2": ("installation", "building_construction"), "S7.2.3": ("building_construction",),
    "S7.3.1": ("building_construction",), "S7.3.2": ("building_construction",), "S7.3.3": ("building_construction",),
    "S7.3.4": ("building_construction",),

    # ---- S8 working with machinery -------------------------------------
    "S8.0.0": ("operation_and_control",), "S8.1.1": ("operation_and_control",), "S8.1.2": ("operation_and_control", "food_production"),
    "S8.1.3": ("operation_and_control",), "S8.2.0": ("transportation", "operation_and_control"),
    "S8.2.1": ("transportation", "operation_and_control"), "S8.2.2": ("transportation",), "S8.2.3": ("transportation", "operation_and_control"),
    "S8.3.0": ("transportation", "operation_and_control"),
    "S8.4.0": ("operation_and_control",), "S8.4.1": ("operation_and_control",), "S8.4.2": ("operation_and_control", "production_processing"),
    "S8.4.3": ("operation_and_control",), "S8.4.4": ("operation_and_control", "engineering_technology"),
    "S8.4.5": ("operation_and_control", "chemistry"), "S8.4.6": ("operation_and_control", "production_processing"),
    "S8.4.7": ("operation_and_control", "production_processing"),
    "S8.5.0": ("operation_and_control", "production_processing"), "S8.5.1": ("operation_and_control",),
    "S8.5.2": ("operation_and_control",), "S8.5.3": ("operation_and_control", "production_processing"),
    "S8.5.4": ("operation_and_control", "food_production"), "S8.5.5": ("operation_and_control",),
    "S8.5.6": ("operation_and_control", "communications_media"), "S8.5.7": ("operation_and_control", "production_processing"),
    "S8.5.8": ("operation_and_control",),
    "S8.6.0": ("operation_and_control",), "S8.6.1": ("medicine", "operation_and_control"),
    "S8.6.2": ("communications_media", "operation_and_control"), "S8.6.3": ("science", "operation_and_control"),
    "S8.6.4": ("telecommunications",), "S8.6.5": ("operation_and_control",), "S8.6.6": ("quality_control", "mathematics"),
    "S8.7.0": ("repairing",), "S8.7.1": ("repairing", "installation"), "S8.7.3": ("equipment_maintenance",),
    "S8.8.0": ("repairing",), "S8.8.1": ("repairing", "installation"), "S8.8.2": ("equipment_maintenance",),
    "S8.9.0": ("transportation", "operation_and_control"),
}
