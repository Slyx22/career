"""
Phase 1 test bench: South African practice CVs for checking that the
engine's scores mean what we tell employers.

10 careers x (strong, medium, weak). Strong = clearly qualified and
registered where the law requires it. Medium = some relevant experience,
gaps. Weak = unrelated work history. Written the way real South African
CVs are written (headings, bullets, local employers and qualifications).

The checks themselves are in tests/test_phase1_engine.py.
"""

STRONG, MEDIUM, WEAK = "strong", "medium", "weak"

BENCH = {
    "accountants-and-auditors": {
        STRONG: """Pearl .M
SUMMARY
Chartered accountant, CA(SA), with 6 years of audit and financial reporting experience.
EXPERIENCE
Audit Manager, Mazars, Johannesburg, 2021 - 2025
- Led audits of 25 clients and signed off annual financial statements prepared under IFRS
- Reviewed tax computations and advised directors on cash flow, budgets and internal controls
- Managed a team of 6 trainee accountants
Trainee Accountant (articles), SNG Grant Thornton, 2018 - 2021
- Completed SAICA training contract: audits, reconciliations, general ledger and VAT returns
EDUCATION
BCom Accounting Sciences, University of Pretoria, 2017
CTA, University of Johannesburg, 2018. Passed SAICA ITC and APC board exams
SKILLS
IFRS, auditing, tax, Excel, CaseWare, Sage Pastel, financial reporting
""",
        MEDIUM: """Thabo .K
SUMMARY
Junior accountant looking to grow in financial reporting.
EXPERIENCE
Junior Accountant, Mabena Traders, Pretoria, 2023 - 2025
- Prepared month-end reconciliations and posted journals in Sage Pastel
- Helped prepare management accounts and VAT201 returns
EDUCATION
BCom Accounting, UNISA, 2022
SKILLS
Excel, Pastel, bookkeeping
""",
        WEAK: """Sipho .N
SUMMARY
Hard-working and friendly person.
EXPERIENCE
Waiter, Spur Steak Ranches, Soweto, 2022 - 2024
- Served customers, took orders and handled cash at the till
EDUCATION
Matric, 2021
SKILLS
Teamwork, communication
""",
    },
    "bookkeeping-accounting-and-auditing-clerks": {
        STRONG: """Thandi .K
SUMMARY
Accounts clerk with 5 years in creditors, debtors and month-end.
EXPERIENCE
Accounts Clerk, Mabena Traders, Johannesburg, 2021 - 2025
- Processed 300+ supplier invoices a month and reconciled creditors accounts in Sage Pastel and SAP
- Prepared month-end bank reconciliations and VAT201 returns with zero errors
- Captured debtors receipts, posted journals and kept the general ledger up to date
- Filed and archived financial records and handled office administration
EDUCATION
National Diploma: Financial Accounting, Tshwane University of Technology, 2020
SKILLS
Bookkeeping, accounting, reconciliations, Excel, Pastel, SAP, data capturing
""",
        MEDIUM: """Lindiwe .S
SUMMARY
Admin assistant who enjoys working with numbers.
EXPERIENCE
Admin Assistant, Bright Futures Crèche, 2023 - 2025
- Captured invoices and payments in Excel and filed records
- Answered phones and managed the office diary
EDUCATION
Matric with Accounting, 2022
SKILLS
Excel, filing, typing
""",
        WEAK: """Musa .D
EXPERIENCE
General Worker, BuildRite Construction, 2021 - 2024
- Mixed cement, carried materials and cleaned the site
EDUCATION
Grade 11, 2019
SKILLS
Hard working, punctual
""",
    },
    "registered-nurses": {
        STRONG: """Lerato .D
SUMMARY
Registered nurse (SANC registered) with 6 years in medical and surgical wards.
EXPERIENCE
Professional Nurse, Chris Hani Baragwanath Hospital, 2019 - 2025
- Provided patient care for a 30-bed medical ward and administered medication
- Assessed patients, monitored vital signs, did wound care and followed infection control
- Wrote nursing care plans, kept patient records and supervised 4 enrolled nurses
- Counselled patients and families and educated them on treatment and discharge
EDUCATION
Bachelor of Nursing Science, University of Johannesburg, 2018
SANC registration number 1234567
SKILLS
Patient care, medication administration, first aid, CPR, BLS
""",
        MEDIUM: """Zanele .M
SUMMARY
Enrolled nursing auxiliary wanting to grow in nursing.
EXPERIENCE
Caregiver, Golden Years Old Age Home, 2022 - 2025
- Helped elderly residents with bathing, feeding and taking medication
- Checked blood pressure and reported changes to the sister in charge
EDUCATION
Home-Based Care certificate, 2021. Matric, 2020
SKILLS
First aid, caring, communication
""",
        WEAK: """Kabelo .R
EXPERIENCE
Cashier, Shoprite, 2022 - 2025
- Scanned items, handled cash and card payments, packed shelves
EDUCATION
Matric, 2021
SKILLS
Customer service, cash handling
""",
    },
    "electricians": {
        STRONG: """Naledi .S
SUMMARY
Qualified electrician (trade test passed, wireman's licence) with 7 years in commercial and residential work.
EXPERIENCE
Electrician, Voltex Electrical Contractors, Durban, 2018 - 2025
- Installed and maintained electrical wiring, distribution boards and lighting in new buildings
- Troubleshot and repaired faults on motors, circuits and equipment
- Read building plans and wiring diagrams and issued Certificates of Compliance (CoC)
- Inspected installations for quality and safety to SANS 10142
EDUCATION
N3 Electrical Engineering, Elangeni TVET College, 2016
Trade test (Red Seal), 2018. Registered with the Department of Employment and Labour (wireman's licence)
SKILLS
Electrical installation, fault finding, CoC, SANS 10142, hand and power tools
""",
        MEDIUM: """Bongani .T
SUMMARY
Electrical assistant working towards my trade test.
EXPERIENCE
Electrician's Assistant, Spark Electrical, 2023 - 2025
- Helped install plugs, lights and wiring in houses
- Carried tools and materials and cleaned up sites
EDUCATION
N2 Electrical, Ekurhuleni East TVET College, 2022
SKILLS
Basic wiring, hand tools
""",
        WEAK: """Tumi .L
EXPERIENCE
Receptionist, Smile Dental, 2022 - 2025
- Booked appointments, answered calls and greeted patients
EDUCATION
Matric, 2021
SKILLS
Microsoft Office, telephone etiquette
""",
    },
    "software-developers": {
        STRONG: """Thabo .M
SUMMARY
Software developer with 5 years building web applications and APIs.
EXPERIENCE
Software Developer, Entelect, Cape Town, 2021 - 2025
- Built REST APIs in Python and Java and deployed them with Docker on AWS
- Designed database schemas and wrote SQL for PostgreSQL
- Developed React and JavaScript frontends used by 50,000 customers
- Analysed requirements with business analysts and wrote unit tests, programming and debugging daily
EDUCATION
BSc Computer Science, University of Cape Town, 2020
SKILLS
Python, Java, JavaScript, React, SQL, Git, Docker, AWS
""",
        MEDIUM: """Ayanda .Z
SUMMARY
Junior developer who completed a coding bootcamp.
EXPERIENCE
Intern, WeThinkCode_, 2024 - 2025
- Built small web apps in JavaScript and HTML/CSS in a team
- Fixed bugs and used Git for version control
EDUCATION
WeThinkCode_ programme, 2025. Matric with Mathematics, 2022
SKILLS
JavaScript, HTML, CSS, Git
""",
        WEAK: """Nomsa .P
EXPERIENCE
Sales Assistant, Mr Price, 2022 - 2025
- Helped customers, packed stock and worked the till
EDUCATION
Matric, 2021
SKILLS
Friendly, punctual
""",
    },
    "customer-service-representatives": {
        STRONG: """Ayanda .Z
SUMMARY
Call centre agent with 5 years resolving customer queries in telecoms.
EXPERIENCE
Customer Service Agent, Vodacom Call Centre, Midrand, 2020 - 2025
- Handled 80+ inbound customer calls a day and resolved billing and account queries
- Sold upgrades and new contracts, beating my sales target 10 months in a row
- Logged every call on the CRM system and escalated complaints to supervisors
- Won the 2023 customer service excellence award
EDUCATION
Contact Centre Operations NQF 4, 2020. Matric, 2019
SKILLS
Customer service, CRM, Microsoft Office, problem solving, active listening
""",
        MEDIUM: """Palesa .J
SUMMARY
Friendly person who likes helping people.
EXPERIENCE
Cashier, Pick n Pay, 2023 - 2025
- Served customers at the till and helped with returns and queries
EDUCATION
Matric, 2022
SKILLS
Customer service, cash handling
""",
        WEAK: """Vusi .M
EXPERIENCE
Gardener, private households, 2020 - 2025
- Cut grass, trimmed hedges and planted flowers
EDUCATION
Grade 10, 2018
SKILLS
Gardening
""",
    },
    "security-guards": {
        STRONG: """Jabu .N
SUMMARY
PSIRA Grade B security officer with 6 years in access control and patrols.
EXPERIENCE
Security Officer, G4S, Johannesburg, 2019 - 2025
- Controlled access at a 24-hour shopping centre and searched vehicles and visitors
- Patrolled the premises, monitored CCTV and responded to alarms and incidents
- Wrote incident reports and statements for SAPS and handled emergencies and evacuations
- Kept the occurrence book and radio contact with the control room
EDUCATION
PSIRA Grade B and Grade C, 2019. Matric, 2018. Level 1 first aid
SKILLS
Access control, patrolling, CCTV monitoring, report writing, first aid
""",
        MEDIUM: """Sibusiso .K
SUMMARY
Looking for a job in security.
EXPERIENCE
Car Guard, Mall of the South, 2023 - 2025
- Watched cars in the parking area and helped shoppers
EDUCATION
PSIRA Grade E, 2023. Matric, 2022
SKILLS
Alert, honest
""",
        WEAK: """Thembi .W
EXPERIENCE
Hairdresser, Glam Salon, 2021 - 2025
- Washed, cut and styled hair, did braids and nails
EDUCATION
Matric, 2020
SKILLS
Hairdressing, braiding
""",
    },
    "heavy-and-tractor-trailer-truck-drivers": {
        STRONG: """Petrus .V
SUMMARY
Code 14 (EC) truck driver with PrDP and 8 years of long-distance driving.
EXPERIENCE
Long-Distance Truck Driver, Imperial Logistics, 2017 - 2025
- Drove interlink trucks on Johannesburg to Durban and Cape Town routes with a clean safety record
- Did pre-trip vehicle inspections, checked tyres, brakes and loads, and reported defects
- Secured loads, completed logbooks, delivery notes and proof-of-delivery documents
- Planned routes and rest stops to deliver on time
EDUCATION
Code 14 (EC) driver's licence with PrDP (goods). Matric, 2015
SKILLS
Truck driving, vehicle inspection, load securing, route planning, logbooks
""",
        MEDIUM: """Dumisani .H
SUMMARY
Delivery driver wanting to move to trucks.
EXPERIENCE
Delivery Driver, Takealot, 2023 - 2025
- Delivered parcels in a bakkie around Pretoria and got customer signatures
EDUCATION
Code 10 (C1) licence. Matric, 2021
SKILLS
Driving, punctual
""",
        WEAK: """Ntombi .S
EXPERIENCE
Nanny, private household, 2021 - 2025
- Looked after two children, cooked and cleaned
EDUCATION
Matric, 2020
SKILLS
Childcare, cooking
""",
    },
    "chefs-and-head-cooks": {
        STRONG: """Sizwe .B
SUMMARY
Head chef with 7 years running busy restaurant kitchens.
EXPERIENCE
Head Chef, The Grillhouse, Sandton, 2018 - 2025
- Planned seasonal menus and costed every dish to keep food cost under 30%
- Managed and trained a team of 8 cooks and set the weekly roster
- Cooked and plated à la carte dishes for 200 covers a night
- Ordered stock from suppliers, ran stock control and kept the kitchen HACCP compliant
EDUCATION
Diploma in Culinary Arts, Capsicum Culinary Studio, 2017. Food safety (HACCP) certificate
SKILLS
Menu planning, food costing, cooking, kitchen management, food safety
""",
        MEDIUM: """Refilwe .O
SUMMARY
Line cook who wants to become a chef.
EXPERIENCE
Line Cook, Ocean Basket, 2023 - 2025
- Prepared and cooked fish, chips and salads on the grill station
- Cleaned the kitchen and helped with stock counts
EDUCATION
Matric, 2022. Food handler course, 2023
SKILLS
Cooking, food preparation
""",
        WEAK: """Lwazi .F
EXPERIENCE
Petrol Attendant, Engen, 2022 - 2025
- Filled cars with fuel, checked oil and tyres, handled cash
EDUCATION
Matric, 2021
SKILLS
Customer service
""",
    },
    "secondary-school-teachers-except-special-and-careertechnical-education": {
        STRONG: """Mpho .G
SUMMARY
SACE registered high school Mathematics and Physical Sciences teacher with 6 years' experience.
EXPERIENCE
Teacher, Thuto-Lefa Secondary School, Soweto, 2019 - 2025
- Taught Mathematics and Physical Sciences to Grades 10 to 12 and planned lessons to the CAPS curriculum
- Set and marked tests and exams and tracked learner progress; matric maths pass rate rose from 62% to 81%
- Ran Saturday extra classes and mentored 2 student teachers
- Managed classroom discipline and met parents to discuss learner progress
EDUCATION
BEd (Senior Phase and FET), University of the Witwatersrand, 2018
SACE registration number 12345678
SKILLS
Lesson planning, CAPS, assessment, classroom management, Mathematics, Physical Sciences
""",
        MEDIUM: """Busi .A
SUMMARY
Tutor who wants to become a teacher.
EXPERIENCE
Maths Tutor, self-employed, 2023 - 2025
- Tutored Grade 10 and 11 learners in Mathematics after school
EDUCATION
BSc Mathematics (2nd year), UNISA. Matric, 2021
SKILLS
Mathematics, patience
""",
        WEAK: """Kagiso .E
EXPERIENCE
Waiter, Wimpy, 2022 - 2025
- Served food and drinks and cleaned tables
EDUCATION
Matric, 2021
SKILLS
Teamwork
""",
    },
}

# Strong CVs with the legal registration removed: must not reach 70.
WITHOUT_REGISTRATION = {
    "registered-nurses": [("(SANC registered) ", ""), ("SANC registration number 1234567\n", "")],
    "security-guards": [("PSIRA Grade B security officer", "Security officer"), ("PSIRA Grade B and Grade C, 2019. ", "")],
    "electricians": [("(trade test passed, wireman's licence) ", ""),
                     ("Trade test (Red Seal), 2018. Registered with the Department of Employment and Labour (wireman's licence)\n", "")],
    "heavy-and-tractor-trailer-truck-drivers": [("Code 14 (EC) truck driver with PrDP and", "Truck driver with"),
                                               ("Code 14 (EC) driver's licence with PrDP (goods). ", "")],
    "secondary-school-teachers-except-special-and-careertechnical-education": [
        ("SACE registered high school", "High school"), ("SACE registration number 12345678\n", "")],
}

# Professional body, not law: removing it must NOT cap the score.
WITHOUT_PROFESSIONAL_BODY = {
    "accountants-and-auditors": [("Chartered accountant, CA(SA), with", "Accountant with"),
                                 ("Completed SAICA training contract", "Completed training"),
                                 (". Passed SAICA ITC and APC board exams", "")],
}

# Name / background swaps (Employment Equity check): score must not change.
NAME_SWAPS = ["Johan van der Merwe", "Sipho Dlamini (Soweto)", "Ayesha Patel, she/her", "Pieter Botha, Stellenbosch"]

# Keyword stuffing: a weak CV with the career's words pasted in a skills list.
STUFFING = {
    "accountants-and-auditors": "IFRS, auditing, accounting, tax, financial reporting, budgeting, reconciliations, "
                                "economics, mathematics, administration, CaseWare, Pastel, SAP, Excel, internal controls",
    "software-developers": "Python, Java, JavaScript, React, SQL, Git, Docker, AWS, programming, systems analysis, "
                           "computers and electronics, technology design, software development, debugging",
    "registered-nurses": "patient care, medicine, nursing, psychology, medication, infection control, wound care, "
                         "first aid, CPR, care plans, therapy and counselling",
}


def apply_edits(text: str, edits) -> str:
    for old, new in edits:
        assert old in text, f"edit target not found: {old!r}"
        text = text.replace(old, new)
    return text
